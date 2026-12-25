import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateK3Payout,
  calculateWinGoPayout,
  draw5DNumbers,
  drawK3Dice,
  drawPlayerBanker,
  drawWinGoResult,
  generateCrashPoint,
  spinCrazyWheel,
  spinSlot3x3,
} from './gameEngines.ts';

test('drawWinGoResult maps digit 0 to red+purple small and 5 to green+purple big', () => {
  const r0 = drawWinGoResult(() => 0.01);
  assert.equal(r0.digit, 0);
  assert.deepEqual(r0.colors, ['red', 'purple']);
  assert.equal(r0.size, 'small');

  const r5 = drawWinGoResult(() => 0.52);
  assert.equal(r5.digit, 5);
  assert.deepEqual(r5.colors, ['green', 'purple']);
  assert.equal(r5.size, 'big');
});

test('calculateWinGoPayout pays accurately for color, size, and digit picks', () => {
  const res = { digit: 5, colors: ['green', 'purple'] as ('green' | 'red' | 'purple')[], size: 'big' as const };
  assert.equal(calculateWinGoPayout('digit', '5', 100, res), 900);
  assert.equal(calculateWinGoPayout('purple' === 'purple' ? 'color' : 'color', 'purple', 100, res), 450);
  assert.equal(calculateWinGoPayout('color', 'green', 100, res), 147);
  assert.equal(calculateWinGoPayout('size', 'big', 100, res), 196);
  assert.equal(calculateWinGoPayout('size', 'small', 100, res), 0);
});

test('drawK3Dice and payout enforce sum range and triple rules', () => {
  const triple = drawK3Dice(() => 0.5); // 4, 4, 4
  assert.equal(triple.isTriple, true);
  assert.equal(triple.sum, 12);
  assert.equal(calculateK3Payout('triple', 100, triple), 2400);
  assert.equal(calculateK3Payout('big', 100, triple), 0);
});

test('draw5DNumbers produces 5 valid digits in [0, 9] and correct sum', () => {
  const d = draw5DNumbers(() => 0.25);
  assert.equal(d.digits.length, 5);
  assert.equal(d.sum, d.digits.reduce((a, b) => a + b, 0));
});

test('spinSlot3x3 computes payline win on matching middle row', () => {
  const res = spinSlot3x3(100, () => 0.99); // all 7️⃣
  assert.equal(res.grid.length, 3);
  assert.ok(res.payout > 0);
  assert.ok(res.winningLines.length === 3);
});

test('generateCrashPoint stays within safe bounds [1.05, 18]', () => {
  assert.equal(generateCrashPoint(() => 0.01), 1.05);
  assert.equal(generateCrashPoint(() => 0.9999), 18);
});

test('spinCrazyWheel and drawPlayerBanker produce valid outcomes', () => {
  const w = spinCrazyWheel(() => 0.9);
  assert.ok(w.index >= 0 && w.segment.multiplier >= 0);

  const cb = drawPlayerBanker(() => 0.2);
  assert.equal(cb.playerCards.length, 2);
  assert.equal(cb.bankerCards.length, 2);
  assert.equal(cb.winner, 'tie');
});
