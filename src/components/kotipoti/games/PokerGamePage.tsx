import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  buildShuffledDeck,
  evaluatePokerHand,
  formatCardRank,
  type CardSuit,
  type PlayingCard,
} from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

function suitSym(suit: CardSuit): string {
  return suit === 'hearts' ? '♥' : suit === 'diamonds' ? '♦' : suit === 'clubs' ? '♣' : '♠';
}

const PAYTABLE = [
  { label: 'রয়্যাল ফ্লাশ', mult: '250×' },
  { label: 'স্ট্রেট ফ্লাশ', mult: '50×' },
  { label: 'ফোর অফ এ কাইন্ড', mult: '25×' },
  { label: 'ফুল হাউস', mult: '9×' },
  { label: 'ফ্লাশ', mult: '6×' },
  { label: 'স্ট্রেট', mult: '4×' },
  { label: 'থ্রি অফ এ কাইন্ড', mult: '3×' },
  { label: 'টু পেয়ার', mult: '2×' },
  { label: 'জ্যাকস বা বড়', mult: '1×' },
];

export function PokerGamePage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [phase, setPhase] = useState<'bet' | 'hold'>('bet');
  const [deck, setDeck] = useState<PlayingCard[]>([]);
  const [hand, setHand] = useState<PlayingCard[]>([]);
  const [held, setHeld] = useState<boolean[]>([false, false, false, false, false]);
  const [banner, setBanner] = useState('৫টি কার্ড ডিল করতে ডিল বাটনে ট্যাপ করুন');

  function handleDeal() {
    const fresh = buildShuffledDeck();
    setHand(fresh.slice(0, 5));
    setDeck(fresh.slice(5));
    setHeld([false, false, false, false, false]);
    setPhase('hold');
    setBanner('রাখতে চাইলে কার্ডে ট্যাপ করুন (HOLD), তারপর DRAW চাপুন');
  }

  function toggleHold(idx: number) {
    if (phase !== 'hold') return;
    setHeld((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  }

  async function handleDraw() {
    if (phase !== 'hold') return;
    const finalHand = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'texas-poker'),
      draw: () => {
        const pool = buildShuffledDeck().filter(
          (c) => !hand.some((h, i) => held[i] && h.rank === c.rank && h.suit === c.suit),
        );
        let pointer = 0;
        return hand.map((card, i) => {
          if (held[i]) return card;
          const next = pool[pointer] ?? card;
          pointer += 1;
          return next;
        });
      },
      isWin: (candidate) => evaluatePokerHand(candidate).multiplier > 0,
      maxAttempts: 40,
    });
    const evalRes = evaluatePokerHand(finalHand);
    const payout = Math.round(stake * evalRes.multiplier);
    setHand(finalHand);
    setPhase('bet');
    setBanner(
      payout > 0
        ? `${evalRes.labelBn} · +${formatBdt(payout, false)}`
        : `${evalRes.labelBn} — আবার চেষ্টা করুন`,
    );

    const check = await placeVirtualPlay({
      gameId: 'texas-poker',
      gameTitle: 'রয়্যাল ভিডিও পোকার',
      selection: `${evalRes.labelEn}`,
      outcome: finalHand.map((c) => `${formatCardRank(c.rank)}${suitSym(c.suit)}`).join(' '),
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    if (!check.ok) return;
    showToast(payout > 0 ? `${evalRes.labelBn} +${formatBdt(payout, false)}` : evalRes.labelBn);
  }

  return (
    <GamePageShell
      title="রয়্যাল ভিডিও পোকার"
      subtitle="৫-কার্ড ড্র — পছন্দমতো কার্ড HOLD করে রয়্যাল ফ্লাশ (250×) ধরুন"
      engineBadge="৫২-কার্ড CSPRNG"
      accentGradient="from-[#065F46] via-[#064E3B] to-[#051B16]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Compact Paytable */}
      <section className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#FDE68A]/30 bg-[#042419] p-2.5 text-[10px]">
        {PAYTABLE.map((p) => (
          <div key={p.label} className="flex items-center justify-between rounded-lg bg-black/30 px-2 py-1">
            <span className="truncate text-emerald-100">{p.label}</span>
            <span className="font-mono-num ml-1 font-bold text-[#FDE68A]">{p.mult}</span>
          </div>
        ))}
      </section>

      {/* 5-Card Felt Table */}
      <section className="space-y-3 rounded-3xl border-2 border-[#FDE68A]/35 bg-[radial-gradient(circle_at_50%_40%,#0B663A,#04281B_85%)] p-4 shadow-2xl">
        <div className="grid grid-cols-5 gap-2">
          {Array.from({ length: 5 }, (_, i) => {
            const card = hand[i];
            const isHeld = held[i];
            const isRed = card && (card.suit === 'hearts' || card.suit === 'diamonds');
            return (
              <button
                key={i}
                type="button"
                onClick={() => toggleHold(i)}
                className="flex flex-col items-center gap-1"
              >
                <span
                  className={`h-4 text-[9px] font-black tracking-wide ${
                    isHeld ? 'text-[#FDE68A]' : 'text-transparent'
                  }`}
                >
                  HOLD
                </span>
                <div
                  className={`flex h-24 w-full flex-col justify-between rounded-xl border-2 p-1.5 shadow-lg transition-transform ${
                    card
                      ? isHeld
                        ? '-translate-y-1 border-[#FDE68A] bg-white'
                        : 'border-slate-200 bg-white'
                      : 'border-[#FDE68A]/50 bg-[#1E3A8A]'
                  }`}
                >
                  {card ? (
                    <>
                      <span className={`text-left text-xs font-black leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
                        {formatCardRank(card.rank)}
                      </span>
                      <span className={`text-center text-2xl leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
                        {suitSym(card.suit)}
                      </span>
                      <span className={`rotate-180 text-left text-xs font-black leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
                        {formatCardRank(card.rank)}
                      </span>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center text-lg font-black text-[#FDE68A]">
                      ♠
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <p className="text-center text-xs font-bold text-[#FDE68A]">{banner}</p>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={phase === 'hold'} />
        {phase === 'bet' ? (
          <button
            type="button"
            onClick={handleDeal}
            className="kotipoti-gold-btn min-h-[48px] w-full rounded-2xl text-sm font-black"
          >
            ডিল করুন ({formatBdt(stake, false)})
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void handleDraw()}
            className="min-h-[48px] w-full rounded-2xl bg-gradient-to-r from-[#22C55E] to-[#0B663A] text-sm font-black text-white shadow-lg"
          >
            নতুন কার্ড তুলুন (DRAW)
          </button>
        )}
      </section>

      <GameHistoryList gameId="texas-poker" />
    </GamePageShell>
  );
}
