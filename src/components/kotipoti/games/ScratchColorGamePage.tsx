import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  BLAST_COLORS,
  drawColorBlast,
  drawKenoNumbers,
  generateScratchGrid,
  spinEuropeanRoulette,
} from '../../../utils/arcadeEngines';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type LotteryVariant = 'lucky-scratch' | 'mega-roulette' | 'number-keno' | 'color-blast';

export function ScratchColorGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: LotteryVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [scratchCells, setScratchCells] = useState<string[] | null>(null);
  const [kenoPicks, setKenoPicks] = useState<number[]>([2, 7, 11, 15, 19]);
  const [kenoDrawn, setKenoDrawn] = useState<number[]>([]);
  const [resultText, setResultText] = useState('প্রস্তুত');

  const meta: Record<LotteryVariant, { title: string; subtitle: string; gradient: string }> = {
    'lucky-scratch': {
      title: 'লাকি স্ক্র্যাচ কার্ড',
      subtitle: '৯টি ঘর স্ক্র্যাচ করে ৩/৪/৫টি একই প্রতীক মিলিয়ে 10x পর্যন্ত জিতুন!',
      gradient: 'from-[#DB2777] via-[#2A1138] to-[#0B0D1C]',
    },
    'mega-roulette': {
      title: 'মেগা রুলেট',
      subtitle: 'লাল (2x), কালো (2x) নাকি সবুজ জিরো (14x)?',
      gradient: 'from-[#991B1B] via-[#064E3B] to-[#0B0D1C]',
    },
    'number-keno': {
      title: 'কেনো লাকি নম্বর',
      subtitle: '১–২০ থেকে ৫টি নম্বর বাছুন — ৬টি ড্রয়ে ২+ মিললেই পয়েন্ট!',
      gradient: 'from-[#0F766E] via-[#172554] to-[#0B0D1C]',
    },
    'color-blast': {
      title: 'কালার ব্লাস্ট',
      subtitle: '৬টি রঙের মধ্যে আপনার লাকি কালার নির্বাচন করুন (5.5x)!',
      gradient: 'from-[#BE185D] via-[#312E81] to-[#0B0D1C]',
    },
  };

  async function handleScratch() {
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => generateScratchGrid(),
      isWin: (r) => r.multiplier > 0,
      maxAttempts: 80,
    });
    const payout = res.multiplier > 0 ? Math.round(stake * res.multiplier) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: '৯-ঘর স্ক্র্যাচ',
      outcome: res.multiplier > 0 ? `${res.topCount}× ${res.topSymbol} (${res.multiplier}x)` : 'মেলেনি',
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setScratchCells(res.cells);
    setResultText(res.multiplier > 0 ? `${res.multiplier}x জয়! (${res.topSymbol})` : 'আবার চেষ্টা করুন');
    showToast(payout > 0 ? `+${formatBdt(payout, false)}` : 'কোনো ম্যাচ নেই');
  }

  async function handleRoulette(pick: 'red' | 'black' | 'green') {
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => spinEuropeanRoulette(),
      isWin: (r) => r.color === pick,
      maxAttempts: 80,
    });
    const mult = pick === 'green' ? 14 : 2;
    const payout = res.color === pick ? Math.round(stake * mult) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: pick.toUpperCase(),
      outcome: `${res.number} (${res.color})`,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setResultText(`${res.number} · ${res.color === 'red' ? 'লাল' : res.color === 'black' ? 'কালো' : 'সবুজ'}`);
    showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : `পড়েছে: ${res.number} (${res.color})`);
  }

  async function handleKeno() {
    if (kenoPicks.length !== 5) {
      showToast('ঠিক ৫টি নম্বর নির্বাচন করুন।');
      return;
    }
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => drawKenoNumbers(kenoPicks),
      isWin: (r) => r.multiplier > 0,
      maxAttempts: 80,
    });
    const payout = res.multiplier > 0 ? Math.round(stake * res.multiplier) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: kenoPicks.join(','),
      outcome: `${res.hits.length}টি মিলেছে (${res.multiplier}x)`,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setKenoDrawn(res.drawn);
    setResultText(`${res.hits.length}টি নম্বর মিলেছে!`);
    showToast(payout > 0 ? `+${formatBdt(payout, false)}` : `${res.hits.length}টি মিলেছে`);
  }

  async function handleColorBlast(colorId: string) {
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => drawColorBlast(),
      isWin: (r) => r.id === colorId,
      maxAttempts: 60,
    });
    const payout = res.id === colorId ? Math.round(stake * 5.5) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: colorId,
      outcome: res.label,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setResultText(`বিজয়ী রং: ${res.label}`);
    showToast(payout > 0 ? `দারুণ জয়! +${formatBdt(payout, false)}` : `উঠেছে: ${res.label}`);
  }

  function toggleKenoPick(n: number) {
    setKenoPicks((prev) => {
      if (prev.includes(n)) return prev.filter((x) => x !== n);
      if (prev.length >= 5) return prev;
      return [...prev, n].sort((a, b) => a - b);
    });
  }

  return (
    <GamePageShell
      title={meta[variant].title}
      subtitle={meta[variant].subtitle}
      engineBadge="CSPRNG ইনস্ট্যান্ট"
      accentGradient={meta[variant].gradient}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="kotipoti-glass space-y-4 rounded-3xl p-4 text-center">
        <p className="text-lg font-black text-[#FDE68A]">{resultText}</p>

        {variant === 'lucky-scratch' && (
          <div className="grid grid-cols-3 gap-2">
            {(scratchCells ?? Array(9).fill('🎁')).map((sym, i) => (
              <div
                key={i}
                className="flex h-16 items-center justify-center rounded-2xl border border-[#FDE68A]/35 bg-black/45 text-3xl"
              >
                {sym}
              </div>
            ))}
          </div>
        )}

        {variant === 'number-keno' && (
          <div className="grid grid-cols-5 gap-1.5">
            {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => {
              const picked = kenoPicks.includes(n);
              const drawn = kenoDrawn.includes(n);
              return (
                <button
                  key={n}
                  type="button"
                  onClick={() => toggleKenoPick(n)}
                  className={`font-mono-num h-10 rounded-xl border text-xs font-extrabold ${
                    picked && drawn
                      ? 'border-emerald-300 bg-emerald-500 text-white'
                      : picked
                        ? 'border-[#F59E0B] bg-[#F59E0B]/30 text-[#FDE68A]'
                        : drawn
                          ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                          : 'border-white/10 bg-black/35 text-slate-300'
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </div>
        )}

        {variant === 'color-blast' && (
          <div className="grid grid-cols-3 gap-2">
            {BLAST_COLORS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => void handleColorBlast(c.id)}
                className="min-h-[52px] rounded-2xl text-xs font-extrabold text-white shadow-md transition-transform active:scale-95"
                style={{ backgroundColor: c.hex }}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} />

        {variant === 'lucky-scratch' && (
          <button
            type="button"
            onClick={() => void handleScratch()}
            className="kotipoti-gold-btn min-h-[48px] w-full rounded-full text-sm font-extrabold"
          >
            স্ক্র্যাচ করুন ({formatBdt(stake, false)})
          </button>
        )}

        {variant === 'mega-roulette' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void handleRoulette('red')}
              className="min-h-[48px] rounded-2xl bg-rose-600 text-xs font-extrabold text-white"
            >
              লাল (2x)
            </button>
            <button
              type="button"
              onClick={() => void handleRoulette('green')}
              className="min-h-[48px] rounded-2xl bg-emerald-600 text-xs font-extrabold text-white"
            >
              ০ সবুজ (14x)
            </button>
            <button
              type="button"
              onClick={() => void handleRoulette('black')}
              className="min-h-[48px] rounded-2xl border border-white/25 bg-slate-900 text-xs font-extrabold text-white"
            >
              কালো (2x)
            </button>
          </div>
        )}

        {variant === 'number-keno' && (
          <button
            type="button"
            onClick={() => void handleKeno()}
            className="kotipoti-gold-btn min-h-[48px] w-full rounded-full text-sm font-extrabold"
          >
            ড্র করুন ({kenoPicks.length}/5 নির্বাচিত)
          </button>
        )}
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
