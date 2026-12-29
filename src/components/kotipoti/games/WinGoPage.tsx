import { useEffect, useState } from 'react';
import { Clock, RefreshCw } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  calculateWinGoPayout,
  drawWinGoResult,
  type WinGoResult,
} from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';
import { LotteryResultPopup, type LotteryReceiptData } from './LotteryResultPopup';

const PERIOD_MODES = [
  { id: '30s', label: 'WinGo 30s', seconds: 30 },
  { id: '1m', label: 'WinGo 1Min', seconds: 60 },
  { id: '3m', label: 'WinGo 3Min', seconds: 180 },
  { id: '5m', label: 'WinGo 5Min', seconds: 300 },
] as const;

function makePeriodId(modeId: string): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(Math.floor(now.getTime() / 30_000) % 9999).padStart(4, '0');
  return `${y}${m}${d}${modeId.toUpperCase()}${seq}`;
}

export function WinGoPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [modeIdx, setModeIdx] = useState(0);
  const [countdown, setCountdown] = useState(30);
  const [periodId, setPeriodId] = useState(() => makePeriodId('30s'));
  const [stake, setStake] = useState(50);
  const [pickType, setPickType] = useState<'color' | 'size' | 'digit'>('color');
  const [pickValue, setPickValue] = useState<string>('green');
  const [result, setResult] = useState<WinGoResult | null>(null);
  const [rolling, setRolling] = useState(false);
  const [recentResults, setRecentResults] = useState<WinGoResult[]>([]);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  const activeMode = PERIOD_MODES[modeIdx];

  useEffect(() => {
    setCountdown(activeMode.seconds);
    setPeriodId(makePeriodId(activeMode.id));
  }, [activeMode.id, activeMode.seconds]);

  useEffect(() => {
    const t = window.setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          setPeriodId(makePeriodId(activeMode.id));
          return activeMode.seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [activeMode.id, activeMode.seconds]);

  async function handleDraw() {
    if (rolling) return;
    setRolling(true);
    const draw = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'wingo'),
      draw: () => drawWinGoResult(),
      isWin: (d) => calculateWinGoPayout(pickType, pickValue, stake, d) > 0,
      maxAttempts: 60,
    });
    const payout = calculateWinGoPayout(pickType, pickValue, stake, draw);
    const status = payout > 0 ? 'won' : 'lost';
    const currentPeriod = periodId;

    const check = await placeVirtualPlay({
      gameId: 'wingo',
      gameTitle: `WinGo ${activeMode.id}`,
      selection: `${pickType === 'digit' ? 'নম্বর' : pickType === 'color' ? 'রং' : 'সাইজ'}: ${pickValue.toUpperCase()}`,
      outcome: `ড্র: ${draw.digit} (${draw.colors.join('/')}, ${draw.size === 'big' ? 'বড়' : 'ছোট'})`,
      stake,
      payout,
      status,
    });

    setRolling(false);
    if (!check.ok) return;

    setResult(draw);
    setRecentResults((prev) => [draw, ...prev].slice(0, 12));
    setPeriodId(makePeriodId(activeMode.id));
    setReceipt({
      won: payout > 0,
      gameLabel: `${activeMode.label} ফলাফল`,
      periodId: currentPeriod,
      payout,
      stake,
      chips: [
        {
          label: draw.colors.map((c) => c.toUpperCase()).join(' + '),
          colorClass: draw.colors.includes('purple')
            ? 'bg-violet-600 text-white'
            : draw.colors.includes('green')
              ? 'bg-emerald-600 text-white'
              : 'bg-rose-600 text-white',
        },
        { label: `নম্বর ${draw.digit}`, colorClass: 'bg-white text-slate-900' },
        {
          label: draw.size === 'big' ? 'Big' : 'Small',
          colorClass: 'bg-amber-400 text-slate-900',
        },
      ],
    });
    showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : `ফলাফল: ${draw.digit}`);
  }

  function ballGradient(digit: number) {
    if (digit === 0) return 'from-violet-500 via-rose-500 to-rose-700';
    if (digit === 5) return 'from-violet-500 via-emerald-500 to-emerald-700';
    if (digit % 2 === 0) return 'from-rose-400 to-rose-700';
    return 'from-emerald-400 to-emerald-700';
  }

  const mm = String(Math.floor(countdown / 60)).padStart(2, '0');
  const ss = String(countdown % 60).padStart(2, '0');

  return (
    <GamePageShell
      title="WinGo লটারি"
      subtitle="রং (Green / Violet / Red), ০–৯ নম্বর অথবা Big/Small বেছে নিয়ে সাথে সাথে ড্র করুন।"
      engineBadge="DKWIN স্টাইল · CSPRNG ড্র"
      accentGradient="from-[#15803D] via-[#0F5132] to-[#0B1914]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Mode Selector Tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-emerald-400/20 bg-white/95 p-1.5 shadow-md">
        {PERIOD_MODES.map((m, idx) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setModeIdx(idx)}
            className={`rounded-xl py-2 text-[10px] font-extrabold leading-tight transition-all ${
              idx === modeIdx
                ? 'bg-gradient-to-b from-[#16A34A] to-[#047857] text-white shadow'
                : 'text-slate-600 hover:bg-emerald-50'
            }`}
          >
            <Clock className="mx-auto mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
            {m.id}
          </button>
        ))}
      </div>

      {/* Period Banner */}
      <section className="overflow-hidden rounded-3xl border border-emerald-300/30 bg-gradient-to-r from-[#16A34A] via-[#0F766E] to-[#065F46] p-4 text-white shadow-xl">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-bold">
              {activeMode.label}
            </p>
            <div className="mt-2 flex items-center gap-1.5">
              {(recentResults.length > 0 ? recentResults.slice(0, 5) : [{ digit: 3 }, { digit: 0 }, { digit: 8 }, { digit: 5 }, { digit: 1 }]).map((r, i) => (
                <span
                  key={i}
                  className={`flex h-7 w-7 items-center justify-center rounded-full border border-white/60 bg-gradient-to-br text-xs font-black text-white shadow ${ballGradient(r.digit)}`}
                >
                  {r.digit}
                </span>
              ))}
            </div>
          </div>

          <div className="text-right">
            <p className="text-[10px] font-semibold text-emerald-100">বাকি সময়</p>
            <div className="font-mono-num mt-1 flex items-center justify-end gap-1 text-lg font-black">
              <span className="rounded-md bg-white px-1.5 py-0.5 text-emerald-800">{mm[0]}</span>
              <span className="rounded-md bg-white px-1.5 py-0.5 text-emerald-800">{mm[1]}</span>
              <span>:</span>
              <span className="rounded-md bg-white px-1.5 py-0.5 text-emerald-800">{ss[0]}</span>
              <span className="rounded-md bg-white px-1.5 py-0.5 text-emerald-800">{ss[1]}</span>
            </div>
            <p className="font-mono-num mt-1 text-[9px] text-emerald-100">{periodId}</p>
          </div>
        </div>
      </section>

      {/* Pick Card */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        {/* Green / Violet / Red */}
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'green', label: 'Green', mult: '1.96x', cls: 'bg-[#16A34A]' },
            { id: 'purple', label: 'Violet', mult: '4.5x', cls: 'bg-[#9333EA]' },
            { id: 'red', label: 'Red', mult: '1.96x', cls: 'bg-[#E11D48]' },
          ].map((c) => {
            const active = pickType === 'color' && pickValue === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setPickType('color');
                  setPickValue(c.id);
                }}
                className={`min-h-[46px] rounded-xl text-xs font-extrabold text-white shadow transition-all ${c.cls} ${
                  active ? 'scale-[1.03] ring-2 ring-[#F59E0B] ring-offset-2' : 'opacity-85'
                }`}
              >
                <span className="block">{c.label}</span>
                <span className="text-[9px] font-semibold opacity-90">{c.mult}</span>
              </button>
            );
          })}
        </div>

        {/* 3D Balls 0-9 Grid */}
        <div className="grid grid-cols-5 gap-2.5 rounded-2xl bg-slate-100 p-3">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => {
            const active = pickType === 'digit' && pickValue === String(n);
            return (
              <button
                key={n}
                type="button"
                onClick={() => {
                  setPickType('digit');
                  setPickValue(String(n));
                }}
                className={`font-mono-num mx-auto flex h-12 w-12 items-center justify-center rounded-full border-2 bg-gradient-to-br text-lg font-black text-white shadow-md transition-transform ${ballGradient(n)} ${
                  active ? 'scale-110 border-[#FACC15] ring-2 ring-[#F59E0B]' : 'border-white/70'
                }`}
              >
                {n}
              </button>
            );
          })}
        </div>

        {/* Big / Small */}
        <div className="grid grid-cols-2 overflow-hidden rounded-full shadow-inner">
          <button
            type="button"
            onClick={() => {
              setPickType('size');
              setPickValue('big');
            }}
            className={`min-h-[42px] text-xs font-extrabold transition-all ${
              pickType === 'size' && pickValue === 'big'
                ? 'bg-[#F59E0B] text-white'
                : 'bg-[#F59E0B]/70 text-white'
            }`}
          >
            Big (5–9) · 1.96x
          </button>
          <button
            type="button"
            onClick={() => {
              setPickType('size');
              setPickValue('small');
            }}
            className={`min-h-[42px] text-xs font-extrabold transition-all ${
              pickType === 'size' && pickValue === 'small'
                ? 'bg-[#2563EB] text-white'
                : 'bg-[#3B82F6]/70 text-white'
            }`}
          >
            Small (0–4) · 1.96x
          </button>
        </div>

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={rolling}
          onClick={() => void handleDraw()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${rolling ? 'animate-spin' : ''}`} aria-hidden="true" />
          WinGo ড্র করুন ({formatBdt(stake, false)})
        </button>

        {result && (
          <p className="text-center text-xs font-bold text-emerald-700">
            সর্বশেষ ফলাফল: {result.digit} ({result.colors.join(' + ')}, {result.size === 'big' ? 'Big' : 'Small'})
          </p>
        )}
      </section>

      <GameHistoryList gameId="wingo" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
