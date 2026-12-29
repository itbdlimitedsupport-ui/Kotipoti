import { useEffect, useState } from 'react';
import { Dices } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { calculateK3Payout, drawK3Dice, type K3Result } from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';
import { LotteryResultPopup, type LotteryReceiptData } from './LotteryResultPopup';

const DIE_FACES = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];

function sumBadgeClass(n: number) {
  return n % 2 === 0
    ? 'from-rose-400 to-rose-700'
    : 'from-emerald-400 to-emerald-700';
}

export function K3Page({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [countdown, setCountdown] = useState(60);
  const [tab, setTab] = useState<'total' | 'pair' | 'triple' | 'diff'>('total');
  const [pick, setPick] = useState<'big' | 'small' | 'odd' | 'even' | 'triple'>('big');
  const [sumPick, setSumPick] = useState<number | null>(null);
  const [result, setResult] = useState<K3Result | null>(null);
  const [rolling, setRolling] = useState(false);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setCountdown((p) => (p <= 1 ? 60 : p - 1)), 1000);
    return () => window.clearInterval(t);
  }, []);

  async function handleRoll() {
    if (rolling) return;
    setRolling(true);
    const calcK3 = (candidate: K3Result) => {
      const pair =
        candidate.dice[0] === candidate.dice[1] ||
        candidate.dice[1] === candidate.dice[2] ||
        candidate.dice[0] === candidate.dice[2];
      if (tab === 'total' && sumPick !== null) {
        return candidate.sum === sumPick ? Math.round(stake * (sumPick === 3 || sumPick === 18 ? 40 : 12)) : 0;
      }
      if (tab === 'pair') return pair && !candidate.isTriple ? Math.round(stake * 2.4) : 0;
      if (tab === 'diff') return !pair ? Math.round(stake * 1.75) : 0;
      return calculateK3Payout(tab === 'triple' ? 'triple' : pick, stake, candidate);
    };
    const res = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'k3'),
      draw: () => drawK3Dice(),
      isWin: (candidate) => calcK3(candidate) > 0,
      maxAttempts: 120,
    });
    const isPair =
      res.dice[0] === res.dice[1] || res.dice[1] === res.dice[2] || res.dice[0] === res.dice[2];
    const isAllDiff = !isPair;

    let payout = 0;
    let selectionLabel = pick.toUpperCase();
    if (tab === 'total' && sumPick !== null) {
      selectionLabel = `মোট সংখ্যা ${sumPick}`;
      payout = res.sum === sumPick ? Math.round(stake * (sumPick === 3 || sumPick === 18 ? 40 : 12)) : 0;
    } else if (tab === 'pair') {
      selectionLabel = '২টি একই (Pair)';
      payout = isPair && !res.isTriple ? Math.round(stake * 2.4) : 0;
    } else if (tab === 'diff') {
      selectionLabel = '৩টি ভিন্ন (Different)';
      payout = isAllDiff ? Math.round(stake * 1.75) : 0;
    } else {
      payout = calculateK3Payout(tab === 'triple' ? 'triple' : pick, stake, res);
    }

    const periodId = `K3${String(Math.floor(Date.now() / 60_000) % 99999).padStart(5, '0')}`;
    const check = await placeVirtualPlay({
      gameId: 'k3',
      gameTitle: 'K3 ডাইস',
      selection: selectionLabel,
      outcome: `ডাইস: [${res.dice.join(', ')}] মোট ${res.sum}`,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    setRolling(false);
    if (!check.ok) return;

    setResult(res);
    setReceipt({
      won: payout > 0,
      gameLabel: 'K3 ডাইস লটারি',
      periodId,
      payout,
      stake,
      chips: [
        { label: `ডাইস ${res.dice.join('-')}`, colorClass: 'bg-white text-slate-900' },
        { label: `মোট ${res.sum}`, colorClass: 'bg-amber-400 text-slate-900' },
        {
          label: res.isTriple ? 'ট্রিপল!' : res.size === 'big' ? 'Big' : 'Small',
          colorClass: 'bg-emerald-600 text-white',
        },
      ],
    });
    showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : `যোগফল ${res.sum}`);
  }

  return (
    <GamePageShell
      title="K3 ডাইস লটারি"
      subtitle="৩টি ডাইসের যোগফল, জোড়া (Pair), ট্রিপল (24×) বা ভিন্ন সংখ্যা অনুমান করুন।"
      engineBadge="DKWIN স্টাইল · ৩-ডাইস ইঞ্জিন"
      accentGradient="from-[#15803D] via-[#065F46] to-[#0B1914]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Green Dice Chamber */}
      <section className="rounded-3xl border border-emerald-300/35 bg-gradient-to-b from-[#047857] to-[#064E3B] p-4 text-center text-white shadow-xl">
        <div className="mb-3 flex items-center justify-between text-[11px] font-bold">
          <span>পিরিয়ড চলমান</span>
          <span className="font-mono-num rounded-lg bg-white px-2 py-0.5 text-emerald-800">
            00:{String(countdown).padStart(2, '0')}
          </span>
        </div>
        <div className="mx-auto flex max-w-[260px] items-center justify-center gap-3 rounded-2xl border-4 border-[#10B981] bg-[#0B1A14] p-4 shadow-inner">
          {(result?.dice ?? [2, 4, 6]).map((d, i) => (
            <div
              key={i}
              className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-red-200 bg-gradient-to-br from-[#F87171] via-[#DC2626] to-[#991B1B] text-5xl leading-none text-white shadow-lg"
            >
              {rolling ? '🎲' : DIE_FACES[Math.max(0, Math.min(5, d - 1))]}
            </div>
          ))}
        </div>
        {result && (
          <p className="mt-2.5 text-xs font-extrabold text-[#FDE68A]">
            মোট: {result.sum} · {result.isTriple ? 'ট্রিপল!' : `${result.size === 'big' ? 'Big' : 'Small'} / ${result.parity === 'even' ? 'Even' : 'Odd'}`}
          </p>
        )}
      </section>

      {/* Tabs + Controls */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        <div className="grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1">
          {[
            { id: 'total', label: 'মোট' },
            { id: 'pair', label: '২টি একই' },
            { id: 'triple', label: '৩টি একই' },
            { id: 'diff', label: 'ভিন্ন' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as typeof tab);
                if (t.id !== 'total') setSumPick(null);
              }}
              className={`rounded-lg py-2 text-[11px] font-extrabold transition-all ${
                tab === t.id ? 'bg-[#16A34A] text-white shadow' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === 'total' && (
          <>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 16 }, (_, i) => i + 3).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setSumPick(sumPick === n ? null : n)}
                  className={`font-mono-num flex h-11 flex-col items-center justify-center rounded-full bg-gradient-to-br text-xs font-black text-white shadow ${sumBadgeClass(n)} ${
                    sumPick === n ? 'scale-105 ring-2 ring-[#F59E0B] ring-offset-1' : 'opacity-90'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[
                { id: 'big', label: 'Big', cls: 'bg-[#F59E0B]' },
                { id: 'small', label: 'Small', cls: 'bg-[#2563EB]' },
                { id: 'odd', label: 'Odd', cls: 'bg-[#E11D48]' },
                { id: 'even', label: 'Even', cls: 'bg-[#16A34A]' },
              ].map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    setSumPick(null);
                    setPick(o.id as typeof pick);
                  }}
                  className={`min-h-[44px] rounded-xl text-xs font-extrabold text-white shadow ${o.cls} ${
                    sumPick === null && pick === o.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-80'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </>
        )}

        {tab === 'pair' && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
            <p className="text-sm font-extrabold text-emerald-800">যেকোনো ২টি একই ডাইস (Pair)</p>
            <p className="mt-1 text-xs text-emerald-700">মিললেই 2.4× পুরস্কার</p>
          </div>
        )}

        {tab === 'triple' && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-center">
            <p className="text-sm font-extrabold text-amber-800">যেকোনো ৩টি একই ডাইস (Triple)</p>
            <p className="mt-1 text-xs text-amber-700">মিললেই 24× জ্যাকপট</p>
          </div>
        )}

        {tab === 'diff' && (
          <div className="rounded-2xl border border-sky-200 bg-sky-50 p-4 text-center">
            <p className="text-sm font-extrabold text-sky-800">৩টি ভিন্ন ডাইস (All Different)</p>
            <p className="mt-1 text-xs text-sky-700">মিললেই 1.75× পুরস্কার</p>
          </div>
        )}

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={rolling}
          onClick={() => void handleRoll()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <Dices className="h-4 w-4" aria-hidden="true" />
          K3 রোল করুন ({formatBdt(stake, false)})
        </button>
      </section>

      <GameHistoryList gameId="k3" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
