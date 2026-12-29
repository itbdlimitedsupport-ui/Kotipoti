import { useState } from 'react';
import { Flag, Trophy } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { secureRandomInt } from '../../../utils/gameEngines';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';
import { LotteryResultPopup, type LotteryReceiptData } from './LotteryResultPopup';

const BIKE_COLORS = [
  '#EF4444', '#F97316', '#EAB308', '#22C55E', '#14B8A6',
  '#3B82F6', '#6366F1', '#A855F7', '#EC4899', '#64748B',
];

export function MotoRacingPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [pickType, setPickType] = useState<'bike' | 'big' | 'small' | 'odd' | 'even'>('big');
  const [pickedBike, setPickedBike] = useState(7);
  const [racing, setRacing] = useState(false);
  const [positions, setPositions] = useState<number[]>(() => Array(10).fill(0));
  const [winner, setWinner] = useState<number | null>(null);
  const [history, setHistory] = useState<number[]>([7, 3, 9, 2, 10, 4, 1]);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  async function handleStartRace() {
    if (racing) return;
    setRacing(true);
    setWinner(null);
    const winRate = resolveEffectiveWinRate(appSettings, 'moto-racing');
    const winningBike = drawControlledOutcome({
      winRatePct: winRate,
      draw: () => secureRandomInt(10) + 1,
      isWin: (b) => {
        if (pickType === 'bike') return b === pickedBike;
        if (pickType === 'big') return b >= 6;
        if (pickType === 'small') return b <= 5;
        if (pickType === 'odd') return b % 2 === 1;
        return b % 2 === 0;
      },
      maxAttempts: 60,
    });

    // Animated sprint steps ending with winningBike crossing 100%
    const startPos = Array(10).fill(6);
    setPositions(startPos);

    let step = 0;
    const interval = window.setInterval(async () => {
      step += 1;
      const isFinal = step >= 8;
      setPositions(
        Array.from({ length: 10 }, (_, idx) => {
          const bikeNum = idx + 1;
          if (isFinal) {
            return bikeNum === winningBike ? 94 : 52 + secureRandomInt(35);
          }
          const boost = bikeNum === winningBike ? 12 : 7 + secureRandomInt(7);
          return Math.min(88, Math.round((step / 8) * (62 + boost + secureRandomInt(10))));
        }),
      );

      if (isFinal) {
        window.clearInterval(interval);
        let won = false;
        let mult = 1.96;
        let selectionText = '';

        if (pickType === 'bike') {
          won = winningBike === pickedBike;
          mult = 9;
          selectionText = `বাইক #${pickedBike}`;
        } else if (pickType === 'big') {
          won = winningBike >= 6;
          selectionText = 'Big (6–10)';
        } else if (pickType === 'small') {
          won = winningBike <= 5;
          selectionText = 'Small (1–5)';
        } else if (pickType === 'odd') {
          won = winningBike % 2 === 1;
          selectionText = 'Odd';
        } else {
          won = winningBike % 2 === 0;
          selectionText = 'Even';
        }

        const payout = won ? Math.round(stake * mult) : 0;
        const periodId = `MR${String(Math.floor(Date.now() / 30_000) % 99999).padStart(5, '0')}`;
        setWinner(winningBike);
        setHistory((prev) => [winningBike, ...prev].slice(0, 10));

        await placeVirtualPlay({
          gameId: 'moto-racing',
          gameTitle: 'মোটো রেসিং',
          selection: selectionText,
          outcome: `বিজয়ী বাইক #${winningBike}`,
          stake,
          payout,
          status: won ? 'won' : 'lost',
        });

        setReceipt({
          won,
          gameLabel: 'মোটো রেসিং লটারি',
          periodId,
          payout,
          stake,
          chips: [
            { label: `বিজয়ী বাইক #${winningBike}`, colorClass: 'bg-white text-slate-900' },
            { label: winningBike >= 6 ? 'Big (6-10)' : 'Small (1-5)', colorClass: 'bg-amber-400 text-slate-900' },
            { label: winningBike % 2 === 0 ? 'Even' : 'Odd', colorClass: 'bg-emerald-600 text-white' },
          ],
        });
        showToast(won ? `জয়! বাইক #${winningBike} +${formatBdt(payout, false)}` : `বিজয়ী বাইক #${winningBike}`);
        setRacing(false);
      }
    }, 240);
  }

  return (
    <GamePageShell
      title="মোটো রেসিং লটারি"
      subtitle="১–১০ বাইকের মধ্যে বিজয়ী বাছুন (9×) অথবা Big/Small/Odd/Even (1.96×) ধরুন।"
      engineBadge="CSPRNG রেস ইঞ্জিন"
      accentGradient="from-[#15803D] via-[#065F46] to-[#0B1914]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Race Track */}
      <section className="space-y-2 rounded-3xl border border-emerald-400/30 bg-[#0C1D16] p-3.5 shadow-xl">
        <div className="flex items-center justify-between text-[11px] font-bold text-emerald-200">
          <span className="inline-flex items-center gap-1">
            <Flag className="h-3.5 w-3.5 text-[#FDE047]" />
            রেস ট্র্যাক (১–১০ বাইক)
          </span>
          {winner !== null && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDE047] px-2.5 py-0.5 text-[10px] font-black text-slate-900">
              <Trophy className="h-3 w-3" /> #{winner} বিজয়ী!
            </span>
          )}
        </div>

        <div className="space-y-1.5 rounded-2xl bg-[#111827] p-2.5">
          {Array.from({ length: 10 }, (_, idx) => {
            const num = idx + 1;
            const pos = positions[idx];
            const isWin = winner === num;
            return (
              <div
                key={num}
                className={`relative flex h-6 items-center overflow-hidden rounded-full border px-1 ${
                  isWin ? 'border-[#FDE047] bg-amber-500/20' : 'border-white/10 bg-slate-900/70'
                }`}
              >
                <span className="font-mono-num z-10 w-5 text-[9px] font-black text-slate-400">{num}</span>
                <div className="relative h-full flex-1">
                  <div
                    className="absolute top-1/2 flex h-4.5 w-8 -translate-y-1/2 items-center justify-center rounded-full text-[9px] font-black text-white shadow transition-all duration-200"
                    style={{
                      left: `calc(${pos}% - 16px)`,
                      backgroundColor: BIKE_COLORS[idx],
                    }}
                  >
                    🏍{num}
                  </div>
                </div>
                <span className="h-full w-1 bg-[repeating-linear-gradient(to_bottom,#fff_0_3px,#000_3px_6px)]" />
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-center gap-1.5 overflow-x-auto pt-1">
          {history.map((b, i) => (
            <span
              key={`${b}-${i}`}
              className="font-mono-num flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white shadow"
              style={{ backgroundColor: BIKE_COLORS[b - 1] }}
            >
              {b}
            </span>
          ))}
        </div>
      </section>

      {/* Controls */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 10 }, (_, idx) => idx + 1).map((num) => (
            <button
              key={num}
              type="button"
              onClick={() => {
                setPickType('bike');
                setPickedBike(num);
              }}
              className={`font-mono-num flex h-11 flex-col items-center justify-center rounded-xl text-xs font-black text-white shadow transition-transform ${
                pickType === 'bike' && pickedBike === num ? 'scale-105 ring-2 ring-[#F59E0B] ring-offset-1' : 'opacity-85'
              }`}
              style={{ backgroundColor: BIKE_COLORS[num - 1] }}
            >
              <span>#{num}</span>
              <span className="text-[8px] font-bold opacity-90">9x</span>
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[
            { id: 'big', label: 'Big 6-10', cls: 'bg-[#F59E0B]' },
            { id: 'small', label: 'Small 1-5', cls: 'bg-[#2563EB]' },
            { id: 'odd', label: 'Odd', cls: 'bg-[#E11D48]' },
            { id: 'even', label: 'Even', cls: 'bg-[#16A34A]' },
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setPickType(o.id as typeof pickType)}
              className={`min-h-[42px] rounded-xl text-[11px] font-extrabold text-white ${o.cls} ${
                pickType === o.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-80'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={racing}
          onClick={() => void handleStartRace()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <Flag className="h-4 w-4" aria-hidden="true" />
          {racing ? 'রেস চলছে...' : `রেস শুরু করুন (${formatBdt(stake, false)})`}
        </button>
      </section>

      <GameHistoryList gameId="moto-racing" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
