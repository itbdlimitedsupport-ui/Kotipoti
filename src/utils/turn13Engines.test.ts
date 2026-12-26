import assert from 'node:assert/strict';
import test from 'node:test';
import {
  BK_REELS,
  BK_ROWS,
  createBkGrid,
  evaluateBkWins,
  runBkSpin,
  type BkGrid,
} from './boxingKingEngine';
import {
  MA_REELS,
  MA_ROWS_PER_REEL,
  createMaBoard,
  evaluateMaWins,
  runMaSpin,
  type MaBoard,
} from './megaAceEngine';
import {
  ICE_WHEEL_SEGMENTS,
  resolveIceFishingRound,
} from './iceFishingEngine';
import {
  computeSecurityCenterScore,
  maskWinnerName,
} from './winnerFormat';

test('Boxing King creates 5x5 stacked grid and evaluates wild-assisted cascades', () => {
  const grid = createBkGrid(() => 0.42);
  assert.equal(grid.length, BK_REELS);
  for (const col of grid) {
    assert.equal(col.length, BK_ROWS);
  }

  const fixedGrid: BkGrid = [
    Array.from({ length: 5 }, (_, i) => ({ id: `a${i}`, symbol: 'boxer' })),
    Array.from({ length: 5 }, (_, i) => ({ id: `b${i}`, symbol: 'boxer' })),
    Array.from({ length: 5 }, (_, i) => ({ id: `c${i}`, symbol: 'wild' })),
    Array.from({ length: 5 }, (_, i) => ({ id: `d${i}`, symbol: 'J' })),
    Array.from({ length: 5 }, (_, i) => ({ id: `e${i}`, symbol: 'Q' })),
  ];
  const evalRes = evaluateBkWins(fixedGrid, 10);
  assert.ok(evalRes.rawWin > 0);
  assert.ok(evalRes.winningCells.length >= 15);

  const spin = runBkSpin({ bet: 10, initialGrid: fixedGrid, forceScatters: 0, rngFn: () => 0.77, maxCascades: 3 });
  assert.ok(spin.steps.length >= 1);
  assert.ok(spin.totalWin >= evalRes.rawWin);
});

test('Boxing King scatter count awards free spins', () => {
  const grid = createBkGrid(() => 0.5, 3);
  const spin = runBkSpin({ bet: 5, initialGrid: grid, rngFn: () => 0.9, maxCascades: 1 });
  assert.ok(spin.scatterCount >= 3);
  assert.ok(spin.freeSpinsAwarded >= 8);
});

test('Mega Ace creates 6-reel board where every reel sums to 6 rows and evaluates gold-to-wild', () => {
  const board = createMaBoard(() => 0.35);
  assert.equal(board.length, MA_REELS);
  for (const col of board) {
    const sum = col.reduce((s, b) => s + b.span, 0);
    assert.equal(sum, MA_ROWS_PER_REEL);
  }

  const fixed: MaBoard = [
    [{ id: '1', symbol: 'ace', span: 2, gold: false }, { id: '2', symbol: '7', span: 4, gold: false }],
    [{ id: '3', symbol: 'ace', span: 2, gold: true }, { id: '4', symbol: '8', span: 4, gold: false }],
    [{ id: '5', symbol: 'ace', span: 2, gold: false }, { id: '6', symbol: '9', span: 4, gold: false }],
    [{ id: '7', symbol: 'K', span: 6, gold: false }],
    [{ id: '8', symbol: 'Q', span: 6, gold: false }],
    [{ id: '9', symbol: 'J', span: 6, gold: false }],
  ];
  const ev = evaluateMaWins(fixed, 10);
  assert.ok(ev.rawWin > 0);
  assert.equal(ev.goldToWildCards.length, 1);

  const spin = runMaSpin({ bet: 10, initialBoard: fixed, rngFn: () => 0.65, maxCascades: 2 });
  assert.ok(spin.steps.length >= 1);
  assert.ok(spin.totalWin > 0);
});

test('Ice Fishing wheel resolves 1:1 and bonus payouts strictly', () => {
  assert.equal(ICE_WHEEL_SEGMENTS.length, 53);
  // index 0 is white (1:1)
  const whiteRound = resolveIceFishingRound({ white: 100, slate: 50 }, () => 0);
  assert.equal(whiteRound.segment.spot, 'white');
  assert.equal(whiteRound.totalStake, 150);
  assert.equal(whiteRound.totalPayout, 200);

  // index 4 is lil_blues (4/53 ~= 0.076)
  const bonusRound = resolveIceFishingRound({ lil_blues: 100 }, () => 4 / 53 + 0.001);
  assert.equal(bonusRound.segment.spot, 'lil_blues');
  assert.ok(bonusRound.bonusMultiplier >= 3);
  assert.equal(bonusRound.totalPayout, 100 * bonusRound.bonusMultiplier);
});

test('winner masking and security center score helpers behave accurately', () => {
  assert.equal(maskWinnerName('Kamrul'), '****rul');
  assert.equal(maskWinnerName('01712345015'), '********015');
  assert.equal(maskWinnerName('ab'), '***b');

  const mid = computeSecurityCenterScore({
    hasDisplayName: true,
    hasPhoneOrEmail: true,
    hasCryptoWallet: false,
    hasEWallet: true,
    hasPasswordAuth: true,
    hasTxPin: false,
  });
  assert.ok(mid.pct >= 70 && mid.pct <= 90);
  assert.equal(mid.bolts >= 3, true);
});
