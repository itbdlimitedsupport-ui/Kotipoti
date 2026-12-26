import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeMovingAverage,
  createInitialCandles,
  getTradingPair,
  settleTradeOutcome,
  stepCandleSeries,
} from './tradingEngine';

test('createInitialCandles produces valid OHLC candlesticks', () => {
  const pair = getTradingPair('BTCUSDT');
  const candles = createInitialCandles(pair, 32, () => 0.62);
  assert.equal(candles.length, 32);
  for (const c of candles) {
    assert.ok(c.high >= Math.max(c.open, c.close));
    assert.ok(c.low <= Math.min(c.open, c.close));
    assert.ok(c.close > 0);
  }
});

test('stepCandleSeries updates active candle and caps array length on new candles', () => {
  const pair = getTradingPair('ETHUSDT');
  const initial = createInitialCandles(pair, 20, () => 0.45);
  const ticked = stepCandleSeries(initial, pair, false, 0, () => 0.8, 20);
  assert.equal(ticked.length, 20);
  assert.ok(ticked[19].close >= initial[19].close);

  const pushed = stepCandleSeries(ticked, pair, true, 0, () => 0.55, 20);
  assert.equal(pushed.length, 20);
  assert.equal(pushed[19].open, ticked[19].close);
});

test('computeMovingAverage returns null before period and accurate averages after', () => {
  const closes = [10, 20, 30, 40, 50].map((v, i) => ({
    ts: i,
    open: v,
    high: v,
    low: v,
    close: v,
  }));
  const ma3 = computeMovingAverage(closes, 3);
  assert.deepEqual(ma3, [null, null, 20, 30, 40]);
});

test('settleTradeOutcome scores BUY, SELL, and DRAW accurately', () => {
  const buyWin = settleTradeOutcome({
    direction: 'buy',
    entryPrice: 100,
    exitPrice: 105,
    stake: 100,
    payoutMult: 1.88,
  });
  assert.equal(buyWin.outcomeKind, 'win');
  assert.equal(buyWin.payout, 188);

  const sellWin = settleTradeOutcome({
    direction: 'sell',
    entryPrice: 100,
    exitPrice: 95,
    stake: 100,
    payoutMult: 1.88,
  });
  assert.equal(sellWin.outcomeKind, 'win');
  assert.equal(sellWin.payout, 188);

  const buyLoss = settleTradeOutcome({
    direction: 'buy',
    entryPrice: 100,
    exitPrice: 98,
    stake: 100,
    payoutMult: 1.88,
  });
  assert.equal(buyLoss.outcomeKind, 'loss');
  assert.equal(buyLoss.payout, 0);

  const draw = settleTradeOutcome({
    direction: 'sell',
    entryPrice: 100,
    exitPrice: 100,
    stake: 50,
    payoutMult: 1.88,
  });
  assert.equal(draw.outcomeKind, 'draw');
  assert.equal(draw.payout, 50);
});
