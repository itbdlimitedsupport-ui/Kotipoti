import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  drawDragonTigerRoyal,
  formatCardRank,
  type CardSuit,
  type PlayingCard,
} from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

function suitSymbol(suit: CardSuit): string {
  if (suit === 'hearts') return '♥';
  if (suit === 'diamonds') return '♦';
  if (suit === 'clubs') return '♣';
  return '♠';
}

function PlayingCardTile({ card, hidden }: { card: PlayingCard | null; hidden?: boolean }) {
  if (hidden || !card) {
    return (
      <div className="flex h-28 w-20 flex-col items-center justify-center rounded-2xl border-2 border-[#FDE68A]/70 bg-gradient-to-br from-[#1E3A8A] via-[#1D4ED8] to-[#0F172A] shadow-xl">
        <span className="text-2xl font-black text-[#FDE68A]">?</span>
      </div>
    );
  }
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const sym = suitSymbol(card.suit);
  return (
    <div className="flex h-28 w-20 flex-col justify-between rounded-2xl border-2 border-slate-200 bg-white p-2 shadow-[0_12px_28px_rgba(0,0,0,0.45)]">
      <div className={`text-left text-sm font-black leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
        {formatCardRank(card.rank)}
        <span className="block text-xs">{sym}</span>
      </div>
      <div className={`text-center text-3xl leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
        {sym}
      </div>
      <div className={`rotate-180 text-left text-sm font-black leading-none ${isRed ? 'text-[#DC2626]' : 'text-slate-900'}`}>
        {formatCardRank(card.rank)}
      </div>
    </div>
  );
}

export function DragonTigerPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [dealing, setDealing] = useState(false);
  const [dragonCard, setDragonCard] = useState<PlayingCard | null>(null);
  const [tigerCard, setTigerCard] = useState<PlayingCard | null>(null);
  const [outcomeText, setOutcomeText] = useState('ড্রাগন, টাইগার নাকি টাই বেছে নিন');
  const [roadmap, setRoadmap] = useState<('D' | 'T' | 'E')[]>([]);

  async function handleDeal(pick: 'dragon' | 'tiger' | 'tie' | 'suited-tie') {
    if (dealing) return;
    setDealing(true);
    setDragonCard(null);
    setTigerCard(null);

    window.setTimeout(async () => {
      const res = drawControlledOutcome({
        winRatePct: resolveEffectiveWinRate(appSettings, 'dragon-tiger'),
        draw: () => drawDragonTigerRoyal(),
        isWin: (r) =>
          (pick === 'dragon' && r.winner === 'dragon') ||
          (pick === 'tiger' && r.winner === 'tiger') ||
          (pick === 'tie' && r.winner === 'tie') ||
          (pick === 'suited-tie' && r.suitedTie),
        maxAttempts: 160,
      });
      setDragonCard(res.dragon);
      setTigerCard(res.tiger);
      const code: 'D' | 'T' | 'E' = res.winner === 'dragon' ? 'D' : res.winner === 'tiger' ? 'T' : 'E';
      setRoadmap((prev) => [code, ...prev].slice(0, 14));
      setDealing(false);

      let payout = 0;
      if (pick === 'dragon' && res.winner === 'dragon') payout = Math.round(stake * 1.96);
      else if (pick === 'tiger' && res.winner === 'tiger') payout = Math.round(stake * 1.96);
      else if (pick === 'tie' && res.winner === 'tie') payout = Math.round(stake * 8);
      else if (pick === 'suited-tie' && res.suitedTie) payout = Math.round(stake * 50);

      const dLabel = `${formatCardRank(res.dragon.rank)}${suitSymbol(res.dragon.suit)}`;
      const tLabel = `${formatCardRank(res.tiger.rank)}${suitSymbol(res.tiger.suit)}`;
      const winLabel = res.winner === 'dragon' ? 'ড্রাগন জয়ী!' : res.winner === 'tiger' ? 'টাইগার জয়ী!' : res.suitedTie ? 'সুইটেড টাই (50×)!' : 'টাই!';
      const outcome = `ড্রাগন ${dLabel} vs টাইগার ${tLabel} · ${winLabel}`;
      setOutcomeText(outcome);

      const check = await placeVirtualPlay({
        gameId: 'dragon-tiger',
        gameTitle: 'ড্রাগন টাইগার রয়্যাল',
        selection: pick.toUpperCase(),
        outcome,
        stake,
        payout,
        status: payout > 0 ? 'won' : 'lost',
      });
      if (!check.ok) return;
      showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : outcome);
    }, 520);
  }

  return (
    <GamePageShell
      title="ড্রাগন টাইগার রয়্যাল"
      subtitle="ড্রাগন (1.96×), টাইগার (1.96×), টাই (8×) নাকি সুইটেড টাই (50×)?"
      engineBadge="লাইভ টেবিল সিম"
      accentGradient="from-[#991B1B] via-[#1E1B4B] to-[#0C4A6E]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="relative overflow-hidden rounded-3xl border-2 border-[#FDE68A]/35 bg-gradient-to-r from-[#7F1D1D] via-[#17122B] to-[#0C4A6E] p-4 shadow-2xl">
        {/* Bead Plate Roadmap */}
        <div className="mb-3 flex items-center gap-1.5 overflow-x-auto pb-1">
          {roadmap.length === 0 ? (
            <span className="text-[10px] font-semibold text-amber-100/75">
              রোডম্যাপ (D = ড্রাগন, T = টাইগার, E = টাই)
            </span>
          ) : (
            roadmap.map((r, i) => (
              <span
                key={`${i}-${r}`}
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black text-white shadow ${
                  r === 'D' ? 'bg-[#DC2626]' : r === 'T' ? 'bg-[#0284C7]' : 'bg-emerald-500'
                }`}
              >
                {r}
              </span>
            ))
          )}
        </div>

        {/* VS Card Arena */}
        <div className="flex items-center justify-around py-2">
          <div className="flex flex-col items-center gap-1.5">
            <span className="rounded-full bg-[#DC2626] px-3 py-0.5 text-[11px] font-black text-white shadow">
              DRAGON
            </span>
            <PlayingCardTile card={dragonCard} hidden={dealing} />
          </div>

          <div className="flex flex-col items-center">
            <span className="text-2xl font-black italic text-[#FDE68A] drop-shadow">VS</span>
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <span className="rounded-full bg-[#0284C7] px-3 py-0.5 text-[11px] font-black text-white shadow">
              TIGER
            </span>
            <PlayingCardTile card={tigerCard} hidden={dealing} />
          </div>
        </div>

        <p className="mt-2 text-center text-xs font-bold text-[#FDE68A]">
          {dealing ? 'কার্ড ডিল হচ্ছে...' : outcomeText}
        </p>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={dealing} />

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={dealing}
            onClick={() => void handleDeal('dragon')}
            className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border-2 border-rose-400/70 bg-gradient-to-b from-[#DC2626] to-[#7F1D1D] text-white transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="text-sm font-black">ড্রাগন (Dragon)</span>
            <span className="font-mono-num text-xs font-bold text-[#FDE68A]">1.96×</span>
          </button>

          <button
            type="button"
            disabled={dealing}
            onClick={() => void handleDeal('tiger')}
            className="flex min-h-[64px] flex-col items-center justify-center rounded-2xl border-2 border-sky-400/70 bg-gradient-to-b from-[#0284C7] to-[#1E3A8A] text-white transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="text-sm font-black">টাইগার (Tiger)</span>
            <span className="font-mono-num text-xs font-bold text-[#FDE68A]">1.96×</span>
          </button>

          <button
            type="button"
            disabled={dealing}
            onClick={() => void handleDeal('tie')}
            className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl border border-emerald-400/60 bg-gradient-to-b from-emerald-600 to-emerald-900 text-white transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="text-xs font-black">টাই (Tie)</span>
            <span className="font-mono-num text-[11px] font-bold text-[#FDE68A]">8.00×</span>
          </button>

          <button
            type="button"
            disabled={dealing}
            onClick={() => void handleDeal('suited-tie')}
            className="flex min-h-[54px] flex-col items-center justify-center rounded-2xl border border-[#FDE68A]/70 bg-gradient-to-b from-[#F59E0B] to-[#92400E] text-[#1C1202] transition-transform active:scale-95 disabled:opacity-60"
          >
            <span className="text-xs font-black">সুইটেড টাই</span>
            <span className="font-mono-num text-[11px] font-black">50.00×</span>
          </button>
        </div>
      </section>

      <GameHistoryList gameId="dragon-tiger" />
    </GamePageShell>
  );
}
