import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateMinesMultiplier,
  calculateTowerMultiplier,
  drawAndarBahar,
  drawBingoCardAndBalls,
  drawColorBlast,
  drawDragonTiger,
  drawDragonTigerRoyal,
  drawHiLoCard,
  drawKenoNumbers,
  drawSevenUpDown,
  calculateSevenUpDownPayout,
  dropPlinkoBall,
  evaluatePokerHand,
  flipCoin,
  generateMinePositions,
  generateScratchGrid,
  rollLimboShot,
  rollTargetDice,
  shootPenalty,
  spinEuropeanRoulette,
} from './arcadeEngines';

test('generateMinePositions creates exact unique count inside [0, 24]', () => {
  const mines = generateMinePositions(5);
  assert.equal(mines.length, 5);
  assert.equal(new Set(mines).size, 5);
  assert.ok(mines.every((m) => m >= 0 && m < 25));
});

test('calculateMinesMultiplier grows monotonically with safe picks', () => {
  const m1 = calculateMinesMultiplier(1, 3);
  const m3 = calculateMinesMultiplier(3, 3);
  const m6 = calculateMinesMultiplier(6, 3);
  assert.ok(m1 > 1);
  assert.ok(m3 > m1);
  assert.ok(m6 > m3);
});

test('dropPlinkoBall yields valid bucket index and payout', () => {
  const res = dropPlinkoBall('medium', 100, () => 0.9);
  assert.equal(res.path.length, 8);
  assert.equal(res.bucketIndex, 8);
  assert.equal(res.multiplier, 13);
  assert.equal(res.payout, 1300);
});

test('flipCoin, dragonTiger, hiLo and andarBahar produce valid outcomes', () => {
  assert.equal(flipCoin(() => 0.1), 'heads');
  assert.equal(flipCoin(() => 0.9), 'tails');
  const dt = drawDragonTiger(() => 0.5);
  assert.equal(dt.winner, 'tie');
  const hl = drawHiLoCard(5, 'high', () => 0.8);
  assert.equal(hl.won, true);
  assert.ok(hl.multiplier > 1);
  const ab = drawAndarBahar(() => 0.2);
  assert.ok(ab.winner === 'andar' || ab.winner === 'bahar');
});

test('rollTargetDice, limbo, tower and penalty settle accurately', () => {
  const d = rollTargetDice(50, 'under', () => 0.1);
  assert.equal(d.won, true);
  assert.ok(d.multiplier > 1);
  const l = rollLimboShot(2.0, () => 0.9);
  assert.equal(l.won, true);
  assert.ok(calculateTowerMultiplier(3) > calculateTowerMultiplier(1));
  const p = shootPenalty('left', () => 0.9);
  assert.equal(p.goal, true);
});

test('scratch, roulette, keno and color blast return valid bounded data', () => {
  const sc = generateScratchGrid();
  assert.equal(sc.cells.length, 9);
  const ro = spinEuropeanRoulette(() => 0);
  assert.equal(ro.number, 0);
  assert.equal(ro.color, 'green');
  const keno = drawKenoNumbers([1, 2, 3, 4, 5]);
  assert.equal(keno.drawn.length, 6);
  const cb = drawColorBlast();
  assert.ok(cb.hex.startsWith('#'));
});

test('7 Up Down, Dragon Tiger Royal, Poker evaluator and Bingo lottery settle cleanly', () => {
  const s7 = drawSevenUpDown(() => 0.4); // die1=3, die2=3 -> sum=6 down
  assert.equal(s7.sum, 6);
  assert.equal(s7.outcome, 'down');
  assert.equal(calculateSevenUpDownPayout('down', 100, s7), 200);
  assert.equal(calculateSevenUpDownPayout('up', 100, s7), 0);
  assert.equal(calculateSevenUpDownPayout('seven', 100, { die1: 3, die2: 4, sum: 7, outcome: 'seven' }), 500);

  const dtr = drawDragonTigerRoyal(() => 0.5);
  assert.equal(dtr.winner, 'tie');
  assert.equal(dtr.suitedTie, true);

  const royal = evaluatePokerHand([
    { rank: 1, suit: 'spades' },
    { rank: 10, suit: 'spades' },
    { rank: 11, suit: 'spades' },
    { rank: 12, suit: 'spades' },
    { rank: 13, suit: 'spades' },
  ]);
  assert.equal(royal.multiplier, 250);

  const jacks = evaluatePokerHand([
    { rank: 11, suit: 'hearts' },
    { rank: 11, suit: 'spades' },
    { rank: 3, suit: 'clubs' },
    { rank: 5, suit: 'diamonds' },
    { rank: 9, suit: 'spades' },
  ]);
  assert.equal(jacks.multiplier, 1);

  const bingo = drawBingoCardAndBalls();
  assert.equal(bingo.card.length, 9);
  assert.equal(bingo.drawn.length, 10);
});

