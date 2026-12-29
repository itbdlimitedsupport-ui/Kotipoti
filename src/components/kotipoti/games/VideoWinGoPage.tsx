import { useState } from 'react';
import { Play } from 'lucide-react';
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

const CHAMBER_BALLS = [
  { n: 0, bg: 'from-violet-500 to-rose-600' },
  { n: 1, bg: 'from-emerald-400 to-emerald-700' },
  { n: 2, bg: 'from-rose-400 to-rose-700' },
  { n: 3, bg: 'from-emerald-400 to-emerald-700' },
  { n: 5, bg: 'from-violet-500 to-emerald-600' },
  { n: 7, bg: 'from-emerald-400 to-emerald-700' },
  { n: 8, bg: 'from-rose-400 to-rose-700' },
  { n: 9, bg: 'from-emerald-400 to-emerald-700' },
];

export function VideoWinGoPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [pickType, setPickType] = useState<'color' | 'size' | 'digit'>('color');
  const [pickValue, setPickValue] = useState('green');
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<WinGoResult | null>(null);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  async function handleDraw() {
    if (spinning) return;
    setSpinning(true);
    const draw = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'video-wingo'),
      draw: () => drawWinGoResult(),
      isWin: (d) => calculateWinGoPayout(pickType, pickValue, stake, d) > 0,
      maxAttempts: 60,
    });

    window.setTimeout(async () => {
      const payout = calculateWinGoPayout(pickType, pickValue, stake, draw);
      const periodId = `VW${String(Math.floor(Date.now() / 30_000) % 99999).padStart(5, '0')}`;

      const check = await placeVirtualPlay({
        gameId: 'video-wingo',
        gameTitle: 'Video WinGo',
        selection: `${pickType.toUpperCase()}: ${pickValue.toUpperCase()}`,
        outcome: `বল #${draw.digit} (${draw.colors.join('/')})`,
        stake,
        payout,
        status: payout > 0 ? 'won' : 'lost',
      });
      setSpinning(false);
      if (!check.ok) return;

      setResult(draw);
      setReceipt({
        won: payout > 0,
        gameLabel: 'Video WinGo বল মেশিন',
        periodId,
        payout,
        stake,
        chips: [
          { label: `বল #${draw.digit}`, colorClass: 'bg-white text-slate-900' },
          { label: draw.colors.join(' + ').toUpperCase(), colorClass: 'bg-violet-600 text-white' },
          { label: draw.size === 'big' ? 'Big' : 'Small', colorClass: 'bg-amber-400 text-slate-900' },
        ],
      });
      showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : `বের হওয়া বল: ${draw.digit}`);
    }, 1200);
  }

  return (
    <GamePageShell
      title="ভিডিও WinGo (বল মেশিন)"
      subtitle="ঘূর্ণায়মান কাঁচের বল মেশিন থেকে বের হওয়া বিজয়ী বল ০–৯ অনুমান করুন।"
      engineBadge="লাইভ অ্যানিমেটেড বল মেশিন"
      accentGradient="from-[#15803D] via-[#047857] to-[#0B1914]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Glass Ball Chamber */}
      <section className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-emerald-300/35 bg-gradient-to-b from-[#047857] via-[#065F46] to-[#0B1914] p-5 shadow-xl">
        <div className="relative flex h-48 w-48 items-center justify-center rounded-full border-4 border-white/80 bg-gradient-to-b from-white/25 to-white/5 shadow-[inset_0_0_28px_rgba(255,255,255,0.25)]">
          {/* Rotating Propeller */}
          <div
            className={`absolute inset-4 rounded-full border border-white/25 ${spinning ? 'animate-spin' : ''}`}
            style={{ animationDuration: '0.55s' }}
          >
            <div className="absolute left-1/2 top-0 h-1/2 w-1.5 -translate-x-1/2 rounded-full bg-white/70" />
            <div className="absolute bottom-1/4 left-3 h-1.5 w-16 rotate-[35deg] rounded-full bg-white/60" />
            <div className="absolute bottom-1/4 right-3 h-1.5 w-16 -rotate-[35deg] rounded-full bg-white/60" />
          </div>

          {/* Floating balls */}
          {CHAMBER_BALLS.map((b, i) => {
            const angle = (i / CHAMBER_BALLS.length) * Math.PI * 2;
            const r = spinning ? 54 : 58;
            const x = Math.cos(angle) * r;
            const y = spinning ? Math.sin(angle) * r - 6 : 26 + (i % 3) * 14;
            return (
              <span
                key={b.n}
                style={{ transform: `translate(${x}px, ${y}px)` }}
                className={`absolute flex h-7 w-7 items-center justify-center rounded-full border border-white/80 bg-gradient-to-br text-xs font-black text-white shadow transition-all duration-500 ${b.bg}`}
              >
                {b.n}
              </span>
            );
          })}

          {/* Drawn center ball */}
          <div className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FDE047] bg-white text-2xl font-black text-emerald-700 shadow-2xl">
            {spinning ? '?' : result ? result.digit : '▶'}
          </div>
        </div>
        <div className="mt-2 h-4 w-36 rounded-b-xl bg-white/85 shadow" />
      </section>

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'green', label: 'Green 1.96x', cls: 'bg-[#16A34A]' },
            { id: 'purple', label: 'Violet 4.5x', cls: 'bg-[#9333EA]' },
            { id: 'red', label: 'Red 1.96x', cls: 'bg-[#E11D48]' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setPickType('color');
                setPickValue(c.id);
              }}
              className={`min-h-[44px] rounded-xl text-xs font-extrabold text-white shadow ${c.cls} ${
                pickType === 'color' && pickValue === c.id ? 'ring-2 ring-[#F59E0B] ring-offset-2' : 'opacity-85'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setPickType('digit');
                setPickValue(String(n));
              }}
              className={`font-mono-num flex h-11 items-center justify-center rounded-full border-2 text-sm font-black shadow ${
                pickType === 'digit' && pickValue === String(n)
                  ? 'border-[#F59E0B] bg-emerald-600 text-white'
                  : 'border-slate-200 bg-slate-100 text-slate-800'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'big', label: 'Big (5–9) · 1.96x', cls: 'bg-[#F59E0B]' },
            { id: 'small', label: 'Small (0–4) · 1.96x', cls: 'bg-[#2563EB]' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPickType('size');
                setPickValue(s.id);
              }}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold text-white ${s.cls} ${
                pickType === 'size' && pickValue === s.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-80'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={spinning}
          onClick={() => void handleDraw()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <Play className="h-4 w-4" aria-hidden="true" />
          {spinning ? 'বল ঘুরছে...' : `মেশিন চালান (${formatBdt(stake, false)})`}
        </button>
      </section>

      <GameHistoryList gameId="video-wingo" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
