import { useState } from 'react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { drawBingoCardAndBalls } from '../../../utils/arcadeEngines';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export function BingoLotteryPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [busy, setBusy] = useState(false);
  const [card, setCard] = useState<number[]>([3, 7, 11, 14, 18, 21, 5, 9, 24]);
  const [drawn, setDrawn] = useState<number[]>([]);
  const [matched, setMatched] = useState<number[]>([]);
  const [info, setInfo] = useState('৯ ঘরের কার্ডে ৪+ মিললেই পয়েন্ট (সর্বোচ্চ ২০×)');

  async function handleDraw() {
    if (busy) return;
    setBusy(true);
    window.setTimeout(async () => {
      const winRate = resolveEffectiveWinRate(appSettings, 'bingo-lottery');
      const res = drawControlledOutcome({
        winRatePct: winRate,
        draw: () => drawBingoCardAndBalls(),
        isWin: (r) => r.multiplier > 0,
        maxAttempts: 80,
      });
      setCard(res.card);
      setDrawn(res.drawn);
      setMatched(res.matched);
      setBusy(false);

      const payout = Math.round(stake * res.multiplier);
      const outcome = `${res.matched.length}টি মিলেছে (${res.multiplier}×)`;
      setInfo(payout > 0 ? `অভিনন্দন! ${outcome} · +${formatBdt(payout, false)}` : `ম্যাচ: ${res.matched.length}টি (ন্যূনতম ৪টি প্রয়োজন)`);

      const check = await placeVirtualPlay({
        gameId: 'bingo-lottery',
        gameTitle: 'স্পিড বিঙ্গো লটারি',
        selection: `৯ ঘর বিঙ্গো (${formatBdt(stake, false)})`,
        outcome,
        stake,
        payout,
        status: payout > 0 ? 'won' : 'lost',
      });
      if (!check.ok) return;
      showToast(payout > 0 ? `বিঙ্গো জয়! +${formatBdt(payout, false)}` : outcome);
    }, 450);
  }

  const matchedSet = new Set(matched);

  return (
    <GamePageShell
      title="স্পিড বিঙ্গো লটারি"
      subtitle="১–২৫ থেকে ১০টি ড্র বল — ৪=1.5×, ৫=3.5×, ৬=8×, ৭+=20×"
      engineBadge="CSPRNG বল মেশিন"
      accentGradient="from-[#B45309] via-[#581C87] to-[#111226]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      <section className="kotipoti-glass space-y-4 rounded-3xl p-4 text-center">
        <div className="mx-auto grid max-w-[240px] grid-cols-3 gap-2">
          {card.map((num, idx) => {
            const hit = matchedSet.has(num);
            return (
              <div
                key={`${idx}-${num}`}
                className={`font-mono-num flex h-16 items-center justify-center rounded-2xl border-2 text-xl font-black shadow transition-all ${
                  hit
                    ? 'scale-105 border-[#FDE68A] bg-gradient-to-br from-[#FDE68A] to-[#D97706] text-[#1C1202]'
                    : 'border-white/15 bg-black/40 text-white'
                }`}
              >
                {num}
              </div>
            );
          })}
        </div>

        <div className="space-y-1.5">
          <p className="text-[11px] font-bold text-slate-300">ড্র হওয়া বলসমূহ</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {drawn.length === 0 ? (
              <span className="text-[11px] text-slate-400">এখনো ড্র হয়নি</span>
            ) : (
              drawn.map((b) => (
                <span
                  key={b}
                  className={`font-mono-num flex h-8 w-8 items-center justify-center rounded-full text-xs font-black shadow ${
                    matchedSet.has(b)
                      ? 'bg-[#22C55E] text-white'
                      : 'bg-white/15 text-slate-100'
                  }`}
                >
                  {b}
                </span>
              ))
            )}
          </div>
        </div>

        <p className="text-xs font-bold text-[#FDE68A]">{info}</p>
      </section>

      <section className="kotipoti-glass space-y-3 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} disabled={busy} />
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleDraw()}
          className="kotipoti-gold-btn min-h-[48px] w-full rounded-2xl text-sm font-black disabled:opacity-60"
        >
          {busy ? 'বল ড্র হচ্ছে...' : `বিঙ্গো ড্র করুন (${formatBdt(stake, false)})`}
        </button>
      </section>

      <GameHistoryList gameId="bingo-lottery" />
    </GamePageShell>
  );
}
