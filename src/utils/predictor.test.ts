import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EMPTY_BRACKET,
  POINTS_EXACT_MARGIN_BONUS,
  POINTS_WINNER,
  buildLeaderboard,
  countBracketSelections,
  scoreSinglePick,
  selectFinalWinner,
  selectQfWinner,
  selectSfWinner,
  summarizePredictorPoints,
} from './predictor';

test('scoreSinglePick awards winner and exact margin bonus accurately', () => {
  const fixture = { matchId: 'm1', status: 'final' as const, actualWinner: 'home' as const, actualMargin: '2-0' };
  assert.deepEqual(
    scoreSinglePick({ matchId: 'm1', selection: 'home', marginGuess: '2-0', updatedAtIso: '' }, fixture),
    { points: POINTS_WINNER + POINTS_EXACT_MARGIN_BONUS, outcome: 'exact' },
  );
  assert.deepEqual(
    scoreSinglePick({ matchId: 'm1', selection: 'home', marginGuess: '1-0', updatedAtIso: '' }, fixture),
    { points: POINTS_WINNER, outcome: 'correct' },
  );
  assert.deepEqual(
    scoreSinglePick({ matchId: 'm1', selection: 'away', updatedAtIso: '' }, fixture),
    { points: 0, outcome: 'miss' },
  );
  assert.deepEqual(
    scoreSinglePick({ matchId: 'm2', selection: 'home', updatedAtIso: '' }, undefined),
    { points: 0, outcome: 'pending' },
  );
});

test('summarizePredictorPoints computes totals and accuracy over settled picks only', () => {
  const fixtures = [
    { matchId: 'm1', status: 'final' as const, actualWinner: 'home' as const, actualMargin: '2-0' },
    { matchId: 'm2', status: 'final' as const, actualWinner: 'away' as const },
    { matchId: 'm3', status: 'upcoming' as const },
  ];
  const summary = summarizePredictorPoints(
    {
      m1: { matchId: 'm1', selection: 'home', marginGuess: '2-0', updatedAtIso: '' },
      m2: { matchId: 'm2', selection: 'home', updatedAtIso: '' },
      m3: { matchId: 'm3', selection: 'home', updatedAtIso: '' },
    },
    fixtures,
  );
  assert.equal(summary.totalPoints, 15);
  assert.equal(summary.correctCount, 1);
  assert.equal(summary.exactCount, 1);
  assert.equal(summary.settledCount, 2);
  assert.equal(summary.pendingCount, 1);
  assert.equal(summary.accuracyPct, 50);
});

test('bracket advancement cascades invalid downstream selections cleanly', () => {
  let state = EMPTY_BRACKET;
  state = selectQfWinner(state, 0, 'ind');
  state = selectQfWinner(state, 1, 'aus');
  state = selectQfWinner(state, 2, 'rsa');
  state = selectQfWinner(state, 3, 'eng');
  state = selectSfWinner(state, 0, 'ind');
  state = selectSfWinner(state, 1, 'rsa');
  state = selectFinalWinner(state, 'ind');
  assert.equal(countBracketSelections(state), 7);

  // Flip QF 0 winner from ind -> ban; SF 0 and Final must clear
  state = selectQfWinner(state, 0, 'ban');
  assert.equal(state.sf[0], null);
  assert.equal(state.final, null);
  assert.equal(countBracketSelections(state), 5);
});

test('buildLeaderboard merges user profile and sorts descending by points', () => {
  const lb = buildLeaderboard(
    [{ handle: 'Peer A', exactPicks: 1, accuracyPct: 50, points: 20 }],
    { totalPoints: 30, correctCount: 2, exactCount: 2, settledCount: 2, pendingCount: 0, accuracyPct: 100 },
    5,
  );
  assert.equal(lb[0].isUser, true);
  assert.equal(lb[0].points, 35);
});
