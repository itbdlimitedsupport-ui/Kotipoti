import { useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  PLINKO_MULTIPLIERS,
  dropPlinkoBall,
  type PlinkoDropResult,
  type PlinkoRisk,
} from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type PlinkoVariant = 'plinko-gold' | 'neon-drop' | 'ruby-cascade';

const VARIANT_META: Record<
  PlinkoVariant,
  { title: string; subtitle: string; gradient: string; ballColor: string }
> = {
  'plinko-gold': {
    title: 'গোল্ডেন প্লিঙ্কো',
    subtitle: '৮ সারির পেগবোর্ডে বল ফেলে দিন — সর্বোচ্চ ২৯x পর্যন্ত ভার্চুয়াল মাল্টিপ্লায়ার!',
    gradient: 'from-[#A16207] via-[#2C1A11] to-[#0B0D1C]',
    ballColor: '#FDE68A',
  },
  'neon-drop': {
    title: 'নিয়ন বল ড্রপ',
    subtitle: 'সাইবার নিয়ন পেগবোর্ডে বলের ড্রপ দেখে জিতে নিন পয়েন্টস।',
    gradient: 'from-[#0369A1] via-[#2E1065] to-[#0B0D1C]',
    ballColor: '#22D3EE',
  },
  'ruby-cascade': {
    title: 'রুবি ক্যাসকেড',
    subtitle: 'লাল রুবি বোর্ডে দ্রুত রিস্ক বেছে বল ড্রপ করুন।',
    gradient: 'from-[#9F1239] via-[#2A0E1B] to-[#0B0D1C]',
    ballColor: '#FB7185',
  },
};

export function PlinkoGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: PlinkoVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const meta = VARIANT_META[variant];
  const [stake, setStake] = useState(50);
  const [risk, setRisk] = useState<PlinkoRisk>('medium');
  const [dropping, setDropping] = useState(false);
  const [ballPos, setBallPos] = useState<{ x: number; y: number } | null>(null);
  const [lastResult, setLastResult] = useState<PlinkoDropResult | null>(null);

  const buckets = PLINKO_MULTIPLIERS[risk];

  async function handleDrop() {
    if (dropping) return;
    setDropping(true);
    const res = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, variant),
      draw: () => dropPlinkoBall(risk, stake),
      isWin: (r) => r.payout >= stake,
      maxAttempts: 60,
    });
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta.title,
      selection: `${risk.toUpperCase()} রিস্ক`,
      outcome: `বাকেট ${res.multiplier}x`,
      stake,
      payout: res.payout,
      status: res.payout >= stake ? 'won' : 'lost',
    });
    if (!check.ok) {
      setDropping(false);
      return;
    }

    let x = 150;
    setBallPos({ x, y: 12 });
    for (let r = 0; r < res.path.length; r++) {
      await new Promise((resolve) => window.setTimeout(resolve, 90));
      x += res.path[r] === 'R' ? 14 : -14;
      setBallPos({ x, y: 24 + (r + 1) * 20 });
    }
    setLastResult(res);
    setDropping(false);
    showToast(`${res.multiplier}x! রিটার্ন: ${formatBdt(res.payout, false)}`);
  }

  return (
    <GamePageShell
      title={meta.title}
      subtitle={meta.subtitle}
      engineBadge="CSPRNG প্লিঙ্কো ৮ সারি"
      accentGradient={meta.gradient}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="kotipoti-glass overflow-hidden rounded-3xl p-3">
        <svg viewBox="0 0 300 205" className="mx-auto w-full max-w-[340px]">
          {/* Peg Pyramid */}
          {Array.from({ length: 8 }, (_, row) => {
            const count = row + 3;
            const y = 26 + row * 20;
            const startX = 150 - ((count - 1) * 28) / 2;
            return Array.from({ length: count }, (__, col) => (
              <circle
                key={`${row}-${col}`}
                cx={startX + col * 28}
                cy={y}
                r="3.2"
                fill="rgba(255,255,255,0.65)"
              />
            ));
          })}

          {ballPos && (
            <circle
              cx={ballPos.x}
              cy={ballPos.y}
              r="6.5"
              fill={meta.ballColor}
              stroke="#090B16"
              strokeWidth="1.5"
            />
          )}
        </svg>

        {/* Multiplier Buckets */}
        <div className="mt-1 grid grid-cols-9 gap-1">
          {buckets.map((m, idx) => {
            const isHit = lastResult?.bucketIndex === idx && !dropping;
            return (
              <div
                key={idx}
                className={`font-mono-num rounded-lg py-1.5 text-center text-[10px] font-black transition-transform ${
                  isHit ? 'scale-110 ring-2 ring-white' : ''
                } ${
                  m >= 10
                    ? 'bg-rose-500 text-white'
                    : m >= 2
                      ? 'bg-amber-500 text-[#090B16]'
                      : m >= 1
                        ? 'bg-emerald-500/80 text-white'
                        : 'bg-slate-700 text-slate-200'
                }`}
              >
                {m}x
              </div>
            );
          })}
        </div>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-2">
          {(['low', 'medium', 'high'] as PlinkoRisk[]).map((r) => (
            <button
              key={r}
              type="button"
              disabled={dropping}
              onClick={() => setRisk(r)}
              className={`rounded-xl border py-2 text-xs font-bold ${
                risk === r
                  ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                  : 'border-white/10 bg-black/35 text-slate-300'
              }`}
            >
              {r === 'low' ? 'লো রিস্ক' : r === 'medium' ? 'মিডিয়াম' : 'হাই রিস্ক'}
            </button>
          ))}
        </div>

        <ChipSelector stake={stake} onChange={setStake} disabled={dropping} />

        <button
          type="button"
          disabled={dropping}
          onClick={() => void handleDrop()}
          className="kotipoti-gold-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          বল ড্রপ করুন ({formatBdt(stake, false)})
        </button>
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
