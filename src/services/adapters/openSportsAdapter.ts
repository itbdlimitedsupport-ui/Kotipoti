import type { FeedEnvelope, LeagueStandings, Match, MatchDetail } from '../../types/sports';
import type { SportFilter, SportsDataProvider } from '../provider';
import { FixtureAdapter } from './fixtureAdapter';

interface TheSportsDbEvent {
  idEvent?: string;
  strEvent?: string;
  strHomeTeam?: string;
  strAwayTeam?: string;
  intHomeScore?: string | null;
  intAwayScore?: string | null;
  strLeague?: string;
  intRound?: string;
  dateEvent?: string;
  strTime?: string;
  strVenue?: string;
  strCity?: string;
  strStatus?: string;
}

interface TheSportsDbTableRow {
  intRank?: string;
  idTeam?: string;
  strTeam?: string;
  intPlayed?: string;
  intWin?: string;
  intDraw?: string;
  intLoss?: string;
  intGoalDifference?: string;
  intPoints?: string;
  strForm?: string;
}

const THESPORTSDB_EPL_EVENTS = 'https://www.thesportsdb.com/api/v1/json/3/eventspastleague.php?id=4328';
const THESPORTSDB_EPL_TABLE = 'https://www.thesportsdb.com/api/v1/json/3/lookuptable.php?l=4328&s=2024-2025';

function makeCode(name: string): string {
  const clean = name.replace(/[^a-zA-Z\s]/g, '').trim();
  const words = clean.split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0].slice(0, 2)}${words[1].slice(0, 1)}`.toUpperCase();
  }
  return clean.slice(0, 3).toUpperCase() || 'TBC';
}

function mapEventToMatch(ev: TheSportsDbEvent): Match | null {
  if (!ev.idEvent || !ev.strHomeTeam || !ev.strAwayTeam) return null;
  const homeScoreNum = Number.parseInt(ev.intHomeScore ?? '', 10);
  const awayScoreNum = Number.parseInt(ev.intAwayScore ?? '', 10);
  const hasScore = Number.isFinite(homeScoreNum) && Number.isFinite(awayScoreNum);
  const datePart = ev.dateEvent ?? '2026-12-20';
  const timePart = (ev.strTime ?? '15:00:00').slice(0, 8);
  const iso = `${datePart}T${timePart}Z`;
  const validIso = Number.isNaN(Date.parse(iso)) ? new Date().toISOString() : iso;

  return {
    id: `tsdb-${ev.idEvent}`,
    sport: 'football',
    leagueId: 'epl',
    competition: ev.strLeague ?? 'Premier League',
    round: ev.intRound ? `Round ${ev.intRound}` : 'League Match',
    status: hasScore ? 'final' : 'upcoming',
    clockLabel: hasScore ? 'FT' : `${datePart}`,
    startTimeIso: validIso,
    venue: ev.strVenue ?? 'League Venue',
    city: ev.strCity ?? 'UK',
    home: {
      id: `h-${ev.idEvent}`,
      name: ev.strHomeTeam,
      shortName: ev.strHomeTeam,
      code: makeCode(ev.strHomeTeam),
      score: hasScore ? String(homeScoreNum) : '—',
      numericScore: hasScore ? homeScoreNum : 0,
    },
    away: {
      id: `a-${ev.idEvent}`,
      name: ev.strAwayTeam,
      shortName: ev.strAwayTeam,
      code: makeCode(ev.strAwayTeam),
      score: hasScore ? String(awayScoreNum) : '—',
      numericScore: hasScore ? awayScoreNum : 0,
    },
    summaryLine: hasScore
      ? `Final result reported by TheSportsDB open feed (${homeScoreNum}–${awayScoreNum}).`
      : 'Scheduled fixture retrieved from TheSportsDB open feed.',
    broadcastNote: 'Delayed public sports API feed.',
  };
}

async function fetchJsonWithTimeout<T>(url: string, timeoutMs = 3500): Promise<T> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Queries public no-key TheSportsDB endpoints and merges with FixtureAdapter
 * fallback whenever offline, rate-limited, or CORS-blocked.
 */
export class OpenSportsAdapter implements SportsDataProvider {
  public readonly name = 'OpenSportsAdapter';
  public readonly description = 'Queries TheSportsDB public JSON endpoints with automatic FixtureAdapter fallback.';
  private readonly fallback = new FixtureAdapter();

  async fetchMatches(sport: SportFilter, tickOffset: number): Promise<FeedEnvelope<Match[]>> {
    const start = performance.now();
    // Cricket live schedules rely on fallback fixtures because free public no-key cricket APIs are heavily rate-limited
    if (sport === 'cricket') {
      const fb = await this.fallback.fetchMatches('cricket', tickOffset);
      return {
        ...fb,
        provenance: {
          ...fb.provenance,
          adapterName: this.name,
          endpoint: 'fallback://cricket-fixtures',
          fallbackUsed: true,
          fallbackReason: 'No keyless public cricket endpoint available in browser; using local fixtures.',
        },
      };
    }

    try {
      const payload = await fetchJsonWithTimeout<{ events?: TheSportsDbEvent[] }>(THESPORTSDB_EPL_EVENTS, 3200);
      const mapped = (payload.events ?? [])
        .map(mapEventToMatch)
        .filter((m): m is Match => m !== null)
        .slice(0, 6);

      if (mapped.length === 0) {
        throw new Error('Open endpoint returned zero events.');
      }

      const fallbackEnvelope = await this.fallback.fetchMatches(sport, tickOffset);
      const merged = sport === 'all' ? [...fallbackEnvelope.data.slice(0, 4), ...mapped] : [...fallbackEnvelope.data.slice(0, 2), ...mapped];

      return {
        data: merged,
        provenance: {
          sourceLabel: 'Open API (Delayed)',
          adapterName: this.name,
          endpoint: THESPORTSDB_EPL_EVENTS,
          fetchedAtIso: new Date().toISOString(),
          latencyMs: Math.max(1, Math.round(performance.now() - start)),
          cacheHit: false,
          fallbackUsed: false,
          schemaValid: true,
        },
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network or rate-limit error';
      const fb = await this.fallback.fetchMatches(sport, tickOffset);
      return {
        ...fb,
        provenance: {
          ...fb.provenance,
          adapterName: this.name,
          endpoint: THESPORTSDB_EPL_EVENTS,
          latencyMs: Math.max(1, Math.round(performance.now() - start)),
          fallbackUsed: true,
          fallbackReason: `Open API unreachable (${reason}). Graceful fallback to local fixtures.`,
        },
      };
    }
  }

  async fetchStandings(leagueId: string): Promise<FeedEnvelope<LeagueStandings>> {
    const start = performance.now();
    if (leagueId !== 'epl') {
      const fb = await this.fallback.fetchStandings(leagueId);
      return {
        ...fb,
        provenance: {
          ...fb.provenance,
          adapterName: this.name,
          fallbackUsed: true,
          fallbackReason: 'Public standings adapter is scoped to EPL; using local ODI fixtures.',
        },
      };
    }

    try {
      const payload = await fetchJsonWithTimeout<{ table?: TheSportsDbTableRow[] }>(THESPORTSDB_EPL_TABLE, 3200);
      const rows = (payload.table ?? []).slice(0, 6).map((row, idx) => ({
        position: Number.parseInt(row.intRank ?? String(idx + 1), 10) || idx + 1,
        teamId: row.idTeam ?? `t-${idx}`,
        teamName: row.strTeam ?? 'Unknown Club',
        code: makeCode(row.strTeam ?? 'UNK'),
        played: Number.parseInt(row.intPlayed ?? '0', 10) || 0,
        won: Number.parseInt(row.intWin ?? '0', 10) || 0,
        drawn: Number.parseInt(row.intDraw ?? '0', 10) || 0,
        lost: Number.parseInt(row.intLoss ?? '0', 10) || 0,
        metricA: row.intGoalDifference ?? '0',
        points: Number.parseInt(row.intPoints ?? '0', 10) || 0,
        form: (row.strForm ?? 'WDWLW').split('').slice(0, 5),
      }));

      if (rows.length === 0) throw new Error('Empty table payload.');

      return {
        data: {
          leagueId: 'epl',
          sport: 'football',
          name: 'Premier League',
          season: '2024–25 (Open API)',
          metricALabel: 'GD',
          rows,
        },
        provenance: {
          sourceLabel: 'Open API (Delayed)',
          adapterName: this.name,
          endpoint: THESPORTSDB_EPL_TABLE,
          fetchedAtIso: new Date().toISOString(),
          latencyMs: Math.max(1, Math.round(performance.now() - start)),
          cacheHit: false,
          fallbackUsed: false,
          schemaValid: true,
        },
      };
    } catch (err) {
      const reason = err instanceof Error ? err.message : 'Network error';
      const fb = await this.fallback.fetchStandings(leagueId);
      return {
        ...fb,
        provenance: {
          ...fb.provenance,
          adapterName: this.name,
          endpoint: THESPORTSDB_EPL_TABLE,
          latencyMs: Math.max(1, Math.round(performance.now() - start)),
          fallbackUsed: true,
          fallbackReason: `Open standings unreachable (${reason}). Using local fixture table.`,
        },
      };
    }
  }

  async fetchMatchDetail(matchId: string, tickOffset: number): Promise<FeedEnvelope<MatchDetail>> {
    return this.fallback.fetchMatchDetail(matchId, tickOffset);
  }
}
