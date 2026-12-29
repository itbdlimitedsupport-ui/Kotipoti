import { useMemo, useState } from 'react';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { secureRandomInt } from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

type BetKey = '1' | '2' | '5' | '10' | 'coin' | 'hunt' | 'pachinko' | 'crazy';

interface WheelSlice {
  key: BetKey;
  label: string;
  color: string;
  textColor: string;
  mult: number;
}

const SLICE_STYLE: Record<BetKey, { label: string; color: string; textColor: string; mult: number; short: string }> = {
  '1': { label: '1', short: '1', color: '#38BDF8', textColor: '#0F172A', mult: 1 },
  '2': { label: '2', short: '2', color: '#FACC15', textColor: '#1E1B4B', mult: 2 },
  '5': { label: '5', short: '5', color: '#F472B6', textColor: '#FFFFFF', mult: 5 },
  '10': { label: '10', short: '10', color: '#8B5CF6', textColor: '#FFFFFF', mult: 10 },
  coin: { label: 'COIN FLIP', short: 'CF', color: '#2563EB', textColor: '#FFFFFF', mult: 15 },
  hunt: { label: 'CASH HUNT', short: 'CH', color: '#16A34A', textColor: '#FFFFFF', mult: 25 },
  pachinko: { label: 'PACHINKO', short: 'PK', color: '#DB2777', textColor: '#FFFFFF', mult: 35 },
  crazy: { label: 'CRAZY TIME', short: 'CT', color: '#DC2626', textColor: '#FDE047', mult: 50 },
};

// Authentic 54-segment Crazy Time wheel distribution:
// 1 x21, 2 x13, 5 x7, 10 x4, Coin Flip x4, Cash Hunt x2, Pachinko x2, Crazy Time x1 = 54
const WHEEL_PATTERN: BetKey[] = [
  'crazy', '1', '2', '5', '1', '2', 'pachinko', '1', '5', '1', '2', '1', '10',
  '1', 'coin', '1', '2', '1', '5', '2', '1', 'hunt', '1', '2', '1', '5', '1',
  '10', '2', '1', 'coin', '2', '1', '5', '2', '1', '10', '1', 'pachinko', '1',
  '2', '1', '5', '2', '1', 'coin', '1', '2', '1', 'hunt', '2', '10', '5', 'coin',
];

const SLICE_COUNT = WHEEL_PATTERN.length; // 54
const SLICE_ANGLE = 360 / SLICE_COUNT;

const WHEEL_SLICES: WheelSlice[] = WHEEL_PATTERN.map((k) => ({
  key: k,
  label: SLICE_STYLE[k].short,
  color: SLICE_STYLE[k].color,
  textColor: SLICE_STYLE[k].textColor,
  mult: SLICE_STYLE[k].mult,
}));

const TOP_SLOT_MULTS = [2, 3, 5, 7, 10, 20, 50];

function buildSlicePath(index: number, rOuter: number, rInner: number, cx: number, cy: number): string {
  // Angle 0 at 12 o'clock (top) going clockwise
  const a0 = ((index * SLICE_ANGLE - 90) * Math.PI) / 180;
  const a1 = (((index + 1) * SLICE_ANGLE - 90) * Math.PI) / 180;
  const x1 = cx + rOuter * Math.cos(a0);
  const y1 = cy + rOuter * Math.sin(a0);
  const x2 = cx + rOuter * Math.cos(a1);
  const y2 = cy + rOuter * Math.sin(a1);
  const x3 = cx + rInner * Math.cos(a1);
  const y3 = cy + rInner * Math.sin(a1);
  const x4 = cx + rInner * Math.cos(a0);
  const y4 = cy + rInner * Math.sin(a0);
  return `M ${x4} ${y4} L ${x1} ${y1} A ${rOuter} ${rOuter} 0 0 1 ${x2} ${y2} L ${x3} ${y3} A ${rInner} ${rInner} 0 0 0 ${x4} ${y4} Z`;
}

export function CrazyWheelPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [pickedKey, setPickedKey] = useState<BetKey>('1');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winningIndex, setWinningIndex] = useState<number | null>(null);
  const [topSlot, setTopSlot] = useState<{ target: BetKey; mult: number } | null>(null);
  const [history, setHistory] = useState<BetKey[]>(['1', '2', '5', '1', 'coin', '2', '10', '1']);
  const [lastOutcomeText, setLastOutcomeText] = useState<string | null>(null);

  const slicePaths = useMemo(
    () => WHEEL_SLICES.map((_, idx) => buildSlicePath(idx, 146, 36, 160, 160)),
    [],
  );

  const pegs = useMemo(
    () =>
      Array.from({ length: SLICE_COUNT }, (_, idx) => {
        const a = ((idx * SLICE_ANGLE - 90) * Math.PI) / 180;
        return { x: 160 + 148 * Math.cos(a), y: 160 + 148 * Math.sin(a) };
      }),
    [],
  );

  async function handleSpin() {
    if (spinning) return;
    setSpinning(true);
    setLastOutcomeText(null);

    // CSPRNG Top Slot multiplier
    const betKeys: BetKey[] = ['1', '2', '5', '10', 'coin', 'hunt', 'pachinko', 'crazy'];
    const tsTarget = betKeys[secureRandomInt(betKeys.length)];
    const tsMult = TOP_SLOT_MULTS[secureRandomInt(TOP_SLOT_MULTS.length)];
    const hasTopSlotHit = secureRandomInt(3) === 0; // 33% Top Slot activation
    const activeTopSlot = hasTopSlotHit ? { target: tsTarget, mult: tsMult } : null;
    setTopSlot(activeTopSlot);

    // Pick exact winning wedge index mathematically, honoring admin win rate for crazy-wheel
    const targetIdx = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'crazy-wheel'),
      draw: () => secureRandomInt(SLICE_COUNT),
      isWin: (idx) => WHEEL_SLICES[idx].key === pickedKey,
      maxAttempts: 120,
      fallbackWin: () => {
        const matches = WHEEL_SLICES.map((s, i) => (s.key === pickedKey ? i : -1)).filter((i) => i >= 0);
        return matches.length > 0 ? matches[secureRandomInt(matches.length)] : secureRandomInt(SLICE_COUNT);
      },
      fallbackLose: () => {
        const misses = WHEEL_SLICES.map((s, i) => (s.key !== pickedKey ? i : -1)).filter((i) => i >= 0);
        return misses.length > 0 ? misses[secureRandomInt(misses.length)] : secureRandomInt(SLICE_COUNT);
      },
    });
    const winningSlice = WHEEL_SLICES[targetIdx];

    // Rotate wheel so center of targetIdx aligns directly under the 12 o'clock flapper pointer!
    const wedgeCenterDeg = targetIdx * SLICE_ANGLE + SLICE_ANGLE / 2;
    const desiredMod = (360 - (wedgeCenterDeg % 360)) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const delta = (desiredMod - currentMod + 360) % 360;
    const fullTurns = 6 * 360; // dramatic spin
    const nextRotation = rotation + fullTurns + delta;

    setRotation(nextRotation);
    setWinningIndex(null);

    window.setTimeout(async () => {
      const matched = winningSlice.key === pickedKey;
      const baseMult = SLICE_STYLE[winningSlice.key].mult;
      const boostedMult =
        activeTopSlot && activeTopSlot.target === winningSlice.key
          ? baseMult * activeTopSlot.mult
          : baseMult;
      const isBonusWedge = ['coin', 'hunt', 'pachinko', 'crazy'].includes(winningSlice.key);
      // Payout returns stake * (boostedMult + 1) for numbers, or bonus multiplier for bonus rounds
      const payout = matched
        ? isBonusWedge
          ? Math.round(stake * boostedMult)
          : Math.round(stake * (boostedMult + 1))
        : 0;

      setWinningIndex(targetIdx);
      setHistory((prev) => [winningSlice.key, ...prev].slice(0, 12));
      const outcomeLabel = `${SLICE_STYLE[winningSlice.key].label}${
        activeTopSlot && activeTopSlot.target === winningSlice.key ? ` (${activeTopSlot.mult}× টপ স্লট!)` : ''
      }`;
      setLastOutcomeText(
        matched
          ? `অভিনন্দন! চাকা থেমেছে ${outcomeLabel} এ — +${formatBdt(payout, false)}`
          : `চাকা থেমেছে ${outcomeLabel} এ — আবার চেষ্টা করুন`,
      );

      await placeVirtualPlay({
        gameId: 'crazy-wheel',
        gameTitle: 'Crazy Time',
        selection: SLICE_STYLE[pickedKey].label,
        outcome: outcomeLabel,
        stake,
        payout,
        status: matched ? 'won' : 'lost',
      });

      showToast(
        matched
          ? `জয়! ${outcomeLabel} · +${formatBdt(payout, false)}`
          : `ফলাফল: ${outcomeLabel}`,
      );
      setSpinning(false);
    }, 4600);
  }

  return (
    <GamePageShell
      title="Crazy Time (অরিজিনাল চাকা)"
      subtitle="৫৪ ঘরের অরিজিনাল ক্রেজি টাইম হুইল — উপরের লাল তীর যে ঘরের ওপর থামবে সেটিই বিজয়ী!"
      engineBadge="CSPRNG ৫৪-সেগমেন্ট স্টুডিও হুইল"
      accentGradient="from-[#6B1245] via-[#341046] to-[#121026]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Top Slot Multiplier Bar */}
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-[#F59E0B]/40 bg-gradient-to-r from-[#2D0E3B] via-[#581C48] to-[#2D0E3B] px-3.5 py-2.5 shadow-lg">
        <div className="flex items-center gap-2">
          <img
            src={KOTIPOTI_ASSETS.crazyTimeLogo}
            alt="Crazy Time"
            className="h-9 w-16 rounded-lg object-cover border border-[#FDE68A]/35"
          />
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#FDE68A]">
              TOP SLOT MULTIPLIER
            </p>
            <p className="text-xs font-extrabold text-white">
              {topSlot
                ? `${SLICE_STYLE[topSlot.target].label} × ${topSlot.mult}x বুস্ট!`
                : 'প্রতি স্পিনে র‍্যান্ডম মাল্টিপ্লায়ার'}
            </p>
          </div>
        </div>
        <Sparkles className="h-5 w-5 text-[#FDE047]" aria-hidden="true" />
      </div>

      {/* Studio 54-Segment SVG Wheel */}
      <section className="relative overflow-hidden rounded-3xl border border-[#F59E0B]/35 bg-gradient-to-b from-[#3E0D36] via-[#21092B] to-[#0D0A1B] p-4 shadow-2xl">
        {/* Background radial spotlight */}
        <div
          className="pointer-events-none absolute inset-0 opacity-35"
          style={{
            background: 'radial-gradient(circle at 50% 42%, #F59E0B 0%, transparent 58%)',
          }}
        />

        {/* Wheel wrapper */}
        <div className="relative mx-auto aspect-square w-full max-w-[320px]">
          {/* Stationary Top Red Flapper Pointer */}
          <div className="pointer-events-none absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1 drop-shadow-[0_4px_8px_rgba(0,0,0,0.85)]">
            <svg width="34" height="40" viewBox="0 0 34 40" aria-hidden="true">
              <defs>
                <linearGradient id="ctFlapperGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FDE047" />
                  <stop offset="28%" stopColor="#EF4444" />
                  <stop offset="100%" stopColor="#991B1B" />
                </linearGradient>
              </defs>
              <path
                d="M17 38 L4 8 Q4 2 17 2 Q30 2 30 8 Z"
                fill="url(#ctFlapperGrad)"
                stroke="#FDE68A"
                strokeWidth="2.2"
              />
              <circle cx="17" cy="9" r="3.5" fill="#FFFBEB" />
            </svg>
          </div>

          {/* Rotating Wheel SVG */}
          <svg
            viewBox="0 0 320 320"
            className="h-full w-full drop-shadow-[0_12px_28px_rgba(0,0,0,0.8)]"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? 'transform 4.5s cubic-bezier(0.14, 0.85, 0.16, 1)'
                : 'none',
            }}
          >
            {/* Outer Metallic Rim */}
            <circle cx="160" cy="160" r="157" fill="#1E1B4B" stroke="#FDE047" strokeWidth="5" />
            <circle cx="160" cy="160" r="151" fill="#0F172A" stroke="#B45309" strokeWidth="2.5" />

            {/* 54 Colored Wedges */}
            {WHEEL_SLICES.map((s, idx) => {
              const midDeg = idx * SLICE_ANGLE + SLICE_ANGLE / 2 - 90;
              const isWin = winningIndex === idx && !spinning;
              return (
                <g key={idx}>
                  <path
                    d={slicePaths[idx]}
                    fill={s.color}
                    stroke={isWin ? '#FEF08A' : '#0F172A'}
                    strokeWidth={isWin ? 2.6 : 0.7}
                  />
                  <text
                    x={160 + 118 * Math.cos((midDeg * Math.PI) / 180)}
                    y={160 + 118 * Math.sin((midDeg * Math.PI) / 180)}
                    fill={s.textColor}
                    fontSize={s.label.length > 1 ? '6.8' : '9'}
                    fontWeight="900"
                    textAnchor="middle"
                    dominantBaseline="central"
                    transform={`rotate(${midDeg + 90}, ${
                      160 + 118 * Math.cos((midDeg * Math.PI) / 180)
                    }, ${160 + 118 * Math.sin((midDeg * Math.PI) / 180)})`}
                  >
                    {s.label}
                  </text>
                </g>
              );
            })}

            {/* Rim Pegs */}
            {pegs.map((p, idx) => (
              <circle
                key={idx}
                cx={p.x}
                cy={p.y}
                r="2.2"
                fill="#FEF08A"
                stroke="#78350F"
                strokeWidth="0.6"
              />
            ))}

            {/* Center Hub */}
            <circle cx="160" cy="160" r="38" fill="#18122B" stroke="#FDE047" strokeWidth="3.5" />
            <circle cx="160" cy="160" r="30" fill="#B91C1C" stroke="#FEF08A" strokeWidth="1.5" />
          </svg>

          {/* Stationary Center Badge */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="flex h-[58px] w-[58px] flex-col items-center justify-center rounded-full border-2 border-[#FDE68A] bg-gradient-to-br from-[#FDE047] via-[#EF4444] to-[#7F1D1D] text-center shadow-xl">
              <span className="text-[7px] font-black leading-none tracking-tighter text-white drop-shadow">
                CRAZY
              </span>
              <span className="text-[9px] font-black leading-tight text-[#FEF08A] drop-shadow">
                TIME
              </span>
            </div>
          </div>
        </div>

        {/* Result Strip */}
        <div className="relative z-10 mt-3 text-center">
          {lastOutcomeText ? (
            <p className="inline-block rounded-full border border-[#FDE68A]/50 bg-black/60 px-4 py-1.5 text-xs font-extrabold text-[#FDE68A]">
              {lastOutcomeText}
            </p>
          ) : (
            <p className="text-[11px] font-semibold text-slate-200">
              {spinning ? 'চাকা ঘুরছে... কোথায় থামবে?' : 'ঘর বেছে নিয়ে চাকা ঘোরান'}
            </p>
          )}
        </div>

        {/* Spin History Dots */}
        <div className="relative z-10 mt-3 flex items-center justify-center gap-1.5 overflow-x-auto pb-0.5">
          {history.map((k, idx) => (
            <span
              key={`${k}-${idx}`}
              style={{ backgroundColor: SLICE_STYLE[k].color, color: SLICE_STYLE[k].textColor }}
              className={`flex h-6 min-w-[24px] shrink-0 items-center justify-center rounded-full border border-white/40 px-1 text-[9px] font-black shadow ${
                idx === 0 ? 'ring-2 ring-[#FDE047]' : 'opacity-85'
              }`}
            >
              {SLICE_STYLE[k].short}
            </span>
          ))}
        </div>
      </section>

      {/* Authentic Crazy Time Betting Tiles */}
      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <p className="text-[11px] font-bold text-[#FDE68A]">নম্বর বাছুন (1, 2, 5, 10)</p>
        <div className="grid grid-cols-4 gap-2">
          {(['1', '2', '5', '10'] as BetKey[]).map((k) => {
            const active = pickedKey === k;
            const st = SLICE_STYLE[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => setPickedKey(k)}
                className={`relative flex min-h-[58px] flex-col items-center justify-center rounded-2xl border-2 text-center shadow-md transition-all ${
                  active
                    ? 'scale-[1.03] border-[#FDE047] ring-2 ring-[#FDE047]/60'
                    : 'border-white/15 opacity-90'
                }`}
                style={{ backgroundColor: st.color, color: st.textColor }}
              >
                <span className="font-mono-num text-xl font-black leading-none">{st.label}</span>
                <span className="mt-1 text-[9px] font-bold opacity-90">{st.mult}:1</span>
              </button>
            );
          })}
        </div>

        <p className="pt-1 text-[11px] font-bold text-[#FDE68A]">বোনাস গেমস (উচ্চ গুণ)</p>
        <div className="grid grid-cols-2 gap-2">
          {(['coin', 'hunt', 'pachinko', 'crazy'] as BetKey[]).map((k) => {
            const active = pickedKey === k;
            const st = SLICE_STYLE[k];
            return (
              <button
                key={k}
                type="button"
                onClick={() => setPickedKey(k)}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-2xl border-2 px-2 text-center shadow-md transition-all ${
                  active
                    ? 'scale-[1.02] border-[#FDE047] ring-2 ring-[#FDE047]/60'
                    : 'border-white/20 opacity-90'
                }`}
                style={{ backgroundColor: st.color, color: st.textColor }}
              >
                <span className="text-xs font-black tracking-wide">{st.label}</span>
                <span className="font-mono-num text-[10px] font-bold text-[#FEF08A]">
                  {st.mult}× পর্যন্ত
                </span>
              </button>
            );
          })}
        </div>

        <ChipSelector stake={stake} onChange={setStake} />

        <button
          type="button"
          disabled={spinning}
          onClick={() => void handleSpin()}
          className="kotipoti-gold-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} aria-hidden="true" />
          {spinning
            ? 'চাকা ঘুরছে...'
            : `স্পিন করুন (${SLICE_STYLE[pickedKey].label}) · ${formatBdt(stake, false)}`}
        </button>
      </section>

      <GameHistoryList gameId="crazy-wheel" />
    </GamePageShell>
  );
}
