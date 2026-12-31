/**
 * Real-time free public daily sports schedule & live score sync.
 * Uses TheSportsDB free v1/json/123 API (Cricket, Soccer, Basketball, Ice Hockey)
 * and ESPN public Soccer scoreboard API (no API key required, CORS enabled).
 */

import type { CloudSportsMatch, SportsType } from '../firebase/kotipotiSync';

const TSDB_BASE = 'https://www.thesportsdb.com/api/v1/json/123';
const CACHE_KEY = 'kotipoti_auto_sports_v1';
const CACHE_TTL_MS = 10 * 60 * 1000;

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function stableHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function buildBalancedOdds(seedKey: string, sport: SportsType) {
  const h = stableHash(seedKey);
  const homeBias = ((h % 120) - 60) / 100; // -0.60 .. +0.59
  const homeMultiplier = Math.round(Math.max(1.38, Math.min(3.4, 1.92 + homeBias * 0.65)) * 100) / 100;
  const awayMultiplier = Math.round(Math.max(1.42, Math.min(3.6, 2.04 - homeBias * 0.65)) * 100) / 100;
  const drawMultiplier =
    sport === 'football'
      ? Math.round((2.95 + ((h >> 3) % 70) / 100) * 100) / 100
      : sport === 'ice-hockey'
        ? 3.85
        : 0;
  return { homeMultiplier, drawMultiplier, awayMultiplier };
}

function formatKickoffLabel(isoOrDate: string | undefined, statusRaw?: string): string {
  const s = (statusRaw ?? '').trim();
  const lower = s.toLowerCase();
  if (lower.includes('finished') || lower === 'ft' || lower === 'aot' || lower === 'post') {
    return 'সমাপ্ত';
  }
  if (lower.includes('in play') || lower.includes('live') || lower.includes('half') || /^\d+'$/.test(s)) {
    return `লাইভ · ${s}`;
  }
  if (!isoOrDate) return 'আজকের ম্যাচ';
  const parsed = Date.parse(isoOrDate.endsWith('Z') || isoOrDate.includes('+') ? isoOrDate : `${isoOrDate}Z`);
  if (!Number.isFinite(parsed)) return isoOrDate.slice(0, 16);
  try {
    const dt = new Date(parsed);
    const timeStr = dt.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
    return `আজ ${timeStr}`;
  } catch {
    return 'আজকের ম্যাচ';
  }
}

export interface RawTsdbEvent {
  idEvent?: string;
  strLeague?: string;
  strHomeTeam?: string;
  strAwayTeam?: string;
  strTimestamp?: string;
  dateEvent?: string;
  strTime?: string;
  strStatus?: string;
  intHomeScore?: string | number | null;
  intAwayScore?: string | number | null;
}

export function mapTheSportsDbEventToMatch(
  ev: RawTsdbEvent,
  sport: SportsType,
): CloudSportsMatch | null {
  const id = String(ev.idEvent ?? '').trim();
  const homeTeam = String(ev.strHomeTeam ?? '').trim().slice(0, 60);
  const awayTeam = String(ev.strAwayTeam ?? '').trim().slice(0, 60);
  if (!id || !homeTeam || !awayTeam) return null;

  const league = String(ev.strLeague ?? '').trim().slice(0, 60) || sport.toUpperCase();
  const statusRaw = String(ev.strStatus ?? '').trim();
  const statusLower = statusRaw.toLowerCase();

  const hasScores =
    ev.intHomeScore !== null &&
    ev.intHomeScore !== undefined &&
    ev.intHomeScore !== '' &&
    ev.intAwayScore !== null &&
    ev.intAwayScore !== undefined &&
    ev.intAwayScore !== '';
  const homeScoreNum = hasScores ? Number(ev.intHomeScore) : NaN;
  const awayScoreNum = hasScores ? Number(ev.intAwayScore) : NaN;
  const validScores = Number.isFinite(homeScoreNum) && Number.isFinite(awayScoreNum);
  const liveScore = validScores ? `${homeScoreNum} - ${awayScoreNum}` : '';

  const isFinished =
    statusLower.includes('finished') ||
    statusLower === 'ft' ||
    statusLower === 'aet' ||
    statusLower === 'aot' ||
    statusLower === 'pen';

  const isPostponed =
    statusLower.includes('postponed') ||
    statusLower.includes('cancel') ||
    statusLower.includes('abandon');
  if (isPostponed) return null;

  let status: CloudSportsMatch['status'] = 'open';
  let winner: CloudSportsMatch['winner'] = '';
  if (isFinished && validScores) {
    status = 'settled';
    if (homeScoreNum > awayScoreNum) winner = 'home';
    else if (awayScoreNum > homeScoreNum) winner = 'away';
    else winner = 'draw';
  }

  const timestamp =
    ev.strTimestamp || (ev.dateEvent && ev.strTime ? `${ev.dateEvent}T${ev.strTime}` : undefined);
  const odds = buildBalancedOdds(`${sport}:${homeTeam}:${awayTeam}`, sport);
  const nowIso = new Date().toISOString();

  return {
    id: `auto_tsdb_${sport}_${id}`,
    sport,
    league,
    homeTeam,
    awayTeam,
    kickoffText: formatKickoffLabel(timestamp, statusRaw),
    liveScore,
    note: status === 'settled' ? 'API অটো ফলাফল' : 'API অটো আপডেট',
    marketsJson: '',
    ...odds,
    status,
    winner,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
}

export interface RawEspnEvent {
  id?: string;
  date?: string;
  status?: {
    type?: {
      completed?: boolean;
      state?: string;
      shortDetail?: string;
    };
  };
  competitions?: Array<{
    competitors?: Array<{
      homeAway?: string;
      score?: string;
      team?: { displayName?: string; shortDisplayName?: string };
    }>;
    venue?: { fullName?: string };
  }>;
  season?: { slug?: string };
}

export function mapEspnSoccerEventToMatch(ev: RawEspnEvent): CloudSportsMatch | null {
  const id = String(ev.id ?? '').trim();
  const comp = ev.competitions?.[0];
  const competitors = comp?.competitors ?? [];
  const home = competitors.find((c) => c.homeAway === 'home');
  const away = competitors.find((c) => c.homeAway === 'away');
  const homeTeam = String(home?.team?.shortDisplayName || home?.team?.displayName || '').trim().slice(0, 60);
  const awayTeam = String(away?.team?.shortDisplayName || away?.team?.displayName || '').trim().slice(0, 60);
  if (!id || !homeTeam || !awayTeam) return null;

  const state = ev.status?.type?.state ?? 'pre';
  const completed = Boolean(ev.status?.type?.completed);
  const shortDetail = ev.status?.type?.shortDetail ?? '';
  const homeScoreNum = Number(home?.score);
  const awayScoreNum = Number(away?.score);
  const validScores =
    state !== 'pre' &&
    home?.score !== undefined &&
    away?.score !== undefined &&
    Number.isFinite(homeScoreNum) &&
    Number.isFinite(awayScoreNum);

  let status: CloudSportsMatch['status'] = 'open';
  let winner: CloudSportsMatch['winner'] = '';
  if (completed && validScores) {
    status = 'settled';
    winner = homeScoreNum > awayScoreNum ? 'home' : awayScoreNum > homeScoreNum ? 'away' : 'draw';
  }

  const odds = buildBalancedOdds(`football:${homeTeam}:${awayTeam}`, 'football');
  const nowIso = new Date().toISOString();

  return {
    id: `auto_espn_fb_${id}`,
    sport: 'football',
    league: 'Live Football',
    homeTeam,
    awayTeam,
    kickoffText: state === 'in' ? `লাইভ · ${shortDetail}` : state === 'post' ? 'সমাপ্ত' : formatKickoffLabel(ev.date, ''),
    liveScore: validScores ? `${homeScoreNum} - ${awayScoreNum}` : '',
    note: status === 'settled' ? 'API অটো ফলাফল' : 'ESPN লাইভ ফিড',
    marketsJson: '',
    ...odds,
    status,
    winner,
    createdAtIso: nowIso,
    updatedAtIso: nowIso,
  };
}

function normalizeMatchupKey(m: Pick<CloudSportsMatch, 'sport' | 'homeTeam' | 'awayTeam'>): string {
  return `${m.sport}:${m.homeTeam.toLowerCase().replace(/\s+/g, '')}:${m.awayTeam.toLowerCase().replace(/\s+/g, '')}`;
}

export function mergeAutoSportsMatches(
  adminMatches: readonly CloudSportsMatch[],
  autoMatches: readonly CloudSportsMatch[],
): CloudSportsMatch[] {
  const seen = new Set<string>();
  const merged: CloudSportsMatch[] = [];

  // Admin-created matches always take priority
  for (const m of adminMatches) {
    seen.add(normalizeMatchupKey(m));
    merged.push(m);
  }

  for (const m of autoMatches) {
    const key = normalizeMatchupKey(m);
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push(m);
  }

  return merged;
}

export async function fetchDailyAutoSportsMatches(
  force = false,
  now = new Date(),
): Promise<CloudSportsMatch[]> {
  const dateKey = getTodayDateKey(now);

  if (!force && typeof window !== 'undefined') {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as {
          dateKey: string;
          fetchedAt: number;
          matches: CloudSportsMatch[];
        };
        if (
          parsed.dateKey === dateKey &&
          Array.isArray(parsed.matches) &&
          Date.now() - parsed.fetchedAt < CACHE_TTL_MS
        ) {
          return parsed.matches;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  const tsdbSpecs: Array<{ apiSport: string; sport: SportsType; limit: number }> = [
    { apiSport: 'Cricket', sport: 'cricket', limit: 8 },
    { apiSport: 'Soccer', sport: 'football', limit: 12 },
    { apiSport: 'Basketball', sport: 'basketball', limit: 6 },
    { apiSport: 'Ice_Hockey', sport: 'ice-hockey', limit: 4 },
  ];

  const requests = tsdbSpecs.map(async (spec) => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 7000);
    try {
      const res = await fetch(`${TSDB_BASE}/eventsday.php?d=${dateKey}&s=${spec.apiSport}`, {
        signal: controller.signal,
      });
      if (!res.ok) return [] as CloudSportsMatch[];
      const json = (await res.json()) as { events?: RawTsdbEvent[] | null };
      const list = Array.isArray(json.events) ? json.events : [];
      return list
        .map((ev) => mapTheSportsDbEventToMatch(ev, spec.sport))
        .filter((m): m is CloudSportsMatch => m !== null)
        .slice(0, spec.limit);
    } catch {
      return [] as CloudSportsMatch[];
    } finally {
      window.clearTimeout(timer);
    }
  });

  const results = await Promise.all(requests);
  const flat = results.flat();

  // Deduplicate and put open/live matches ahead of settled ones
  const unique = mergeAutoSportsMatches([], flat);
  unique.sort((a, b) => {
    const rank = (m: CloudSportsMatch) =>
      m.kickoffText.startsWith('লাইভ') ? 0 : m.status === 'open' ? 1 : 2;
    return rank(a) - rank(b);
  });

  const capped = unique.slice(0, 28);

  if (capped.length > 0 && typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(
        CACHE_KEY,
        JSON.stringify({ dateKey, fetchedAt: Date.now(), matches: capped }),
      );
    } catch {
      // ignore quota errors
    }
  }

  return capped;
}
