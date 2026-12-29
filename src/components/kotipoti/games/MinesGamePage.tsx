import { useState } from 'react';
import { Bomb, Diamond, Sparkles } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { calculateMinesMultiplier, generateMinePositions } from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { resolveEffectiveWinRate, shouldPlayerWin } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type MinesVariant = 'mines-classic' | 'gold-vault' | 'gem-hunter' | 'pirate-chest';

const VARIANT_META: Record<
  MinesVariant,
  { title: string; subtitle: string; gradient: string; safeIcon: string; mineIcon: string }
> = {
  'mines-classic': {
    title: 'ডায়মন্ড মাইনস',
    subtitle: '৫×৫ গ্রিডে বোমা এড়িয়ে হীরা খুঁজুন এবং যেকোনো সময় ক্যাশ আউট করুন!',
    gradient: 'from-[#0E7490] via-[#152242] to-[#0B0D1C]',
    safeIcon: '💎',
    mineIcon: '💣',
  },
  'gold-vault': {
    title: 'গোল্ড ভল্ট ব্রেকার',
    subtitle: 'ভল্টের সিন্দুক খুলে সোনা সংগ্রহ করুন — অ্যালার্ম এড়িয়ে চলুন!',
    gradient: 'from-[#B45309] via-[#2F1E10] to-[#0B0D1C]',
    safeIcon: '🪙',
    mineIcon: '🚨',
  },
  'gem-hunter': {
    title: 'জেম হান্টার',
    subtitle: 'অন্ধকার গুহায় দামি রত্ন খুঁজে বের করে মাল্টিপ্লায়ার বাড়ান।',
    gradient: 'from-[#6D28D9] via-[#1E1B4B] to-[#0B0D1C]',
    safeIcon: '🔮',
    mineIcon: '💥',
  },
  'pirate-chest': {
    title: 'পাইরেট ট্রেজার চেস্ট',
    subtitle: 'জলদস্যুর গুপ্তধন সিন্দুক খুলুন এবং ফাঁদ থেকে সাবধান থাকুন!',
    gradient: 'from-[#166534] via-[#132920] to-[#0B0D1C]',
    safeIcon: '👑',
    mineIcon: '☠️',
  },
};

export function MinesGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: MinesVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { profile, appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const meta = VARIANT_META[variant];
  const balance = profile?.demoBalance ?? 0;

  const [stake, setStake] = useState(50);
  const [mineCount, setMineCount] = useState(3);
  const [playing, setPlaying] = useState(false);
  const [busted, setBusted] = useState(false);
  const [mines, setMines] = useState<number[]>([]);
  const [revealed, setRevealed] = useState<number[]>([]);

  const currentMult = calculateMinesMultiplier(revealed.length, mineCount);
  const nextMult = calculateMinesMultiplier(revealed.length + 1, mineCount);

  function startRound() {
    if (balance < stake) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! জমা পেজ থেকে রিকোয়েস্ট পাঠান।');
      return;
    }
    setMines(generateMinePositions(mineCount));
    setRevealed([]);
    setBusted(false);
    setPlaying(true);
  }

  async function handleTileTap(index: number) {
    if (!playing || revealed.includes(index)) return;
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const shouldBeSafe = shouldPlayerWin(winRate);
    let currentMines = mines;

    if (!shouldBeSafe && !currentMines.includes(index)) {
      const movable = currentMines.find((m) => !revealed.includes(m));
      if (movable !== undefined) {
        currentMines = [...currentMines.filter((m) => m !== movable), index];
        setMines(currentMines);
      }
    } else if (shouldBeSafe && currentMines.includes(index)) {
      const safeSpot = Array.from({ length: 25 }, (_, i) => i).find(
        (i) => i !== index && !revealed.includes(i) && !currentMines.includes(i),
      );
      if (safeSpot !== undefined) {
        currentMines = [...currentMines.filter((m) => m !== index), safeSpot];
        setMines(currentMines);
      }
    }

    if (currentMines.includes(index)) {
      setBusted(true);
      setPlaying(false);
      setRevealed((prev) => [...prev, index]);
      await placeVirtualPlay({
        gameId: variant,
        gameTitle: meta.title,
        selection: `${mineCount} মাইন · ${revealed.length}টি খোলা`,
        outcome: 'মাইনে পড়েছে!',
        stake,
        payout: 0,
        status: 'lost',
      });
      showToast('দুঃখিত! মাইনে পড়েছে — আবার চেষ্টা করুন।');
      return;
    }
    setRevealed((prev) => [...prev, index]);
  }

  async function handleCashout() {
    if (!playing || revealed.length === 0) return;
    const payout = Math.round(stake * currentMult);
    setPlaying(false);
    await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta.title,
      selection: `${mineCount} মাইন · ${revealed.length} নিরাপদ`,
      outcome: `ক্যাশ আউট ${currentMult.toFixed(2)}x`,
      stake,
      payout,
      status: 'won',
    });
    showToast(`ক্যাশ আউট সফল! +${formatBdt(payout, false)}`);
  }

  return (
    <GamePageShell
      title={meta.title}
      subtitle={meta.subtitle}
      engineBadge="CSPRNG ৫×৫ গ্রিড"
      accentGradient={meta.gradient}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#22D3EE]">
            <Diamond className="h-3.5 w-3.5" aria-hidden="true" />
            বর্তমান: <span className="font-mono-num">{currentMult.toFixed(2)}x</span>
          </span>
          <span className="inline-flex items-center gap-1 font-bold text-[#FDE68A]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            পরবর্তী: <span className="font-mono-num">{nextMult.toFixed(2)}x</span>
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 25 }, (_, i) => {
            const isRevealed = revealed.includes(i);
            const isMine = mines.includes(i);
            const showMine = isMine && (busted || !playing) && mines.length > 0;
            const showSafe = isRevealed && !isMine;
            return (
              <button
                key={i}
                type="button"
                disabled={!playing || isRevealed}
                onClick={() => void handleTileTap(i)}
                aria-label={`ঘর ${i + 1}`}
                className={`flex aspect-square items-center justify-center rounded-xl border text-xl font-bold transition-all active:scale-95 ${
                  showMine
                    ? 'border-rose-500/70 bg-rose-500/25'
                    : showSafe
                      ? 'border-emerald-400/70 bg-emerald-500/20 shadow-[0_0_12px_rgba(16,185,129,0.25)]'
                      : 'border-white/15 bg-black/45 hover:border-[#F59E0B]/60'
                }`}
              >
                {showMine ? meta.mineIcon : showSafe ? meta.safeIcon : ''}
              </button>
            );
          })}
        </div>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-300">
            <Bomb className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
            মাইন সংখ্যা
          </span>
          <div className="flex gap-1.5">
            {[2, 3, 5, 8, 12].map((n) => (
              <button
                key={n}
                type="button"
                disabled={playing}
                onClick={() => setMineCount(n)}
                className={`font-mono-num rounded-lg border px-2.5 py-1 text-xs font-bold disabled:opacity-45 ${
                  mineCount === n
                    ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                    : 'border-white/10 bg-black/35 text-slate-300'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        </div>

        <ChipSelector stake={stake} onChange={setStake} disabled={playing} />

        {playing ? (
          <button
            type="button"
            disabled={revealed.length === 0}
            onClick={() => void handleCashout()}
            className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-gradient-to-r from-[#22C55E] to-[#15803D] text-sm font-extrabold text-white shadow-lg disabled:opacity-50"
          >
            ক্যাশ আউট করুন ({formatBdt(Math.round(stake * currentMult), false)})
          </button>
        ) : (
          <button
            type="button"
            onClick={startRound}
            className="kotipoti-gold-btn flex min-h-[48px] w-full items-center justify-center rounded-full text-sm font-extrabold"
          >
            রাউন্ড শুরু করুন ({formatBdt(stake, false)})
          </button>
        )}
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
