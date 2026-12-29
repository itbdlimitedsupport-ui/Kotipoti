import { useState } from 'react';
import { PlayingCard } from './cardUi';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { drawPlayerBanker, type CardDrawResult } from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export function CardTablePage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [pick, setPick] = useState<'player' | 'banker' | 'tie'>('player');
  const [result, setResult] = useState<CardDrawResult | null>(null);
  const [dealing, setDealing] = useState(false);

  async function handleDeal() {
    if (dealing) return;
    setDealing(true);
    const res = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'player-banker'),
      draw: () => drawPlayerBanker(),
      isWin: (r) => pick === r.winner,
      maxAttempts: 80,
    });
    const won = pick === res.winner;
    const mult = pick === 'tie' ? 8 : pick === 'banker' ? 1.95 : 2;
    const payout = won ? Math.round(stake * mult) : 0;

    const check = await placeVirtualPlay({
      gameId: 'player-banker',
      gameTitle: 'Player vs Banker',
      selection: pick.toUpperCase(),
      outcome: `P:${res.playerTotal} vs B:${res.bankerTotal} (${res.winner.toUpperCase()})`,
      stake,
      payout,
      status: won ? 'won' : 'lost',
    });

    setDealing(false);
    if (!check.ok) return;

    setResult(res);
    showToast(won ? `জয়! +${formatBdt(payout, false)}` : `বিজয়ী: ${res.winner.toUpperCase()}`);
  }

  return (
    <GamePageShell
      title="প্লেয়ার বনাম ব্যাংকার"
      subtitle="২-কার্ড যোগফল (mod 10) ভিত্তিক ক্লাসিক কার্ড টেবিল সিমুলেশন।"
      engineBadge="CSPRNG কার্ড টেবিল"
      accentGradient="from-[#0C4430] via-[#0B2620] to-[#121026]"
      artwork={KOTIPOTI_ASSETS.playerBanker}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Emerald Table Felt */}
      <section className="rounded-3xl border-2 border-[#F59E0B]/40 bg-gradient-to-b from-[#0F4D37] to-[#08291E] p-5 shadow-xl">
        <div className="grid grid-cols-2 gap-4 text-center">
          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wide text-sky-300">PLAYER</p>
            <div className="flex items-center justify-center gap-1.5">
              {(result?.playerCards ?? [0, 0]).map((c, idx) => (
                <PlayingCard key={idx} value={result ? c : null} accent="sky" />
              ))}
            </div>
            <p className="font-mono-num text-lg font-extrabold text-white">
              {result ? result.playerTotal : '-'}
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-[11px] font-bold tracking-wide text-rose-300">BANKER</p>
            <div className="flex items-center justify-center gap-1.5">
              {(result?.bankerCards ?? [0, 0]).map((c, idx) => (
                <PlayingCard key={idx} value={result ? c : null} accent="rose" />
              ))}
            </div>
            <p className="font-mono-num text-lg font-extrabold text-white">
              {result ? result.bankerTotal : '-'}
            </p>
          </div>
        </div>

        {result && (
          <p className="mt-4 rounded-full bg-black/35 py-1.5 text-center text-xs font-extrabold text-[#FDE68A]">
            বিজয়ী: {result.winner === 'player' ? 'PLAYER' : result.winner === 'banker' ? 'BANKER' : 'TIE (টাই)'}
          </p>
        )}
      </section>

      {/* Pick Controls */}
      <section className="kotipoti-glass space-y-4 rounded-3xl p-4">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'player', label: 'PLAYER', mult: '2.0x', activeCls: 'border-sky-400 bg-sky-500/25 text-sky-100' },
            { id: 'tie', label: 'TIE', mult: '8.0x', activeCls: 'border-amber-400 bg-amber-500/25 text-amber-100' },
            { id: 'banker', label: 'BANKER', mult: '1.95x', activeCls: 'border-rose-400 bg-rose-500/25 text-rose-100' },
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => setPick(o.id as typeof pick)}
              className={`min-h-[50px] rounded-2xl border p-2 text-center transition-all ${
                pick === o.id ? o.activeCls : 'border-white/10 bg-black/35 text-slate-300'
              }`}
            >
              <span className="block text-xs font-extrabold">{o.label}</span>
              <span className="font-mono-num text-[10px] opacity-90">{o.mult}</span>
            </button>
          ))}
        </div>

        <ChipSelector stake={stake} onChange={setStake} />

        <button
          type="button"
          disabled={dealing}
          onClick={() => void handleDeal()}
          className="kotipoti-gold-btn min-h-[48px] w-full rounded-full text-sm font-extrabold disabled:opacity-60"
        >
          কার্ড ডিল করুন ({formatBdt(stake, false)})
        </button>
      </section>

      <GameHistoryList gameId="player-banker" />
    </GamePageShell>
  );
}
