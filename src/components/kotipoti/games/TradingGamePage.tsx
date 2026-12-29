import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';
import {
  computeMovingAverage,
  createInitialCandles,
  getTradingPair,
  settleTradeOutcome,
  stepCandleSeries,
  TRADING_PAIRS,
  type CandlePoint,
  type TradeDirection,
  type TradingPairId,
} from '../../../utils/tradingEngine';
import { GameHistoryList } from './GamePageShell';
import {
  resolveControlledTradeExitPrice,
  resolveEffectiveWinRate,
} from '../../../utils/gameWinRate';

interface TradingGamePageProps {
  onBack: () => void;
  onDeposit: () => void;
}

interface ActiveTrade {
  id: string;
  pairId: TradingPairId;
  symbol: string;
  direction: TradeDirection;
  entryPrice: number;
  stake: number;
  payoutMult: number;
  durationSec: number;
  openedAt: number;
  expiresAt: number;
}

const DURATIONS = [10, 15, 30, 60] as const;
const STAKES = [10, 50, 100, 500, 1000] as const;
const CHART_POSTER = '/assets/aistudio/maxim-hopman-fiXLQXAhCfk-unsplash_c865c225.jpg';

export function TradingGamePage({ onBack, onDeposit }: TradingGamePageProps) {
  const { profile, appSettings, placeVirtualPlay, settleTradingPlay, showToast } = useKotipoti();
  const [pairId, setPairId] = useState<TradingPairId>('BTCUSDT');
  const [durationSec, setDurationSec] = useState<number>(15);
  const [stake, setStake] = useState<number>(50);
  const [candlesByPair, setCandlesByPair] = useState<Record<TradingPairId, CandlePoint[]>>(() => ({
    BTCUSDT: createInitialCandles(getTradingPair('BTCUSDT'), 46),
    ETHUSDT: createInitialCandles(getTradingPair('ETHUSDT'), 46),
    XAUUSD: createInitialCandles(getTradingPair('XAUUSD'), 46),
    EURUSD: createInitialCandles(getTradingPair('EURUSD'), 46),
  }));
  const [activeTrades, setActiveTrades] = useState<ActiveTrade[]>([]);
  const [openingTrade, setOpeningTrade] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [lastFlash, setLastFlash] = useState<{ text: string; kind: 'win' | 'loss' | 'draw' } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tickCountRef = useRef(0);
  const settlingIdsRef = useRef<Set<string>>(new Set());
  const candlesRef = useRef(candlesByPair);
  const settlePlayRef = useRef(settleTradingPlay);
  const showToastRef = useRef(showToast);
  const appSettingsRef = useRef(appSettings);

  useEffect(() => {
    candlesRef.current = candlesByPair;
  }, [candlesByPair]);

  useEffect(() => {
    settlePlayRef.current = settleTradingPlay;
  }, [settleTradingPlay]);

  useEffect(() => {
    showToastRef.current = showToast;
  }, [showToast]);

  useEffect(() => {
    appSettingsRef.current = appSettings;
  }, [appSettings]);

  const pair = getTradingPair(pairId);
  const candles = candlesByPair[pairId];
  const latestCandle = candles[candles.length - 1];
  const firstCandle = candles[0];
  const livePrice = latestCandle?.close ?? pair.basePrice;
  const openPrice = firstCandle?.open ?? pair.basePrice;
  const changePct = openPrice > 0 ? ((livePrice - openPrice) / openPrice) * 100 : 0;

  const balance = profile?.demoBalance ?? 0;
  const lockedStake = useMemo(
    () => activeTrades.reduce((sum, t) => sum + t.stake, 0),
    [activeTrades],
  );
  // Stake is already deducted immediately from profile.demoBalance when each trade opens.
  const availableBalance = Math.max(0, balance);

  const settleTrade = useCallback(async (trade: ActiveTrade, rawExitPrice: number) => {
    const tPair = getTradingPair(trade.pairId);
    const exitPrice = resolveControlledTradeExitPrice({
      direction: trade.direction,
      entryPrice: trade.entryPrice,
      rawExitPrice,
      winRatePct: resolveEffectiveWinRate(appSettingsRef.current, 'trading-pro'),
      decimals: tPair.decimals,
    });
    const outcome = settleTradeOutcome({
      direction: trade.direction,
      entryPrice: trade.entryPrice,
      exitPrice,
      stake: trade.stake,
      payoutMult: trade.payoutMult,
    });

    const outcomeText =
      outcome.outcomeKind === 'win'
        ? `জয়! ${trade.entryPrice.toFixed(tPair.decimals)} → ${exitPrice.toFixed(tPair.decimals)}`
        : outcome.outcomeKind === 'draw'
          ? `ড্র (ফেরত) @ ${exitPrice.toFixed(tPair.decimals)}`
          : `লস! ${trade.entryPrice.toFixed(tPair.decimals)} → ${exitPrice.toFixed(tPair.decimals)}`;

    await settlePlayRef.current({
      playId: trade.id,
      method: `ট্রেডিং ${trade.symbol}`,
      status: outcome.status === 'lost' ? 'lost' : 'won',
      payout: outcome.payout,
      outcome: outcomeText,
    });

    if (outcome.outcomeKind === 'win') {
      setLastFlash({ text: `জয়! +${formatBdt(outcome.payout, false)}`, kind: 'win' });
      showToastRef.current(`ট্রেড জয়! +${formatBdt(outcome.payout, false)}`);
    } else if (outcome.outcomeKind === 'draw') {
      setLastFlash({ text: `ড্র — ${formatBdt(outcome.payout, false)} ফেরত`, kind: 'draw' });
      showToastRef.current(`ট্রেড ড্র! স্টেক ফেরত হয়েছে।`);
    } else {
      setLastFlash({ text: `লস (-${formatBdt(trade.stake, false)})`, kind: 'loss' });
      showToastRef.current(`ট্রেড ক্লোজ: মার্কেট বিপরীতে গেছে।`);
    }

    setActiveTrades((prev) => prev.filter((t) => t.id !== trade.id));
    settlingIdsRef.current.delete(trade.id);
  }, []);

  // Live candlestick engine loop
  useEffect(() => {
    const id = window.setInterval(() => {
      tickCountRef.current += 1;
      const openNew = tickCountRef.current % 3 === 0;
      const waveBias = Math.sin(tickCountRef.current / 9) * 0.14;
      setCandlesByPair((prev) => ({
        BTCUSDT: stepCandleSeries(prev.BTCUSDT, getTradingPair('BTCUSDT'), openNew, waveBias),
        ETHUSDT: stepCandleSeries(prev.ETHUSDT, getTradingPair('ETHUSDT'), openNew, -waveBias * 0.8),
        XAUUSD: stepCandleSeries(prev.XAUUSD, getTradingPair('XAUUSD'), openNew, waveBias * 0.6),
        EURUSD: stepCandleSeries(prev.EURUSD, getTradingPair('EURUSD'), openNew, -waveBias * 0.5),
      }));
      setNowMs(Date.now());
    }, 450);
    return () => window.clearInterval(id);
  }, []);

  // Settle expired trades automatically using current live price
  useEffect(() => {
    for (const t of activeTrades) {
      if (nowMs >= t.expiresAt && !settlingIdsRef.current.has(t.id)) {
        settlingIdsRef.current.add(t.id);
        const series = candlesRef.current[t.pairId];
        const exitPrice = series[series.length - 1]?.close ?? t.entryPrice;
        void settleTrade(t, exitPrice);
      }
    }
  }, [activeTrades, nowMs, settleTrade]);

  // Clear flash banner after 3.2s
  useEffect(() => {
    if (!lastFlash) return;
    const t = window.setTimeout(() => setLastFlash(null), 3200);
    return () => window.clearTimeout(t);
  }, [lastFlash]);

  // Render high-DPI OLED candlestick chart with glowing MA7/MA14/MA25 lines
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 360;
    const height = canvas.clientHeight || 270;
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Pure OLED black backdrop matching reference screenshot
    ctx.fillStyle = '#02050A';
    ctx.fillRect(0, 0, width, height);

    const padTop = 18;
    const padBottom = 18;
    const padLeft = 6;
    const padRight = 64;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    // Collect min/max including active trade entry lines for this pair
    const pairTrades = activeTrades.filter((t) => t.pairId === pairId);
    let minP = Infinity;
    let maxP = -Infinity;
    for (const c of candles) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
    }
    for (const tr of pairTrades) {
      if (tr.entryPrice < minP) minP = tr.entryPrice;
      if (tr.entryPrice > maxP) maxP = tr.entryPrice;
    }
    if (!Number.isFinite(minP) || !Number.isFinite(maxP)) return;
    const span = Math.max(maxP - minP, pair.basePrice * 0.001);
    minP -= span * 0.14;
    maxP += span * 0.14;
    const totalSpan = maxP - minP;

    const yFor = (p: number) => padTop + ((maxP - p) / totalSpan) * plotH;
    const stepX = plotW / Math.max(1, candles.length);

    // Subtle horizontal & vertical grid lines
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.09)';
    ctx.lineWidth = 1;
    const gridRows = 5;
    ctx.font = '600 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    for (let r = 0; r <= gridRows; r += 1) {
      const y = padTop + (plotH / gridRows) * r;
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      const priceLabel = (maxP - (totalSpan / gridRows) * r).toFixed(pair.decimals);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.fillText(priceLabel, width - padRight + 5, y + 3);
    }

    for (let col = 0; col <= 4; col += 1) {
      const x = padLeft + (plotW / 4) * col;
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, height - padBottom);
      ctx.stroke();
    }

    // Draw candlesticks (hollow neon green bullish, solid crimson bearish — matching reference photo!)
    const bodyW = Math.max(3, Math.min(8, stepX * 0.62));
    for (let i = 0; i < candles.length; i += 1) {
      const c = candles[i];
      const cx = padLeft + i * stepX + stepX / 2;
      const bull = c.close >= c.open;
      const yHigh = yFor(c.high);
      const yLow = yFor(c.low);
      const yOpen = yFor(c.open);
      const yClose = yFor(c.close);
      const top = Math.min(yOpen, yClose);
      const bodyH = Math.max(2, Math.abs(yClose - yOpen));

      ctx.strokeStyle = bull ? '#10E587' : '#EF233C';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(cx, yHigh);
      ctx.lineTo(cx, yLow);
      ctx.stroke();

      if (bull) {
        ctx.fillStyle = '#02050A';
        ctx.fillRect(cx - bodyW / 2, top, bodyW, bodyH);
        ctx.strokeStyle = '#10E587';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(cx - bodyW / 2, top, bodyW, bodyH);
      } else {
        ctx.fillStyle = '#EF233C';
        ctx.fillRect(cx - bodyW / 2, top, bodyW, bodyH);
      }
    }

    // Draw glowing MA curves (MA7 yellow, MA14 cyan, MA25 indigo) matching reference image!
    const drawMA = (period: number, color: string, lineWidth: number) => {
      const ma = computeMovingAverage(candles, period);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = lineWidth;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      let started = false;
      for (let i = 0; i < ma.length; i += 1) {
        const val = ma[i];
        if (val === null) continue;
        const x = padLeft + i * stepX + stepX / 2;
        const y = yFor(val);
        if (!started) {
          ctx.moveTo(x, y);
          started = true;
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.stroke();
      ctx.restore();
    };

    drawMA(25, 'rgba(99, 102, 241, 0.92)', 2.4);
    drawMA(14, 'rgba(56, 189, 248, 0.95)', 1.8);
    drawMA(7, 'rgba(254, 240, 138, 0.95)', 1.6);

    // Draw active trade entry lines
    for (const tr of pairTrades) {
      const ey = yFor(tr.entryPrice);
      const isBuy = tr.direction === 'buy';
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = isBuy ? '#10E587' : '#F43F5E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(padLeft, ey);
      ctx.lineTo(width - padRight, ey);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = isBuy ? '#059669' : '#E11D48';
      ctx.fillRect(padLeft + 2, ey - 9, 64, 15);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 8.5px ui-monospace, monospace';
      ctx.fillText(isBuy ? '▲ BUY' : '▼ SELL', padLeft + 6, ey + 1);
      ctx.restore();
    }

    // Current live price dashed line & pill
    const ly = yFor(livePrice);
    const lastBull = latestCandle ? latestCandle.close >= latestCandle.open : true;
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = lastBull ? 'rgba(16, 229, 135, 0.75)' : 'rgba(239, 35, 60, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padLeft, ly);
    ctx.lineTo(width - padRight, ly);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = lastBull ? '#10B981' : '#E11D48';
    ctx.beginPath();
    ctx.roundRect(width - padRight + 2, ly - 9, padRight - 4, 18, 4);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 9.5px ui-monospace, SFMono-Regular, monospace';
    ctx.fillText(livePrice.toFixed(pair.decimals), width - padRight + 6, ly + 3);
    ctx.restore();
  }, [activeTrades, candles, latestCandle, livePrice, pair.basePrice, pair.decimals, pairId]);

  async function openTrade(direction: TradeDirection) {
    if (stake <= 0 || openingTrade) return;
    if (stake > availableBalance) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! জমা দিন বা স্টেক কমান।');
      return;
    }

    setOpeningTrade(true);
    try {
      const now = Date.now();
      const tradeId = `tr_${now}_${Math.floor(Math.random() * 900 + 100)}`;
      const dirLabel = direction === 'buy' ? 'BUY ▲' : 'SELL ▼';

      // Deduct stake immediately as a pending trading-pro play round.
      const res = await placeVirtualPlay({
        playId: tradeId,
        gameId: 'trading-pro',
        gameTitle: `ট্রেডিং ${pair.symbol}`,
        selection: `${pair.symbol} · ${dirLabel} (${durationSec}s @ ${livePrice.toFixed(pair.decimals)})`,
        outcome: `চলমান (${durationSec}s অপেক্ষমাণ)`,
        stake,
        payout: 0,
        status: 'pending',
      });

      if (!res.ok) return;

      const trade: ActiveTrade = {
        id: res.playId ?? tradeId,
        pairId,
        symbol: pair.symbol,
        direction,
        entryPrice: livePrice,
        stake,
        payoutMult: pair.payoutMult,
        durationSec,
        openedAt: now,
        expiresAt: now + durationSec * 1000,
      };
      setActiveTrades((prev) => [trade, ...prev]);
      showToast(
        `${pair.symbol} ${dirLabel} ওপেন! ৳${stake} কাটা হয়েছে (${durationSec}s @ ${livePrice.toFixed(pair.decimals)})`,
      );
    } finally {
      setOpeningTrade(false);
    }
  }

  return (
    <div className="min-h-dvh bg-[#02050A] pb-12 text-white">
      {/* Top OLED Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/10 bg-[#050811]/95 px-3 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="পিছনে যান"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/5 text-white active:scale-95"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <img
              src={CHART_POSTER}
              alt="Trading Pro"
              className="h-7 w-7 rounded-md border border-emerald-400/40 object-cover"
            />
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-black tracking-wide text-white">কোটিপতি ট্রেডিং</span>
                <span className="rounded bg-emerald-500/20 px-1.5 py-[1px] text-[8.5px] font-black text-emerald-300">
                  LIVE
                </span>
              </div>
              <p className="text-[9px] text-slate-400">ক্যান্ডেলস্টিক Buy / Sell ট্রেডিং</p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onDeposit}
          className="font-mono-num inline-flex items-center gap-1 rounded-full border border-amber-400/35 bg-[#12192B] px-3 py-1 text-xs font-black text-[#FDE68A]"
        >
          <Wallet className="h-3.5 w-3.5 text-amber-300" />
          {formatBdt(availableBalance)}
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-3 p-3">
        {/* Pair Selector Strip */}
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {TRADING_PAIRS.map((p) => {
            const series = candlesByPair[p.id];
            const last = series[series.length - 1]?.close ?? p.basePrice;
            const start = series[0]?.open ?? p.basePrice;
            const pct = start > 0 ? ((last - start) / start) * 100 : 0;
            const active = p.id === pairId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPairId(p.id)}
                className={`min-w-[122px] shrink-0 rounded-xl border px-2.5 py-1.5 text-left transition-all ${
                  active
                    ? 'border-emerald-400/70 bg-emerald-500/10 shadow-[0_0_16px_rgba(16,185,129,0.2)]'
                    : 'border-white/10 bg-[#0A0F1D]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10.5px] font-black text-white">{p.symbol}</span>
                  <span className={`font-mono-num text-[9px] font-bold ${pct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {pct >= 0 ? '+' : ''}{pct.toFixed(2)}%
                  </span>
                </div>
                <p className="font-mono-num text-[10px] font-bold text-slate-300">
                  {last.toFixed(p.decimals)}
                </p>
              </button>
            );
          })}
        </div>

        {/* Live Price & OHLC Header Card */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#02050A] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#060B16] px-3 py-2">
            <div>
              <div className="flex items-center gap-2">
                <span className="font-mono-num text-lg font-black tracking-tight text-white">
                  {livePrice.toFixed(pair.decimals)}
                </span>
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                    changePct >= 0
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  {changePct >= 0 ? '▲' : '▼'} {Math.abs(changePct).toFixed(2)}%
                </span>
              </div>
              {latestCandle && (
                <div className="font-mono-num mt-0.5 flex items-center gap-2 text-[9px] text-slate-400">
                  <span>O {latestCandle.open.toFixed(pair.decimals)}</span>
                  <span>H {latestCandle.high.toFixed(pair.decimals)}</span>
                  <span>L {latestCandle.low.toFixed(pair.decimals)}</span>
                  <span>C {latestCandle.close.toFixed(pair.decimals)}</span>
                </div>
              )}
            </div>

            <div className="text-right">
              <span className="inline-block rounded-full border border-emerald-400/35 bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-300">
                পেআউট {pair.payoutMult.toFixed(2)}×
              </span>
              <div className="mt-1 flex items-center justify-end gap-2 text-[8.5px] font-bold">
                <span className="text-[#FEF08A]">● MA7</span>
                <span className="text-[#38BDF8]">● MA14</span>
                <span className="text-[#818CF8]">● MA25</span>
              </div>
            </div>
          </div>

          {/* Candlestick Canvas */}
          <div className="relative h-[265px] w-full bg-[#02050A]">
            <canvas
              ref={canvasRef}
              className="block h-full w-full"
              aria-label={`${pair.symbol} live candlestick chart`}
            />

            {lastFlash && (
              <div
                className={`pointer-events-none absolute left-1/2 top-3 -translate-x-1/2 rounded-full border px-4 py-1 text-xs font-black shadow-xl backdrop-blur ${
                  lastFlash.kind === 'win'
                    ? 'border-emerald-300/60 bg-emerald-600/90 text-white'
                    : lastFlash.kind === 'draw'
                      ? 'border-amber-300/60 bg-amber-600/90 text-white'
                      : 'border-rose-300/60 bg-rose-600/90 text-white'
                }`}
              >
                {lastFlash.text}
              </div>
            )}
          </div>
        </section>

        {/* Active Open Trades */}
        {activeTrades.length > 0 && (
          <section className="space-y-1.5 rounded-2xl border border-white/10 bg-[#080E1B] p-2.5">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10.5px] font-black text-slate-300">
                চলমান ট্রেড ({activeTrades.length})
              </span>
              <span className="font-mono-num text-[10px] font-bold text-amber-300">
                লকড: {formatBdt(lockedStake, false)}
              </span>
            </div>
            {activeTrades.map((t) => {
              const tPair = getTradingPair(t.pairId);
              const tSeries = candlesByPair[t.pairId];
              const cur = tSeries[tSeries.length - 1]?.close ?? t.entryPrice;
              const diff = cur - t.entryPrice;
              const winning = t.direction === 'buy' ? diff > 0 : diff < 0;
              const remMs = Math.max(0, t.expiresAt - nowMs);
              const remSec = Math.ceil(remMs / 1000);
              const pct = Math.min(100, (remMs / (t.durationSec * 1000)) * 100);
              return (
                <div
                  key={t.id}
                  className="overflow-hidden rounded-xl border border-white/10 bg-[#0D1528] p-2 text-[11px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9.5px] font-black ${
                          t.direction === 'buy'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-rose-500/20 text-rose-300'
                        }`}
                      >
                        {t.direction === 'buy' ? 'BUY ▲' : 'SELL ▼'}
                      </span>
                      <span className="font-bold text-white">{t.symbol}</span>
                      <span className="font-mono-num text-[10px] text-slate-400">
                        @{t.entryPrice.toFixed(tPair.decimals)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`font-mono-num text-[10px] font-black ${
                          winning ? 'text-emerald-300' : 'text-rose-300'
                        }`}
                      >
                        {winning ? `+${formatBdt(Math.round(t.stake * t.payoutMult), false)}` : 'লস জোনে'}
                      </span>
                      <span className="font-mono-num rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                        {remSec}s
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
                    <div
                      className={`h-full transition-all duration-300 ${
                        winning ? 'bg-emerald-400' : 'bg-rose-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {/* Controls Panel: Duration + Stake + BUY/SELL */}
        <section className="space-y-3 rounded-2xl border border-white/10 bg-[#080E1B] p-3">
          {/* Duration Row */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300">সময়কাল (Expiry)</span>
              <span className="font-mono-num font-bold text-cyan-300">{durationSec} সেকেন্ড</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {DURATIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDurationSec(sec)}
                  className={`font-mono-num h-9 rounded-xl border text-xs font-black transition-all ${
                    durationSec === sec
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                      : 'border-white/10 bg-[#0D1528] text-slate-300'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>

          {/* Stake Row */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-bold text-slate-300">ট্রেড পরিমাণ (Stake)</span>
              <span className="font-mono-num font-bold text-[#FDE68A]">
                সম্ভাব্য জয়: {formatBdt(Math.round(stake * pair.payoutMult), false)}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {STAKES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStake(s)}
                  className={`font-mono-num h-9 rounded-xl border text-[11px] font-black transition-all ${
                    stake === s
                      ? 'border-amber-400 bg-amber-500/25 text-[#FEF08A]'
                      : 'border-white/10 bg-[#0D1528] text-slate-300'
                  }`}
                >
                  ৳{s}
                </button>
              ))}
            </div>
          </div>

          {/* Big BUY / SELL Buttons */}
          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              disabled={openingTrade}
              onClick={() => void openTrade('buy')}
              className="flex h-14 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#10E587] to-[#059669] text-[#032014] shadow-[0_8px_24px_rgba(16,185,129,0.35)] transition-transform active:scale-95 disabled:opacity-60"
            >
              <span className="flex items-center gap-1 text-sm font-black">
                <TrendingUp className="h-4 w-4" /> BUY (আপ)
              </span>
              <span className="font-mono-num text-[10px] font-bold opacity-85">
                {pair.payoutMult.toFixed(2)}× · দাম বাড়বে
              </span>
            </button>

            <button
              type="button"
              disabled={openingTrade}
              onClick={() => void openTrade('sell')}
              className="flex h-14 flex-col items-center justify-center rounded-2xl bg-gradient-to-b from-[#FF3B5C] to-[#BE123C] text-white shadow-[0_8px_24px_rgba(244,63,94,0.35)] transition-transform active:scale-95 disabled:opacity-60"
            >
              <span className="flex items-center gap-1 text-sm font-black">
                <TrendingDown className="h-4 w-4" /> SELL (ডাউন)
              </span>
              <span className="font-mono-num text-[10px] font-bold opacity-90">
                {pair.payoutMult.toFixed(2)}× · দাম কমবে
              </span>
            </button>
          </div>
        </section>

        {/* Recent Trade History */}
        <GameHistoryList gameId="trading-pro" />

        <p className="text-center text-[10px] leading-relaxed text-slate-500">
          ভার্চুয়াল পয়েন্টস ক্যান্ডেলস্টিক ট্রেডিং সিমুলেটর — কোনো বাস্তব অর্থ লেনদেন হয় না।
        </p>
      </div>
    </div>
  );
}
