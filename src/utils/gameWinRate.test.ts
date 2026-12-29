import test from 'node:test';
import assert from 'node:assert/strict';
import {
  drawControlledOutcome,
  generateControlledCrashPoint,
  nextCrashMultiplierTick,
  parseGameWinRates,
  resolveControlledTradeExitPrice,
  resolveEffectiveWinRate,
  serializeGameWinRates,
  shouldPlayerWin,
} from './gameWinRate.ts';

test('parse and serialize gameWinRates clamp values safely to 0..100', () => {
  const json = serializeGameWinRates({ crash: 150, wingo: -12, 'boxing-king': 78.6 });
  const parsed = parseGameWinRates(json);
  assert.equal(parsed.crash, 100);
  assert.equal(parsed.wingo, 0);
  assert.equal(parsed['boxing-king'], 79);
  assert.deepEqual(parseGameWinRates('not-json'), {});
});

test('resolveEffectiveWinRate prefers per-game override and falls back to globalWinRate', () => {
  const settings = {
    globalWinRate: 40,
    gameWinRatesJson: serializeGameWinRates({ crash: 95 }),
  };
  assert.equal(resolveEffectiveWinRate(settings, 'crash'), 95);
  assert.equal(resolveEffectiveWinRate(settings, 'wingo'), 40);
  assert.equal(resolveEffectiveWinRate(undefined, 'wingo'), 50);
});

test('shouldPlayerWin respects 0% and 100% bounds exactly', () => {
  assert.equal(shouldPlayerWin(0, () => 0.0001), false);
  assert.equal(shouldPlayerWin(100, () => 0.9999), true);
  assert.equal(shouldPlayerWin(60, () => 0.59), true);
  assert.equal(shouldPlayerWin(60, () => 0.61), false);
});

test('drawControlledOutcome obeys target win rate and falls back cleanly on rare picks', () => {
  let calls = 0;
  const won = drawControlledOutcome({
    winRatePct: 100,
    draw: () => {
      calls += 1;
      return calls === 4 ? 'WIN' : 'LOSE';
    },
    isWin: (v) => v === 'WIN',
    maxAttempts: 10,
  });
  assert.equal(won, 'WIN');

  const forcedWin = drawControlledOutcome({
    winRatePct: 100,
    draw: () => 'LOSE',
    isWin: (v) => v === 'WIN',
    maxAttempts: 3,
    fallbackWin: () => 'WIN',
  });
  assert.equal(forcedWin, 'WIN');
});

test('generateControlledCrashPoint crashes low at 0% and hits 1000x+ when win rate and cap are high', () => {
  for (let i = 0; i < 20; i += 1) {
    const low = generateControlledCrashPoint({ winRatePct: 0, maxMultiplier: 1000 });
    assert.ok(low <= 1.2, `expected low crash <= 1.2, got ${low}`);
  }

  let hit1000Plus = false;
  for (let i = 0; i < 200; i += 1) {
    const hi = generateControlledCrashPoint({ winRatePct: 100, maxMultiplier: 2000 });
    assert.ok(hi >= 3 && hi <= 2000, `expected 3..2000, got ${hi}`);
    if (hi >= 1000) hit1000Plus = true;
  }
  assert.equal(hit1000Plus, true, 'expected at least one 1000x+ flight at 100% win rate with 2000x cap');
});

test('nextCrashMultiplierTick accelerates smoothly for high multipliers', () => {
  assert.ok(nextCrashMultiplierTick(1.0) > 1.0 && nextCrashMultiplierTick(1.0) < 1.1);
  assert.ok(nextCrashMultiplierTick(300) - 300 > 20);
});

test('resolveControlledTradeExitPrice respects 100% and 0% win rates cleanly', () => {
  const winExit = resolveControlledTradeExitPrice({
    direction: 'buy',
    entryPrice: 100,
    rawExitPrice: 99,
    winRatePct: 100,
    decimals: 2,
  });
  assert.ok(winExit > 100);

  const loseExit = resolveControlledTradeExitPrice({
    direction: 'sell',
    entryPrice: 100,
    rawExitPrice: 98,
    winRatePct: 0,
    decimals: 2,
  });
  assert.ok(loseExit > 100);
});
