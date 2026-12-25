import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WB_REEL_HEIGHTS,
  applyWbCascade,
  createWbGrid,
  evaluateWbWins,
  nextCascadeMultiplier,
  runWbSpin,
  type WbGrid,
} from './wildBountyEngine';

function makeCell(id: string, symbol: WbGrid[number][number]['symbol'], gold = false) {
  return { id, symbol, gold };
}

test('createWbGrid respects 3-4-5-5-4-3 hexagonal reel heights', () => {
  const grid = createWbGrid(() => 0.4);
  assert.deepEqual(
    grid.map((c) => c.length),
    [...WB_REEL_HEIGHTS],
  );
});

test('nextCascadeMultiplier doubles cleanly and caps at 1024', () => {
  assert.equal(nextCascadeMultiplier(1), 2);
  assert.equal(nextCascadeMultiplier(8), 16);
  assert.equal(nextCascadeMultiplier(512), 1024);
  assert.equal(nextCascadeMultiplier(1024), 1024);
});

test('evaluateWbWins matches ways with WILD substitution and flags gold-framed conversions', () => {
  const grid: WbGrid = [
    [makeCell('a', 'A'), makeCell('b', 'J'), makeCell('c', 'Q')],
    [makeCell('d', 'A'), makeCell('e', 'wild'), makeCell('f', 'K'), makeCell('g', 'J')],
    [makeCell('h', 'A', true), makeCell('i', 'K'), makeCell('j', 'Q'), makeCell('k', 'J'), makeCell('l', 'hat')],
    [makeCell('m', 'Q'), makeCell('n', 'K'), makeCell('o', 'J'), makeCell('p', 'hat'), makeCell('q', 'bottle')],
    [makeCell('r', 'Q'), makeCell('s', 'K'), makeCell('t', 'J'), makeCell('u', 'hat')],
    [makeCell('v', 'Q'), makeCell('w', 'K'), makeCell('x', 'J')],
  ];
  const res = evaluateWbWins(grid, 10);
  const aWin = res.lineWins.find((w) => w.symbol === 'A');
  assert.ok(aWin, 'Expected symbol A ways win');
  assert.equal(aWin.reelsMatched, 3);
  assert.equal(aWin.ways, 2); // 1 on r0 * 2 (A + wild) on r1 * 1 on r2
  assert.ok(res.goldToWildCells.some((c) => c.reel === 2 && c.row === 0));

  const next = applyWbCascade(grid, res.winningCells, res.goldToWildCells, () => 0.9);
  assert.equal(next[2].length, 5);
  assert.ok(next[2].some((c) => c.symbol === 'wild'), 'Gold-framed winning symbol should transform into wild');
});

test('runWbSpin doubles multiplier per cascade and awards free spins on 3+ scatters', () => {
  const grid: WbGrid = [
    [makeCell('s1', 'scatter'), makeCell('a1', 'K'), makeCell('a2', 'Q')],
    [makeCell('a3', 'K'), makeCell('s2', 'scatter'), makeCell('a4', 'Q'), makeCell('a5', 'J')],
    [makeCell('a6', 'K'), makeCell('a7', 'hat'), makeCell('s3', 'scatter'), makeCell('a8', 'bottle'), makeCell('a9', 'revolver')],
    [makeCell('b1', 'Q'), makeCell('b2', 'J'), makeCell('b3', 'hat'), makeCell('b4', 'bottle'), makeCell('b5', 'revolver')],
    [makeCell('c1', 'Q'), makeCell('c2', 'J'), makeCell('c3', 'hat'), makeCell('c4', 'bottle')],
    [makeCell('d1', 'Q'), makeCell('d2', 'J'), makeCell('d3', 'hat')],
  ];
  const out = runWbSpin({ bet: 20, startMultiplier: 1, initialGrid: grid, rngFn: () => 0.9 });
  assert.ok(out.steps.length >= 1);
  assert.equal(out.steps[0].multiplier, 1);
  assert.ok(out.totalWin > 0);
  assert.ok(out.freeSpinsAwarded >= 10);
});
