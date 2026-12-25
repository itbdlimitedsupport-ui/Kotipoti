import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildCricketMarkets,
  createInitialCricketState,
  evaluateBallPick,
  formatOvers,
  simulateNextBall,
} from './cricketMarkets';

test('createInitialCricketState builds consistent match state', () => {
  const state = createInitialCricketState({ homeTeam: 'BAN', awayTeam: 'IND', seed: 12 });
  assert.equal(state.battingTeam, 'BAN');
  assert.equal(state.bowlingTeam, 'IND');
  assert.ok(state.battingScore > 0);
  assert.ok(state.ballsInOver >= 0 && state.ballsInOver < 6);
});

test('buildCricketMarkets emits all 6 market sections', () => {
  const state = createInitialCricketState({ homeTeam: 'SA [W]', awayTeam: 'IND [W]', seed: 3 });
  const markets = buildCricketMarkets({
    matchId: 'm1',
    homeTeam: 'SA [W]',
    awayTeam: 'IND [W]',
    homeOdds: 4.5,
    awayOdds: 1.2,
    state,
  });
  assert.equal(markets.length, 6);
  const groups = new Set(markets.map((m) => m.group));
  assert.ok(groups.has('main'));
  assert.ok(groups.has('overs'));
  assert.ok(groups.has('balls'));
  assert.ok(groups.has('boundaries'));
  assert.ok(groups.has('players'));
});

test('simulateNextBall rolls over cleanly after 6th ball', () => {
  const base = {
    ...createInitialCricketState({ homeTeam: 'BAN', awayTeam: 'SL', seed: 5 }),
    completedOvers: 10,
    ballsInOver: 5,
    currentOverRuns: 4,
    totalFours: 6,
  };
  const res = simulateNextBall(base, 0.8); // Boundary four
  assert.equal(res.key, '4');
  assert.equal(res.isBoundaryFour, true);
  assert.equal(res.nextState.completedOvers, 11);
  assert.equal(res.nextState.ballsInOver, 0);
  assert.equal(res.nextState.totalFours, 7);
  assert.equal(res.nextState.currentOverRuns, 0);
  assert.equal(res.completedOverSummary?.overNumber, 11);
  assert.equal(res.completedOverSummary?.totalRuns, 8);
  assert.equal(formatOvers(res.nextState.completedOvers, res.nextState.ballsInOver), '11.0');
});

test('evaluateBallPick settles winning and losing next-ball picks accurately', () => {
  assert.equal(evaluateBallPick('m1_ball_4', '4', 5.2, 100), 520);
  assert.equal(evaluateBallPick('m1_ball_4', 'dot', 5.2, 100), 0);
  assert.equal(evaluateBallPick('m1_ball_wicket', 'wicket', 9.0, 50), 450);
  assert.equal(evaluateBallPick('m1_ml_home', 'dot', 1.8, 100), 0);
});
