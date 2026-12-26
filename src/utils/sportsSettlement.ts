import { parseCustomMarketsJson } from './sportsAdminMarkets';

export interface SettleableMatch {
  id: string;
  homeTeam: string;
  awayTeam: string;
  homeMultiplier: number;
  drawMultiplier: number;
  awayMultiplier: number;
  status: 'open' | 'closed' | 'settled';
  winner: '' | 'home' | 'draw' | 'away';
  marketsJson?: string;
}

export interface SettleablePlayItem {
  id: string;
  gameId: string;
  selection: string;
  stake: number;
  status: 'won' | 'lost' | 'pending';
}

export interface SportsSettlementResult {
  won: boolean;
  payout: number;
  status: 'won' | 'lost';
  outcome: string;
  winLabel: string;
  marketTitle: string;
}

function normalizeText(s: string): string {
  return s.trim().replace(/\s+/g, ' ').toLowerCase();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Extracts picked label & locked-in odds from a selection string like:
 * "হ্যা vs না · ম্যাচ বিজয়ী (না · 2.05x)"
 * or "Team A vs Team B (Team A)"
 */
export function parseSportsSelection(selection: string): {
  matchPart: string;
  marketTitle: string;
  pickedLabel: string;
  lockedMultiplier: number | null;
} | null {
  const clean = selection.trim();
  const vsIdx = clean.indexOf(' vs ');
  if (vsIdx === -1) return null;

  // Match trailing "(label · 2.05x)" or "(label)"
  const parenMatch = clean.match(/\(([^()]+)\)\s*$/);
  let pickedLabel = '';
  let lockedMultiplier: number | null = null;
  let beforeParen = clean;

  if (parenMatch) {
    const inside = parenMatch[1].trim();
    beforeParen = clean.slice(0, parenMatch.index).trim();
    const multMatch = inside.match(/^(.*?)\s*[·•|-]\s*(\d+(?:\.\d+)?)x?\s*$/i);
    if (multMatch) {
      pickedLabel = multMatch[1].trim();
      const m = Number(multMatch[2]);
      lockedMultiplier = Number.isFinite(m) && m >= 1.01 ? m : null;
    } else {
      pickedLabel = inside;
    }
  } else {
    // Handle case where selection was truncated near 120 chars after "("
    const openIdx = clean.lastIndexOf('(');
    if (openIdx !== -1) {
      const inside = clean.slice(openIdx + 1).trim();
      beforeParen = clean.slice(0, openIdx).trim();
      const multMatch = inside.match(/^(.*?)\s*[·•|-]\s*(\d+(?:\.\d+)?)/);
      if (multMatch) {
        pickedLabel = multMatch[1].trim();
        const m = Number(multMatch[2]);
        lockedMultiplier = Number.isFinite(m) && m >= 1.01 ? m : null;
      } else {
        pickedLabel = inside;
      }
    }
  }

  // Split "Home vs Away · Market Title"
  const dotIdx = beforeParen.lastIndexOf('·');
  const matchPart = dotIdx !== -1 ? beforeParen.slice(0, dotIdx).trim() : beforeParen;
  const marketTitle = dotIdx !== -1 ? beforeParen.slice(dotIdx + 1).trim() : 'ম্যাচ বিজয়ী';

  return { matchPart, marketTitle, pickedLabel, lockedMultiplier };
}

function isSameSide(picked: string, target: string, isDraw: boolean): boolean {
  const p = normalizeText(picked);
  const t = normalizeText(target);
  if (!p) return false;
  if (p === t) return true;
  if (isDraw && ['draw', 'ড্র', 'ড্র (draw)', 'tie'].includes(p)) return true;
  // Also tolerate truncated labels from the 120-char Firestore cap
  if (p.length >= 2 && t.startsWith(p)) return true;
  if (t.length >= 2 && p.startsWith(t)) return true;
  return false;
}

/**
 * Evaluates a single pending `sports-pick` bet against a settled match or custom market.
 * Returns null if the bet does not belong to this match or the market is not settled yet.
 */
export function resolveSportsBetSettlement(
  play: SettleablePlayItem,
  match: SettleableMatch,
): SportsSettlementResult | null {
  if (play.gameId !== 'sports-pick' || play.status !== 'pending') return null;

  const parsed = parseSportsSelection(play.selection);
  if (!parsed) return null;

  const expectedMatch = normalizeText(`${match.homeTeam} vs ${match.awayTeam}`);
  const actualMatch = normalizeText(parsed.matchPart);
  if (!actualMatch || (!actualMatch.startsWith(expectedMatch) && expectedMatch !== actualMatch)) {
    // Also fallback to raw regex prefix check in case of unusual separators
    const re = new RegExp(`^${escapeRegExp(normalizeText(match.homeTeam))}\\s+vs\\s+${escapeRegExp(normalizeText(match.awayTeam))}`);
    if (!re.test(normalizeText(play.selection))) return null;
  }

  const isMainWinnerMarket =
    !parsed.marketTitle ||
    normalizeText(parsed.marketTitle) === normalizeText('ম্যাচ বিজয়ী') ||
    normalizeText(parsed.marketTitle) === 'match winner' ||
    normalizeText(parsed.marketTitle) === 'winner';

  // 1) Main Winner Market settlement (home / draw / away)
  if (isMainWinnerMarket) {
    if (match.status !== 'settled' || !match.winner) return null;

    const winLabel =
      match.winner === 'home'
        ? match.homeTeam
        : match.winner === 'away'
          ? match.awayTeam
          : 'ড্র';
    const fallbackMult =
      match.winner === 'home'
        ? match.homeMultiplier
        : match.winner === 'away'
          ? match.awayMultiplier
          : match.drawMultiplier;

    const won = isSameSide(parsed.pickedLabel, winLabel, match.winner === 'draw');
    const finalMult = Math.max(1.01, parsed.lockedMultiplier ?? fallbackMult ?? 1.01);
    const payout = won ? Math.round(Math.max(0, play.stake) * finalMult) : 0;

    return {
      won,
      payout,
      status: won ? 'won' : 'lost',
      winLabel,
      marketTitle: 'ম্যাচ বিজয়ী',
      outcome: won ? `বিজয়ী: ${winLabel} (+৳${payout})` : `ফলাফল: ${winLabel} (পরাজিত)`,
    };
  }

  // 2) Custom Market settlement via marketsJson winnerOptionId
  const customMarkets = parseCustomMarketsJson(match.marketsJson);
  const market = customMarkets.find(
    (mk) => normalizeText(mk.title) === normalizeText(parsed.marketTitle),
  );
  if (!market || !market.winnerOptionId) return null;

  const winningOption = market.options.find((op) => op.id === market.winnerOptionId);
  if (!winningOption) return null;

  const won = isSameSide(parsed.pickedLabel, winningOption.label, false);
  const finalMult = Math.max(1.01, parsed.lockedMultiplier ?? winningOption.odds ?? 1.01);
  const payout = won ? Math.round(Math.max(0, play.stake) * finalMult) : 0;

  return {
    won,
    payout,
    status: won ? 'won' : 'lost',
    winLabel: winningOption.label,
    marketTitle: market.title,
    outcome: won
      ? `${market.title} · বিজয়ী: ${winningOption.label} (+৳${payout})`
      : `${market.title} · ফলাফল: ${winningOption.label} (পরাজিত)`,
  };
}
