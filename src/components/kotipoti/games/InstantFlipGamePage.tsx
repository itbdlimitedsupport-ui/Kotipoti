import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  drawAndarBahar,
  drawDragonTiger,
  drawHiLoCard,
  flipCoin,
} from '../../../utils/arcadeEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type FlipVariant = 'heads-tails' | 'hi-lo-royal' | 'dragon-tiger' | 'andar-bahar';

function cardLabel(n: number): string {
  if (n === 1) return 'A';
  if (n === 11) return 'J';
  if (n === 12) return 'Q';
  if (n === 13) return 'K';
  return String(n);
}

export function InstantFlipGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: FlipVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [busy, setBusy] = useState(false);
  const [currentCard, setCurrentCard] = useState(7);
  const [outcomeText, setOutcomeText] = useState('প্রস্তুত — নিচের অপশন নির্বাচন করুন');
  const [displayLeft, setDisplayLeft] = useState('?');
  const [displayRight, setDisplayRight] = useState('?');

  const meta: Record<FlipVariant, { title: string; subtitle: string; gradient: string }> = {
    'heads-tails': {
      title: 'গোল্ডেন কয়েন ফ্লিপ',
      subtitle: 'হেড নাকি টেল? এক ট্যাপেই 1.96x ভার্চুয়াল পয়েন্ট!',
      gradient: 'from-[#CA8A04] via-[#2B1F0E] to-[#0B0D1C]',
    },
    'hi-lo-royal': {
      title: 'রয়্যাল হাই-লো কার্ড',
      subtitle: 'পরবর্তী কার্ডটি বর্তমান কার্ডের চেয়ে বড় নাকি ছোট হবে?',
      gradient: 'from-[#1D4ED8] via-[#131C3A] to-[#0B0D1C]',
    },
    'dragon-tiger': {
      title: 'ড্রাগন বনাম টাইগার',
      subtitle: 'ড্রাগন (1.96x), টাইগার (1.96x) নাকি টাই (8x)?',
      gradient: 'from-[#B91C1C] via-[#1E1B4B] to-[#0B0D1C]',
    },
    'andar-bahar': {
      title: 'আন্দার বাহার',
      subtitle: 'জোকার কার্ডের সাথে মিল রেখে আন্দার নাকি বাহর জিতবে?',
      gradient: 'from-[#0F766E] via-[#15243A] to-[#0B0D1C]',
    },
  };

  async function playAction(choice: string) {
    if (busy) return;
    setBusy(true);
    let payout = 0;
    let outcome = '';

    const winRate = resolveEffectiveWinRate(appSettings, variant);
    if (variant === 'heads-tails') {
      const res = drawControlledOutcome({
        winRatePct: winRate,
        draw: () => flipCoin(),
        isWin: (r) => r === choice,
        maxAttempts: 30,
      });
      setDisplayLeft(res === 'heads' ? '👑' : '🪙');
      payout = res === choice ? Math.round(stake * 1.96) : 0;
      outcome = res === 'heads' ? 'হেড (Heads)' : 'টেল (Tails)';
    } else if (variant === 'hi-lo-royal') {
      const res = drawControlledOutcome({
        winRatePct: winRate,
        draw: () => drawHiLoCard(currentCard, choice as 'high' | 'low'),
        isWin: (r) => r.won,
        maxAttempts: 60,
      });
      setDisplayLeft(cardLabel(currentCard));
      setDisplayRight(cardLabel(res.nextCard));
      setCurrentCard(res.nextCard);
      payout = res.won ? Math.round(stake * res.multiplier) : 0;
      outcome = `নতুন কার্ড: ${cardLabel(res.nextCard)} (${res.won ? 'জয়' : 'মিলেনি'})`;
    } else if (variant === 'dragon-tiger') {
      const res = drawControlledOutcome({
        winRatePct: winRate,
        draw: () => drawDragonTiger(),
        isWin: (r) => r.winner === choice,
        maxAttempts: 120,
      });
      setDisplayLeft(cardLabel(res.dragon));
      setDisplayRight(cardLabel(res.tiger));
      if (choice === res.winner) {
        payout = Math.round(stake * (choice === 'tie' ? 8 : 1.96));
      }
      outcome = `ড্রাগন ${cardLabel(res.dragon)} vs টাইগার ${cardLabel(res.tiger)}`;
    } else {
      const res = drawControlledOutcome({
        winRatePct: winRate,
        draw: () => drawAndarBahar(),
        isWin: (r) => r.winner === choice,
        maxAttempts: 40,
      });
      setDisplayLeft(`জোকার ${cardLabel(res.jokerCard)}`);
      setDisplayRight(res.winner === 'andar' ? 'আন্দার' : 'বাহার');
      payout = res.winner === choice ? Math.round(stake * 1.94) : 0;
      outcome = `${res.winner === 'andar' ? 'আন্দার' : 'বাহার'} জিতেছে (${res.andarCount + res.baharCount} কার্ড)`;
    }

    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: meta[variant].title,
      selection: choice.toUpperCase(),
      outcome,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    setBusy(false);
    if (!check.ok) return;

    setOutcomeText(outcome);
    showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : outcome);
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
      <section className="kotipoti-glass space-y-4 rounded-3xl p-5 text-center">
        {variant === 'heads-tails' ? (
          <div
            className={`mx-auto flex h-28 w-28 items-center justify-center rounded-full border-4 border-[#FDE68A] bg-gradient-to-br from-[#FDE68A] via-[#F59E0B] to-[#B45309] text-5xl shadow-[0_0_32px_rgba(245,158,11,0.35)] ${
              busy ? 'animate-spin' : ''
            }`}
          >
            {displayLeft}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-white/15 bg-black/45 p-4">
              <p className="text-[10px] font-bold text-slate-400">
                {variant === 'dragon-tiger' ? 'ড্রাগন' : variant === 'hi-lo-royal' ? 'বর্তমান কার্ড' : 'জোকার'}
              </p>
              <p className="mt-1 text-3xl font-black text-[#FDE68A]">
                {variant === 'hi-lo-royal' ? cardLabel(currentCard) : displayLeft}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-black/45 p-4">
              <p className="text-[10px] font-bold text-slate-400">
                {variant === 'dragon-tiger' ? 'টাইগার' : variant === 'hi-lo-royal' ? 'নতুন কার্ড' : 'বিজয়ী'}
              </p>
              <p className="mt-1 text-3xl font-black text-[#22D3EE]">{displayRight}</p>
            </div>
          </div>
        )}
        <p className="text-xs font-bold text-amber-100">{outcomeText}</p>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={busy} />

        {variant === 'heads-tails' && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void playAction('heads')}
              className="kotipoti-gold-btn min-h-[48px] rounded-2xl text-sm font-extrabold"
            >
              👑 হেড (1.96x)
            </button>
            <button
              type="button"
              onClick={() => void playAction('tails')}
              className="min-h-[48px] rounded-2xl bg-gradient-to-b from-[#22D3EE] to-[#0284C7] text-sm font-extrabold text-[#06121F]"
            >
              🪙 টেল (1.96x)
            </button>
          </div>
        )}

        {variant === 'hi-lo-royal' && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void playAction('high')}
              className="min-h-[48px] rounded-2xl bg-gradient-to-b from-[#22C55E] to-[#15803D] text-sm font-extrabold text-white"
            >
              বড় (High)
            </button>
            <button
              type="button"
              onClick={() => void playAction('low')}
              className="min-h-[48px] rounded-2xl bg-gradient-to-b from-[#F43F5E] to-[#BE123C] text-sm font-extrabold text-white"
            >
              ছোট (Low)
            </button>
          </div>
        )}

        {variant === 'dragon-tiger' && (
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => void playAction('dragon')}
              className="min-h-[48px] rounded-2xl bg-rose-600 text-xs font-extrabold text-white"
            >
              ড্রাগন 1.96x
            </button>
            <button
              type="button"
              onClick={() => void playAction('tie')}
              className="min-h-[48px] rounded-2xl bg-amber-500 text-xs font-extrabold text-[#090B16]"
            >
              টাই 8x
            </button>
            <button
              type="button"
              onClick={() => void playAction('tiger')}
              className="min-h-[48px] rounded-2xl bg-sky-600 text-xs font-extrabold text-white"
            >
              টাইগার 1.96x
            </button>
          </div>
        )}

        {variant === 'andar-bahar' && (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => void playAction('andar')}
              className="min-h-[48px] rounded-2xl bg-emerald-600 text-sm font-extrabold text-white"
            >
              আন্দার (1.94x)
            </button>
            <button
              type="button"
              onClick={() => void playAction('bahar')}
              className="min-h-[48px] rounded-2xl bg-purple-600 text-sm font-extrabold text-white"
            >
              বাহার (1.94x)
            </button>
          </div>
        )}
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
