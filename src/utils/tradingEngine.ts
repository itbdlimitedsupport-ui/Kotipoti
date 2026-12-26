export type TradingPairId = 'BTCUSDT' | 'ETHUSDT' | 'XAUUSD' | 'EURUSD';
export type TradeDirection = 'buy' | 'sell';

export interface TradingPairConfig {
  id: TradingPairId;
  symbol: string;
  labelBn: string;
  basePrice: number;
  volatility: number;
  decimals: number;
  payoutMult: number;
  accent: string;
}

export interface CandlePoint {
  ts: number;
  open: number;
  high: number;
  low: number;
  close: number;
}

export const TRADING_PAIRS: TradingPairConfig[] = [
  {
    id: 'BTCUSDT',
    symbol: 'BTC/USDT',
    labelBn: 'বিটকয়েন',
    basePrice: 94250,
    volatility: 0.0014,
    decimals: 2,
    payoutMult: 1.88,
    accent: '#F59E0B',
  },
  {
    id: 'ETHUSDT',
    symbol: 'ETH/USDT',
    labelBn: 'ইথেরিয়াম',
    basePrice: 3380,
    volatility: 0.0016,
    decimals: 2,
    payoutMult: 1.86,
    accent: '#38BDF8',
  },
  {
    id: 'XAUUSD',
    symbol: 'XAU/USD',
    labelBn: 'গোল্ড (সোনা)',
    basePrice: 2648.5,
    volatility: 0.0008,
    decimals: 2,
    payoutMult: 1.85,
    accent: '#FDE047',
  },
  {
    id: 'EURUSD',
    symbol: 'EUR/USD',
    labelBn: 'ইউরো / ডলার',
    basePrice: 1.0542,
    volatility: 0.0005,
    decimals: 4,
    payoutMult: 1.84,
    accent: '#10B981',
  },
];

export function getTradingPair(id: TradingPairId): TradingPairConfig {
  return TRADING_PAIRS.find((p) => p.id === id) ?? TRADING_PAIRS[0];
}

export function roundPrice(price: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(price * factor) / factor;
}

/**
 * Generates an initial realistic OHLC candlestick series with gentle trends
 * and occasional pullbacks so MA lines form smooth visual curves.
 */
export function createInitialCandles(
  pair: TradingPairConfig,
  count = 46,
  rng: () => number = Math.random,
): CandlePoint[] {
  const candles: CandlePoint[] = [];
  let price = pair.basePrice;
  let drift = (rng() - 0.5) * pair.volatility * 0.6;
  const now = Date.now();

  for (let i = count - 1; i >= 0; i -= 1) {
    if (i % 7 === 0) {
      drift = (rng() - 0.5) * pair.volatility * 0.85;
    }
    const open = price;
    const changePct = drift + (rng() - 0.5) * pair.volatility * 2.1;
    const close = Math.max(pair.basePrice * 0.7, open * (1 + changePct));
    const wickUp = Math.abs(rng()) * pair.volatility * 0.9 * Math.max(open, close);
    const wickDown = Math.abs(rng()) * pair.volatility * 0.9 * Math.min(open, close);
    candles.push({
      ts: now - i * 1500,
      open: roundPrice(open, pair.decimals),
      high: roundPrice(Math.max(open, close) + wickUp, pair.decimals),
      low: roundPrice(Math.max(pair.basePrice * 0.5, Math.min(open, close) - wickDown), pair.decimals),
      close: roundPrice(close, pair.decimals),
    });
    price = close;
  }

  return candles;
}

/**
 * Advances the live candlestick chart by either ticking the latest forming candle
 * or pushing a fresh candle when `openNewCandle` is true.
 */
export function stepCandleSeries(
  candles: CandlePoint[],
  pair: TradingPairConfig,
  openNewCandle: boolean,
  bias = 0,
  rng: () => number = Math.random,
  maxCandles = 48,
): CandlePoint[] {
  if (candles.length === 0) return createInitialCandles(pair, maxCandles, rng);
  const last = candles[candles.length - 1];

  if (openNewCandle) {
    const open = last.close;
    const deltaPct = (rng() - 0.5 + bias) * pair.volatility * 0.9;
    const close = Math.max(pair.basePrice * 0.7, open * (1 + deltaPct));
    const high = Math.max(open, close) * (1 + Math.abs(rng()) * pair.volatility * 0.25);
    const low = Math.max(pair.basePrice * 0.5, Math.min(open, close) * (1 - Math.abs(rng()) * pair.volatility * 0.25));
    const next: CandlePoint = {
      ts: Date.now(),
      open: roundPrice(open, pair.decimals),
      high: roundPrice(high, pair.decimals),
      low: roundPrice(low, pair.decimals),
      close: roundPrice(close, pair.decimals),
    };
    const out = [...candles, next];
    return out.length > maxCandles ? out.slice(out.length - maxCandles) : out;
  }

  const tickPct = (rng() - 0.5 + bias) * pair.volatility * 0.75;
  const rawClose = Math.max(pair.basePrice * 0.7, last.close * (1 + tickPct));
  const close = roundPrice(rawClose, pair.decimals);
  const updated: CandlePoint = {
    ...last,
    close,
    high: roundPrice(Math.max(last.high, close), pair.decimals),
    low: roundPrice(Math.min(last.low, close), pair.decimals),
  };
  return [...candles.slice(0, -1), updated];
}

/**
 * Simple Moving Average over candle close prices. Returns null for indices before `period - 1`.
 */
export function computeMovingAverage(candles: CandlePoint[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i += 1) {
    sum += candles[i].close;
    if (i >= period) sum -= candles[i - period].close;
    if (i < period - 1) {
      out.push(null);
    } else {
      out.push(sum / period);
    }
  }
  return out;
}

export interface TradeSettlement {
  status: 'won' | 'lost' | 'pending';
  outcomeKind: 'win' | 'loss' | 'draw';
  payout: number;
  priceDiff: number;
}

/**
 * Evaluates a BUY (UP) or SELL (DOWN) trade outcome between entry and exit prices.
 */
export function settleTradeOutcome(params: {
  direction: TradeDirection;
  entryPrice: number;
  exitPrice: number;
  stake: number;
  payoutMult: number;
}): TradeSettlement {
  const safeStake = Math.max(0, Math.round(params.stake));
  const diff = params.exitPrice - params.entryPrice;

  if (Math.abs(diff) < 1e-8) {
    return { status: 'won', outcomeKind: 'draw', payout: safeStake, priceDiff: 0 };
  }

  const won = params.direction === 'buy' ? diff > 0 : diff < 0;
  if (won) {
    return {
      status: 'won',
      outcomeKind: 'win',
      payout: Math.round(safeStake * Math.max(1.01, params.payoutMult)),
      priceDiff: diff,
    };
  }

  return {
    status: 'lost',
    outcomeKind: 'loss',
    payout: 0,
    priceDiff: diff,
  };
}
