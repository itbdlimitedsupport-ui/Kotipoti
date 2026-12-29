import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  calculateSevenUpDownPayout,
  drawSevenUpDown,
  type SevenUpDownChoice,
  type SevenUpDownResult,
} from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

function DieFace({ value, rolling }: { value: number; rolling: boolean }) {
  const pips: Record<number, number[]> = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const active = pips[value] ?? [4];

  return (
    <div
      className={`grid h-20 w-20 grid-cols-3 grid-rows-3 gap-1.5 rounded-2xl border-2 border-[#FDE68A]/70 bg-gradient-to-br from-white via-amber-50 to-amber-100 p-3 shadow-[0_10px_24px_rgba(0,0,0,0.45),inset_0_2px_0_rgba(255,255,255,0.9)] transition-transform ${
        rolling ? 'animate-bounce scale-95' : ''
      }`}
    >
      {Array.from({ length: 9 }, (_, i) => (
        <span key={i} className="flex items-center justify-center">
          {active.includes(i) && (
            <span
              className={`h-3 w-3 rounded-full shadow-inner ${
                value === 1 || value === 4 ? 'bg-[#DC2626]' : 'bg-[#0F172A]'
              }`}
            />
          )}
        </span>
      ))}
    </div>
  );
}

export function SevenUpDownPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [choice, setChoice] = useState<SevenUpDownChoice>('up');
  const [rolling, setRolling] = useState(false);
  const [die1, setDie1] = useState(3);
  const [die2, setDie2] = useState(4);
  const [lastResult, setLastResult] = useState<SevenUpDownResult | null>(null);
  const [recent, setRecent] = useState<SevenUpDownResult[]>([]);

  async function handleRoll(selected: SevenUpDownChoice) {
    if (rolling) return;
    setChoice(selected);
    setRolling(true);

    // Quick visual tumble
    const timer = window.setInterval(() => {
      setDie1(Math.floor(Math.random() * 6) + 1);
      setDie2(Math.floor(Math.random() * 6) + 1);
    }, 90);

    window.setTimeout(async () => {
      window.clearInterval(timer);
      const res = drawControlledOutcome({
        winRatePct: resolveEffectiveWinRate(appSettings, 'seven-up-down'),
        draw: () => drawSevenUpDown(),
        isWin: (r) => calculateSevenUpDownPayout(selected, stake, r) > 0,
        maxAttempts: 60,
      });
      const payout = calculateSevenUpDownPayout(selected, stake, res);
      setDie1(res.die1);
      setDie2(res.die2);
      setLastResult(res);
      setRecent((prev) => [res, ...prev].slice(0, 12));
      setRolling(false);

      const labelMap: Record<SevenUpDownChoice, string> = {
        down: '2-6 ডাউন',
        seven: 'লাকি 7',
        up: '8-12 আপ',
      };
      const outcomeText = `ডাইস: ${res.die1} + ${res.die2} = ${res.sum} (${labelMap[res.outcome]})`;
      const check = await placeVirtualPlay({
        gameId: 'seven-up-down',
        gameTitle: '7 Up Down',
        selection: labelMap[selected],
        outcome: outcomeText,
        stake,
        payout,
        status: payout > 0 ? 'won' : 'lost',
      });
      if (!check.ok) return;
      showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : outcomeText);
    }, 650);
  }

  return (
    <GamePageShell
      title="7 Up Down"
      subtitle="২টি ডাইসের যোগফল ৭-এর নিচে (2×), ঠিক ৭ (5×) নাকি উপরে (2×)?"
      engineBadge="CSPRNG ডাইস"
      accentGradient="from-[#047857] via-[#064E3B] to-[#091A16]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Royal Emerald Felt Stage */}
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#FDE68A]/35 bg-[radial-gradient(circle_at_50%_30%,#0B663A,#042A1B_80%)] p-5 text-center shadow-2xl">
        <div className="mb-3 flex items-center justify-center gap-1.5 overflow-x-auto">
          {recent.length === 0 ? (
            <span className="text-[11px] font-semibold text-emerald-100/75">
              সাম্প্রতিক ফলাফল এখানে দেখাবে
            </span>
          ) : (
            recent.map((r, i) => (
              <span
                key={`${i}-${r.sum}`}
                className={`font-mono-num flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-black text-white shadow ${
                  r.outcome === 'seven'
                    ? 'bg-amber-500 text-[#090B16]'
                    : r.outcome === 'up'
                      ? 'bg-sky-600'
                      : 'bg-rose-600'
                }`}
              >
                {r.sum}
              </span>
            ))
          )}
        </div>

        <div className="flex items-center justify-center gap-5 py-3">
          <DieFace value={die1} rolling={rolling} />
          <span className="text-3xl font-black text-[#FDE68A]">+</span>
          <DieFace value={die2} rolling={rolling} />
        </div>

        <div className="mt-2">
          <p className="font-mono-num text-3xl font-black text-[#FDE68A]">
            মোট: {die1 + die2}
          </p>
          <p className="mt-0.5 text-xs font-bold text-emerald-100">
            {rolling
              ? 'ডাইস ঘুরছে...'
              : lastResult
                ? lastResult.outcome === 'seven'
                  ? 'লাকি ৭ জ্যাকপট (5×)!'
                  : lastResult.outcome === 'up'
                    ? '7 UP (8–12) বিজয়ী!'
                    : '7 DOWN (2–6) বিজয়ী!'
                : 'নিচ থেকে আপনার অপশন ট্যাপ করে রোল করুন'}
          </p>
        </div>
      </section>

      {/* Chip Selector & Betting Board */}
      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={rolling} />

        <div className="grid grid-cols-3 gap-2.5">
          <button
            type="button"
            disabled={rolling}
            onClick={() => void handleRoll('down')}
            className={`flex min-h-[84px] flex-col items-center justify-center rounded-2xl border-2 px-2 transition-transform active:scale-95 disabled:opacity-60 ${
              choice === 'down'
                ? 'border-[#FDE68A] bg-gradient-to-b from-[#EF4444] to-[#991B1B]'
                : 'border-rose-400/50 bg-gradient-to-b from-[#DC2626] to-[#7F1D1D]'
            }`}
          >
            <span className="text-xs font-extrabold text-rose-100">2 – 6</span>
            <span className="text-base font-black text-white">7 DOWN</span>
            <span className="font-mono-num text-xs font-bold text-[#FDE68A]">2.00×</span>
          </button>

          <button
            type="button"
            disabled={rolling}
            onClick={() => void handleRoll('seven')}
            className={`flex min-h-[84px] flex-col items-center justify-center rounded-2xl border-2 px-2 transition-transform active:scale-95 disabled:opacity-60 ${
              choice === 'seven'
                ? 'border-white bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#B45309]'
                : 'border-[#FDE68A]/70 bg-gradient-to-b from-[#F59E0B] to-[#92400E]'
            }`}
          >
            <span className="text-xs font-extrabold text-[#1C1202]">LUCKY</span>
            <span className="text-2xl font-black leading-none text-[#1C1202]">7</span>
            <span className="font-mono-num text-xs font-black text-[#1C1202]">5.00×</span>
          </button>

          <button
            type="button"
            disabled={rolling}
            onClick={() => void handleRoll('up')}
            className={`flex min-h-[84px] flex-col items-center justify-center rounded-2xl border-2 px-2 transition-transform active:scale-95 disabled:opacity-60 ${
              choice === 'up'
                ? 'border-[#FDE68A] bg-gradient-to-b from-[#38BDF8] to-[#1D4ED8]'
                : 'border-sky-400/50 bg-gradient-to-b from-[#0284C7] to-[#1E3A8A]'
            }`}
          >
            <span className="text-xs font-extrabold text-sky-100">8 – 12</span>
            <span className="text-base font-black text-white">7 UP</span>
            <span className="font-mono-num text-xs font-bold text-[#FDE68A]">2.00×</span>
          </button>
        </div>
      </section>

      <GameHistoryList gameId="seven-up-down" />
    </GamePageShell>
  );
}
