import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  calculateTowerMultiplier,
  rollLimboShot,
  rollTargetDice,
  shootPenalty,
} from '../../../utils/arcadeEngines';
import {
  drawControlledOutcome,
  resolveEffectiveWinRate,
  shouldPlayerWin,
} from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type SkillVariant = 'lucky-dice' | 'limbo-rocket' | 'royal-tower' | 'penalty-kick';

export function LimboDiceGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: SkillVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [diceTarget, setDiceTarget] = useState(50);
  const [diceMode, setDiceMode] = useState<'under' | 'over'>('under');
  const [limboTarget, setLimboTarget] = useState(2.5);
  const [towerLevel, setTowerLevel] = useState(0);
  const [towerActive, setTowerActive] = useState(false);
  const [resultText, setResultText] = useState('প্রস্তুত');
  const [lastWon, setLastWon] = useState<boolean | null>(null);

  const meta: Record<SkillVariant, { title: string; subtitle: string; gradient: string }> = {
    'lucky-dice': {
      title: 'লাকি ডাইস স্লাইডার',
      subtitle: 'টার্গেট নম্বর সেট করে Under বা Over রোল করুন!',
      gradient: 'from-[#0284C7] via-[#131F3D] to-[#0B0D1C]',
    },
    'limbo-rocket': {
      title: 'লিম্বো রকেট',
      subtitle: 'নিজের টার্গেট মাল্টিপ্লায়ার লিখে রকেট লঞ্চ করুন!',
      gradient: 'from-[#7E22CE] via-[#1F123A] to-[#0B0D1C]',
    },
    'royal-tower': {
      title: 'রয়্যাল টাওয়ার',
      subtitle: '৬ ফ্লোরের টাওয়ারে সঠিক দরজা বেছে উপরে উঠুন এবং ক্যাশ আউট করুন!',
      gradient: 'from-[#4338CA] via-[#17173D] to-[#0B0D1C]',
    },
    'penalty-kick': {
      title: 'পেনাল্টি শুটআউট',
      subtitle: 'বাম, মাঝখান বা ডান দিকে শট নিয়ে গোল করুন (1.48x)!',
      gradient: 'from-[#15803D] via-[#0F2A1F] to-[#0B0D1C]',
    },
  };

  async function handleDice() {
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => rollTargetDice(diceTarget, diceMode),
      isWin: (r) => r.won,
      maxAttempts: 80,
    });
    const payout = res.won ? Math.round(stake * res.multiplier) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: `${diceMode.toUpperCase()} ${diceTarget}`,
      outcome: `রোল: ${res.roll}`,
      stake,
      payout,
      status: res.won ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setLastWon(res.won);
    setResultText(`রোল হয়েছে: ${res.roll} (${res.won ? `${res.multiplier}x জয়!` : 'মেলেনি'})`);
    showToast(res.won ? `+${formatBdt(payout, false)}` : `রোল: ${res.roll}`);
  }

  async function handleLimbo() {
    const target = Math.max(1.1, Math.min(50, limboTarget));
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => rollLimboShot(target),
      isWin: (r) => r.won,
      maxAttempts: 80,
    });
    const payout = res.won ? Math.round(stake * target) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: `টার্গেট ${target.toFixed(2)}x`,
      outcome: `ফলাফল: ${res.rolledMult.toFixed(2)}x`,
      stake,
      payout,
      status: res.won ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setLastWon(res.won);
    setResultText(`${res.rolledMult.toFixed(2)}x`);
    showToast(res.won ? `রকেট হিট! +${formatBdt(payout, false)}` : `থামল ${res.rolledMult.toFixed(2)}x`);
  }

  async function handleTowerDoor() {
    if (!towerActive) {
      setTowerLevel(0);
      setTowerActive(true);
      setResultText('দরজা নির্বাচন করুন (লেভেল ১)');
      setLastWon(null);
      return;
    }
    const safe = shouldPlayerWin(resolveEffectiveWinRate(appSettings, variant));
    if (!safe) {
      setTowerActive(false);
      setLastWon(false);
      setResultText(`ফাঁদে পড়েছেন! লেভেল ${towerLevel + 1}`);
      await placeVirtualPlay({
        gameId: variant,
        gameTitle: meta[variant].title,
        selection: `লেভেল ${towerLevel + 1}`,
        outcome: 'ফাঁদে পড়েছে',
        stake,
        payout: 0,
        status: 'lost',
      });
      showToast('ফাঁদে পড়েছেন — আবার চেষ্টা করুন!');
      return;
    }
    const nextLvl = towerLevel + 1;
    setTowerLevel(nextLvl);
    setLastWon(true);
    setResultText(`নিরাপদ! লেভেল ${nextLvl} (${calculateTowerMultiplier(nextLvl)}x)`);
  }

  async function handleTowerCashout() {
    if (!towerActive || towerLevel === 0) return;
    const mult = calculateTowerMultiplier(towerLevel);
    const payout = Math.round(stake * mult);
    setTowerActive(false);
    await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: `লেভেল ${towerLevel} ক্যাশ আউট`,
      outcome: `${mult}x জয়`,
      stake,
      payout,
      status: 'won',
    });
    showToast(`ক্যাশ আউট! +${formatBdt(payout, false)}`);
  }

  async function handlePenalty(side: 'left' | 'center' | 'right') {
    const winRate = resolveEffectiveWinRate(appSettings, variant);
    const res = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => shootPenalty(side),
      isWin: (r) => r.goal,
      maxAttempts: 40,
    });
    const payout = res.goal ? Math.round(stake * 1.48) : 0;
    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: side === 'left' ? 'বাম' : side === 'center' ? 'মাঝখান' : 'ডান',
      outcome: res.goal ? 'গোল!' : 'সেভ করেছে!',
      stake,
      payout,
      status: res.goal ? 'won' : 'lost',
    });
    if (!check.ok) return;
    setLastWon(res.goal);
    setResultText(res.goal ? `⚽ গোল! কিপার গেছে: ${res.keeper}` : `🧤 সেভ করেছে কিপার!`);
    showToast(res.goal ? `গোল! +${formatBdt(payout, false)}` : 'গোলকিপার ধরে ফেলেছে!');
  }

  return (
    <GamePageShell
      title={meta[variant].title}
      subtitle={meta[variant].subtitle}
      engineBadge="CSPRNG স্কিল সিম"
      accentGradient={meta[variant].gradient}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="kotipoti-glass space-y-4 rounded-3xl p-5 text-center">
        <p
          className={`font-mono-num text-3xl font-black ${
            lastWon === true
              ? 'text-emerald-300'
              : lastWon === false
                ? 'text-rose-400'
                : 'text-[#FDE68A]'
          }`}
        >
          {resultText}
        </p>

        {variant === 'lucky-dice' && (
          <div className="space-y-2 text-left">
            <div className="flex justify-between text-xs text-slate-300">
              <span>টার্গেট: {diceTarget}</span>
              <span className="font-mono-num font-bold text-[#22D3EE]">
                {Number(Math.max(1.04, 96 / Math.max(5, diceMode === 'under' ? diceTarget : 100 - diceTarget))).toFixed(2)}x
              </span>
            </div>
            <input
              type="range"
              min={10}
              max={90}
              value={diceTarget}
              onChange={(e) => setDiceTarget(Number(e.target.value))}
              className="w-full accent-[#F59E0B]"
            />
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setDiceMode('under')}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  diceMode === 'under'
                    ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-[#22D3EE]'
                    : 'border-white/10 bg-black/35 text-slate-300'
                }`}
              >
                Under {diceTarget}
              </button>
              <button
                type="button"
                onClick={() => setDiceMode('over')}
                className={`rounded-xl border py-2 text-xs font-bold ${
                  diceMode === 'over'
                    ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                    : 'border-white/10 bg-black/35 text-slate-300'
                }`}
              >
                Over {diceTarget}
              </button>
            </div>
          </div>
        )}

        {variant === 'limbo-rocket' && (
          <label className="block text-left text-xs text-slate-300">
            টার্গেট মাল্টিপ্লায়ার (1.1x – 50x)
            <input
              type="number"
              step="0.1"
              min="1.1"
              max="50"
              value={limboTarget}
              onChange={(e) => setLimboTarget(Number(e.target.value) || 2)}
              className="font-mono-num mt-1 h-11 w-full rounded-xl border border-white/15 bg-black/45 px-3 text-base font-bold text-[#FDE68A]"
            />
          </label>
        )}

        {variant === 'royal-tower' && (
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3].map((door) => (
              <button
                key={door}
                type="button"
                disabled={!towerActive}
                onClick={() => void handleTowerDoor()}
                className="flex h-16 items-center justify-center rounded-2xl border border-[#F59E0B]/40 bg-black/45 text-2xl disabled:opacity-40"
              >
                🚪
              </button>
            ))}
          </div>
        )}

        {variant === 'penalty-kick' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void handlePenalty('left')}
              className="flex h-16 flex-col items-center justify-center rounded-2xl bg-emerald-600/80 text-xs font-extrabold text-white"
            >
              <span>⚽</span>
              <span>বাম</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePenalty('center')}
              className="flex h-16 flex-col items-center justify-center rounded-2xl bg-emerald-600/80 text-xs font-extrabold text-white"
            >
              <span>⚽</span>
              <span>মাঝখান</span>
            </button>
            <button
              type="button"
              onClick={() => void handlePenalty('right')}
              className="flex h-16 flex-col items-center justify-center rounded-2xl bg-emerald-600/80 text-xs font-extrabold text-white"
            >
              <span>⚽</span>
              <span>ডান</span>
            </button>
          </div>
        )}
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={towerActive} />

        {variant === 'lucky-dice' && (
          <button
            type="button"
            onClick={() => void handleDice()}
            className="kotipoti-gold-btn min-h-[48px] w-full rounded-full text-sm font-extrabold"
          >
            ডাইস রোল করুন ({formatBdt(stake, false)})
          </button>
        )}

        {variant === 'limbo-rocket' && (
          <button
            type="button"
            onClick={() => void handleLimbo()}
            className="kotipoti-gold-btn min-h-[48px] w-full rounded-full text-sm font-extrabold"
          >
            রকেট লঞ্চ করুন ({formatBdt(stake, false)})
          </button>
        )}

        {variant === 'royal-tower' && (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleTowerDoor()}
              className="kotipoti-gold-btn min-h-[46px] rounded-full text-xs font-extrabold"
            >
              {towerActive ? 'পরবর্তী দরজা' : 'টাওয়ার শুরু করুন'}
            </button>
            <button
              type="button"
              disabled={!towerActive || towerLevel === 0}
              onClick={() => void handleTowerCashout()}
              className="min-h-[46px] rounded-full bg-emerald-600 text-xs font-extrabold text-white disabled:opacity-45"
            >
              ক্যাশ আউট ({formatBdt(Math.round(stake * calculateTowerMultiplier(towerLevel)), false)})
            </button>
          </div>
        )}
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
