export type PickSelection = 'home' | 'draw' | 'away';

export interface MatchPick {
  matchId: string;
  selection: PickSelection;
  marginGuess?: string; // e.g., "2-1" or "By 4+ wkts"
  updatedAtIso: string;
}

export interface ScoredPickSummary {
  totalPoints: number;
  correctCount: number;
  exactCount: number;
  settledCount: number;
  pendingCount: number;
  accuracyPct: number;
}

export interface SettlementFixture {
  matchId: string;
  status: 'live' | 'upcoming' | 'final';
  actualWinner?: PickSelection;
  actualMargin?: string;
}

export const POINTS_WINNER = 10;
export const POINTS_EXACT_MARGIN_BONUS = 5;

export function scoreSinglePick(
  pick: MatchPick,
  fixture: SettlementFixture | undefined,
): { points: number; outcome: 'exact' | 'correct' | 'miss' | 'pending' } {
  if (!fixture || fixture.status !== 'final' || !fixture.actualWinner) {
    return { points: 0, outcome: 'pending' };
  }
  if (pick.selection !== fixture.actualWinner) {
    return { points: 0, outcome: 'miss' };
  }
  const hasExactMargin =
    Boolean(pick.marginGuess) &&
    Boolean(fixture.actualMargin) &&
    pick.marginGuess?.trim().toLowerCase() === fixture.actualMargin?.trim().toLowerCase();

  if (hasExactMargin) {
    return { points: POINTS_WINNER + POINTS_EXACT_MARGIN_BONUS, outcome: 'exact' };
  }
  return { points: POINTS_WINNER, outcome: 'correct' };
}

export function summarizePredictorPoints(
  picks: Record<string, MatchPick>,
  fixtures: SettlementFixture[],
): ScoredPickSummary {
  const byId = new Map(fixtures.map((f) => [f.matchId, f]));
  let totalPoints = 0;
  let correctCount = 0;
  let exactCount = 0;
  let settledCount = 0;
  let pendingCount = 0;

  for (const pick of Object.values(picks)) {
    const res = scoreSinglePick(pick, byId.get(pick.matchId));
    if (res.outcome === 'pending') {
      pendingCount += 1;
    } else {
      settledCount += 1;
      totalPoints += res.points;
      if (res.outcome === 'correct' || res.outcome === 'exact') correctCount += 1;
      if (res.outcome === 'exact') exactCount += 1;
    }
  }

  const accuracyPct = settledCount > 0 ? Math.round((correctCount / settledCount) * 100) : 0;
  return {
    totalPoints,
    correctCount,
    exactCount,
    settledCount,
    pendingCount,
    accuracyPct,
  };
}

export interface BracketTeam {
  id: string;
  name: string;
  code: string;
  seed: number;
}

export interface BracketState {
  qf: [string | null, string | null, string | null, string | null];
  sf: [string | null, string | null];
  final: string | null;
}

export const EMPTY_BRACKET: BracketState = {
  qf: [null, null, null, null],
  sf: [null, null],
  final: null,
};

/**
 * Updates a Quarterfinal winner and clears any downstream SF/Final selections
 * that are no longer valid.
 */
export function selectQfWinner(state: BracketState, qfIndex: number, teamId: string): BracketState {
  const nextQf = [...state.qf] as BracketState['qf'];
  nextQf[qfIndex] = teamId;

  const sfIndex = Math.floor(qfIndex / 2);
  const validSfTeams = new Set([nextQf[sfIndex * 2], nextQf[sfIndex * 2 + 1]].filter(Boolean));
  const nextSf = [...state.sf] as BracketState['sf'];
  if (nextSf[sfIndex] && !validSfTeams.has(nextSf[sfIndex])) {
    nextSf[sfIndex] = null;
  }

  const validFinalTeams = new Set(nextSf.filter(Boolean));
  const nextFinal = state.final && validFinalTeams.has(state.final) ? state.final : null;

  return { qf: nextQf, sf: nextSf, final: nextFinal };
}

/**
 * Updates a Semifinal winner and clears the Final selection if invalidated.
 */
export function selectSfWinner(state: BracketState, sfIndex: number, teamId: string): BracketState {
  const nextSf = [...state.sf] as BracketState['sf'];
  nextSf[sfIndex] = teamId;
  const validFinalTeams = new Set(nextSf.filter(Boolean));
  const nextFinal = state.final && validFinalTeams.has(state.final) ? state.final : null;
  return { ...state, sf: nextSf, final: nextFinal };
}

export function selectFinalWinner(state: BracketState, teamId: string): BracketState {
  return { ...state, final: teamId };
}

export function countBracketSelections(state: BracketState): number {
  const qfCount = state.qf.filter(Boolean).length;
  const sfCount = state.sf.filter(Boolean).length;
  const fCount = state.final ? 1 : 0;
  return qfCount + sfCount + fCount;
}

export interface LeaderboardEntry {
  handle: string;
  exactPicks: number;
  accuracyPct: number;
  points: number;
  isUser?: boolean;
}

export function buildLeaderboard(
  baseRows: LeaderboardEntry[],
  userSummary: ScoredPickSummary,
  userBonusActivityPts: number,
): LeaderboardEntry[] {
  const userPoints = userSummary.totalPoints + userBonusActivityPts;
  const merged: LeaderboardEntry[] = [
    ...baseRows,
    {
      handle: 'You (Local Profile)',
      exactPicks: userSummary.exactCount,
      accuracyPct: userSummary.accuracyPct,
      points: userPoints,
      isUser: true,
    },
  ];
  return merged.sort((a, b) => b.points - a.points || b.exactPicks - a.exactPicks);
}
