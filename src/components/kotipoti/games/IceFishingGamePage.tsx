import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Fish, RefreshCw, RotateCcw, Sparkles } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import {
  ICE_WHEEL_SEGMENTS,
  resolveIceFishingRound,
  type IceBetSpot,
  type IceRoundOutcome,
} from '../../../utils/iceFishingEngine';

const SPLASH_ART = '/assets/aistudio/Screenshot_20261226-200637_f3705897.png';
const CHIPS = [10, 25, 50, 100, 500];

const SEGMENT_DEG = 360 / ICE_WHEEL_SEGMENTS.length;

function describeArc(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const rad = Math.PI / 180;
  const x1 = cx + r * Math.cos((startDeg - 90) * rad);
  const y1 = cy + r * Math.sin((startDeg - 90) * rad);
  const x2 = cx + r * Math.cos((endDeg - 90) * rad);
  const y2 = cy + r * Math.sin((endDeg - 90) * rad);
  return `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
}

export function IceFishingGamePage({
  onBack,
  onDeposit,
}: {
  onBack: () => void;
  onDeposit: () => void;
}) {
  const { profile, appSettings, placeVirtualPlay, showToast, refreshBalance } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;

  const [showSplash, setShowSplash] = useState(true);
  const [selectedChip, setSelectedChip] = useState(10);
  const [bets, setBets] = useState<Partial<Record<IceBetSpot, number>>>({});
  const [history, setHistory] = useState<{ spot: IceBetSpot; mult: number }[]>([
    { spot: 'white', mult: 1 },
    { spot: 'slate', mult: 1 },
    { spot: 'lil_blues', mult: 6 },
    { spot: 'white', mult: 1 },
    { spot: 'big_oranges', mult: 10 },
  ]);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [resultOverlay, setResultOverlay] = useState<IceRoundOutcome | null>(null);
  const [countdown, setCountdown] = useState(15);

  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const t = window.setTimeout(() => setShowSplash(false), 1500);
    return () => window.clearTimeout(t);
  }, []);

  useEffect(() => {
    if (showSplash || spinning) return;
    timerRef.current = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 15 : prev - 1));
    }, 1000);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [showSplash, spinning]);

  const totalStake = useMemo(
    () => (Object.values(bets) as number[]).reduce((sum, v) => sum + (v || 0), 0),
    [bets],
  );

  const addBet = (spot: IceBetSpot) => {
    if (spinning) return;
    if (balance < totalStake + selectedChip) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      return;
    }
    setBets((prev) => ({ ...prev, [spot]: (prev[spot] ?? 0) + selectedChip }));
  };

  const addAllBonuses = () => {
    if (spinning) return;
    const needed = selectedChip * 3;
    if (balance < totalStake + needed) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      return;
    }
    setBets((prev) => ({
      ...prev,
      lil_blues: (prev.lil_blues ?? 0) + selectedChip,
      big_oranges: (prev.big_oranges ?? 0) + selectedChip,
      huge_reds: (prev.huge_reds ?? 0) + selectedChip,
    }));
  };

  const doubleBets = () => {
    if (spinning || totalStake === 0) return;
    if (balance < totalStake * 2) {
      showToast('দ্বিগুণ করার মতো পর্যাপ্ত ব্যালেন্স নেই।');
      return;
    }
    setBets((prev) => {
      const next: Partial<Record<IceBetSpot, number>> = {};
      for (const k of Object.keys(prev) as IceBetSpot[]) {
        next[k] = (prev[k] ?? 0) * 2;
      }
      return next;
    });
  };

  const handleSpin = async () => {
    if (spinning) return;
    if (totalStake <= 0) {
      showToast('প্রথমে কমপক্ষে একটি বক্সে চিপ রাখুন!');
      return;
    }
    if (balance < totalStake) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      return;
    }

    setSpinning(true);
    setResultOverlay(null);
    const outcome = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'ice-fishing'),
      draw: () => resolveIceFishingRound(bets),
      isWin: (o) => o.totalPayout > 0,
      maxAttempts: 60,
    });

    // Compute rotation so winning segment lands cleanly beneath top pointer (0 deg)
    const segCenter = outcome.segmentIndex * SEGMENT_DEG + SEGMENT_DEG / 2;
    const currentNorm = ((wheelAngle % 360) + 360) % 360;
    const targetNorm = (360 - segCenter) % 360;
    const delta = (targetNorm - currentNorm + 360) % 360;
    const nextAngle = wheelAngle + 360 * 5 + delta;
    setWheelAngle(nextAngle);

    window.setTimeout(async () => {
      setHistory((prev) => [{ spot: outcome.segment.spot, mult: outcome.bonusMultiplier }, ...prev].slice(0, 12));
      setResultOverlay(outcome);
      await placeVirtualPlay({
        gameId: 'ice-fishing',
        gameTitle: 'Ice Fishing Live',
        selection: Object.entries(bets)
          .filter(([, v]) => (v ?? 0) > 0)
          .map(([k, v]) => `${k}:৳${v}`)
          .join(', '),
        outcome:
          outcome.bonusMultiplier > 1
            ? `${outcome.segment.label} ×${outcome.bonusMultiplier}`
            : outcome.segment.spot === 'white'
              ? 'White 1:1'
              : 'Slate 1:1',
        stake: outcome.totalStake,
        payout: outcome.totalPayout,
        status: outcome.totalPayout > 0 ? 'won' : 'lost',
      });
      setSpinning(false);
      setCountdown(15);
    }, 3400);
  };

  if (showSplash) {
    return (
      <div
        onClick={() => setShowSplash(false)}
        className="relative flex min-h-dvh cursor-pointer items-center justify-center overflow-hidden bg-[#061826]"
      >
        <img
          src={SPLASH_ART}
          alt="Ice Fishing Live"
          className="h-full w-full object-cover"
        />
        <div className="absolute bottom-10 rounded-full border border-cyan-300/60 bg-slate-950/75 px-5 py-2 text-xs font-black text-cyan-200 backdrop-blur">
          প্রবেশ করতে ট্যাপ করুন • ICE FISHING LIVE
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-gradient-to-b from-[#07263A] via-[#0A354E] to-[#041824] text-white">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-cyan-300/25 bg-[#062030]/95 px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-display text-sm font-black tracking-wide text-cyan-200">
            ICE FISHING LIVE
          </span>
          <span className="text-[10px] font-semibold text-sky-300">53-সেগমেন্ট আর্কটিক হুইল</span>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="flex items-center gap-1 rounded-xl border border-cyan-300/40 bg-cyan-500/15 px-2.5 py-1.5 text-xs font-extrabold text-cyan-100"
        >
          <span>{formatBdt(balance)}</span>
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-2.5 px-3 pb-4 pt-2.5">
        {/* Wheel Stage */}
        <div className="relative flex flex-col items-center justify-center rounded-3xl border border-cyan-200/35 bg-gradient-to-b from-[#0E4A68] to-[#062234] p-3 shadow-[0_12px_32px_rgba(0,0,0,0.45)]">
          {/* Countdown Ring */}
          <div className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full border-2 border-cyan-300 bg-[#061F2E]/90 text-xs font-black text-cyan-100">
            {spinning ? '...' : countdown}
          </div>

          {/* Pointer */}
          <div className="z-20 -mb-2 h-0 w-0 border-x-[10px] border-t-[16px] border-x-transparent border-t-[#FDE047] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]" />

          {/* 53-Segment Wheel SVG */}
          <div className="relative h-56 w-56 rounded-full border-4 border-[#BAE6FD] shadow-[0_0_28px_rgba(56,189,248,0.55)]">
            <svg
              viewBox="0 0 200 200"
              className="h-full w-full"
              style={{
                transform: `rotate(${wheelAngle}deg)`,
                transition: spinning ? 'transform 3.3s cubic-bezier(0.15, 0.85, 0.18, 1)' : 'none',
              }}
            >
              {ICE_WHEEL_SEGMENTS.map((seg) => (
                <path
                  key={seg.index}
                  d={describeArc(100, 100, 98, seg.index * SEGMENT_DEG, (seg.index + 1) * SEGMENT_DEG)}
                  fill={seg.color}
                  stroke="#0C4A6E"
                  strokeWidth="0.6"
                />
              ))}
              <circle cx="100" cy="100" r="24" fill="#0C4A6E" stroke="#E0F2FE" strokeWidth="3" />
            </svg>
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-cyan-200 bg-[#07263A] shadow-inner">
                <Fish className="h-6 w-6 text-cyan-300" />
              </div>
            </div>
          </div>

          {/* Recent Dots */}
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
            {history.slice(0, 10).map((h, i) => {
              const dotBg =
                h.spot === 'white'
                  ? 'bg-slate-200 text-slate-900'
                  : h.spot === 'slate'
                    ? 'bg-[#477087] text-white'
                    : h.spot === 'lil_blues'
                      ? 'bg-[#0284C7] text-white'
                      : h.spot === 'big_oranges'
                        ? 'bg-[#EA580C] text-white'
                        : 'bg-[#DC2626] text-white';
              return (
                <span
                  key={i}
                  className={`flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-[9px] font-black shadow ${dotBg}`}
                >
                  {h.mult > 1 ? `${h.mult}×` : '1'}
                </span>
              );
            })}
          </div>
        </div>

        {/* 1:1 Leaf Bet Row */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => addBet('white')}
            className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-slate-200 bg-gradient-to-b from-white to-slate-200 py-3 text-slate-900 shadow-lg active:scale-95"
          >
            <span className="font-display text-lg font-black">1:1</span>
            <span className="text-[10px] font-bold text-slate-600">WHITE LEAF</span>
            {bets.white ? (
              <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                ৳{bets.white}
              </span>
            ) : null}
          </button>

          <button
            type="button"
            onClick={() => addBet('slate')}
            className="relative flex flex-col items-center justify-center rounded-2xl border-2 border-sky-300 bg-gradient-to-b from-[#5B87A0] to-[#365B70] py-3 text-white shadow-lg active:scale-95"
          >
            <span className="font-display text-lg font-black">1:1</span>
            <span className="text-[10px] font-bold text-sky-100">SLATE LEAF</span>
            {bets.slate ? (
              <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950">
                ৳{bets.slate}
              </span>
            ) : null}
          </button>
        </div>

        {/* 3 Bonus Fish Cards */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'lil_blues' as const, title: "LIL' BLUES", mult: 'UP TO 50×', cls: 'from-[#0EA5E9] to-[#0369A1] border-sky-300' },
            { id: 'big_oranges' as const, title: 'BIG ORANGES', mult: 'UP TO 100×', cls: 'from-[#F97316] to-[#C2410C] border-orange-300' },
            { id: 'huge_reds' as const, title: 'HUGE REDS', mult: 'UP TO 500×', cls: 'from-[#EF4444] to-[#991B1B] border-red-300' },
          ].map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={() => addBet(card.id)}
              className={`relative flex flex-col items-center justify-center rounded-2xl border-2 bg-gradient-to-b px-1.5 py-3 text-center shadow-lg active:scale-95 ${card.cls}`}
            >
              <Fish className="mb-1 h-5 w-5 text-white drop-shadow" />
              <span className="text-[10px] font-black leading-tight text-white">{card.title}</span>
              <span className="mt-0.5 text-[8.5px] font-bold text-white/90">{card.mult}</span>
              {bets[card.id] ? (
                <span className="absolute -top-2 right-1 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow">
                  ৳{bets[card.id]}
                </span>
              ) : null}
            </button>
          ))}
        </div>

        {/* ALL BONUSES */}
        <button
          type="button"
          disabled={spinning}
          onClick={addAllBonuses}
          className="rounded-xl border border-cyan-300/40 bg-cyan-500/20 py-2 text-xs font-black tracking-wide text-cyan-100 active:scale-[0.98]"
        >
          ALL BONUSES (+৳{selectedChip * 3})
        </button>

        {/* Chip Selector & Action Bar */}
        <div className="mt-auto space-y-2 rounded-2xl border border-cyan-300/25 bg-[#051C2B] p-2.5">
          <div className="flex items-center justify-between gap-1">
            {CHIPS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedChip(c)}
                className={`flex h-9 flex-1 items-center justify-center rounded-full border-2 text-[11px] font-black transition-all ${
                  selectedChip === c
                    ? 'scale-105 border-[#FEF08A] bg-gradient-to-b from-[#F59E0B] to-[#B45309] text-white shadow'
                    : 'border-white/25 bg-white/10 text-cyan-100'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={spinning}
              onClick={() => setBets({})}
              className="flex h-10 items-center gap-1 rounded-xl border border-white/15 bg-white/10 px-3 text-xs font-bold"
            >
              <RotateCcw className="h-3.5 w-3.5" /> UNDO
            </button>

            <button
              type="button"
              disabled={spinning || totalStake === 0}
              onClick={doubleBets}
              className="h-10 rounded-xl border border-sky-300/40 bg-sky-500/20 px-3 text-xs font-black text-sky-100 disabled:opacity-40"
            >
              ×2
            </button>

            <button
              type="button"
              disabled={spinning || totalStake === 0}
              onClick={() => void handleSpin()}
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#0284C7] text-xs font-black text-[#041824] shadow-lg active:scale-95 disabled:opacity-45"
            >
              <Sparkles className="h-4 w-4" />
              {spinning ? 'ঘুরছে...' : `SPIN (৳${totalStake})`}
            </button>
          </div>
          {balance <= 0 && (
            <button
              type="button"
              onClick={onDeposit}
              className="w-full rounded-lg bg-amber-400/20 py-1 text-[11px] font-bold text-amber-200"
            >
              ব্যালেন্স যোগ করুন
            </button>
          )}
        </div>
      </main>

      {/* Result Overlay */}
      {resultOverlay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-3xl border-2 border-cyan-300 bg-gradient-to-b from-[#0E4A68] to-[#061D2C] p-5 text-center shadow-2xl">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-cyan-400/20 text-cyan-200">
              <Fish className="h-7 w-7" />
            </div>
            <div className="text-xs font-bold uppercase text-cyan-200">
              {resultOverlay.segment.spot === 'white'
                ? 'WHITE LEAF'
                : resultOverlay.segment.spot === 'slate'
                  ? 'SLATE LEAF'
                  : resultOverlay.segment.label}
            </div>
            <div className="my-2 font-display text-3xl font-black text-[#FDE047]">
              {resultOverlay.bonusMultiplier > 1 ? `×${resultOverlay.bonusMultiplier}` : '1:1'}
            </div>
            <p className="text-sm font-extrabold text-white">
              {resultOverlay.totalPayout > 0
                ? `অভিনন্দন! জয় ${formatBdt(resultOverlay.totalPayout)}`
                : 'এই রাউন্ডে জয় হয়নি'}
            </p>
            <button
              type="button"
              onClick={() => setResultOverlay(null)}
              className="mt-4 w-full rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#0284C7] py-2.5 text-sm font-black text-[#041824]"
            >
              চালিয়ে যান
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
