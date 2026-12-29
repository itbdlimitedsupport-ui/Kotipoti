import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { draw5DNumbers, type D5Result } from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';
import { LotteryResultPopup, type LotteryReceiptData } from './LotteryResultPopup';

const POS_TABS = ['A', 'B', 'C', 'D', 'E', 'SUM'] as const;
type PosTab = (typeof POS_TABS)[number];

export function D5Page({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [countdown, setCountdown] = useState(60);
  const [activeTab, setActiveTab] = useState<PosTab>('SUM');
  const [pick, setPick] = useState<'big' | 'small' | 'odd' | 'even'>('big');
  const [digitPick, setDigitPick] = useState<number | null>(null);
  const [result, setResult] = useState<D5Result | null>(null);
  const [rolling, setRolling] = useState(false);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setCountdown((p) => (p <= 1 ? 60 : p - 1)), 1000);
    return () => window.clearInterval(t);
  }, []);

  async function handleDraw() {
    if (rolling) return;
    setRolling(true);
    const posIndex = ['A', 'B', 'C', 'D', 'E'].indexOf(activeTab);
    const isD5Win = (candidate: D5Result) => {
      if (posIndex >= 0) {
        const targetDigit = candidate.digits[posIndex];
        if (digitPick !== null) return targetDigit === digitPick;
        const sizeOk = (pick === 'big' && targetDigit >= 5) || (pick === 'small' && targetDigit <= 4);
        const parOk = (pick === 'even' && targetDigit % 2 === 0) || (pick === 'odd' && targetDigit % 2 === 1);
        return sizeOk || parOk;
      }
      return pick === candidate.size || pick === candidate.parity;
    };
    const res = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'd5'),
      draw: () => draw5DNumbers(),
      isWin: isD5Win,
      maxAttempts: 60,
    });

    let won = false;
    let mult = 1.96;
    let selectionLabel = `${activeTab}: ${pick.toUpperCase()}`;

    if (posIndex >= 0) {
      const targetDigit = res.digits[posIndex];
      if (digitPick !== null) {
        won = targetDigit === digitPick;
        mult = 9;
        selectionLabel = `পজিশন ${activeTab} = ${digitPick}`;
      } else {
        const sizeOk = (pick === 'big' && targetDigit >= 5) || (pick === 'small' && targetDigit <= 4);
        const parOk = (pick === 'even' && targetDigit % 2 === 0) || (pick === 'odd' && targetDigit % 2 === 1);
        won = sizeOk || parOk;
      }
    } else {
      won = pick === res.size || pick === res.parity;
    }

    const payout = won ? Math.round(stake * mult) : 0;
    const periodId = `5D${String(Math.floor(Date.now() / 60_000) % 99999).padStart(5, '0')}`;
    const check = await placeVirtualPlay({
      gameId: 'd5',
      gameTitle: '5D লটারি',
      selection: selectionLabel,
      outcome: `${res.digits.join('-')} (মোট ${res.sum})`,
      stake,
      payout,
      status: won ? 'won' : 'lost',
    });
    setRolling(false);
    if (!check.ok) return;

    setResult(res);
    setReceipt({
      won,
      gameLabel: '5D লটারি',
      periodId,
      payout,
      stake,
      chips: [
        { label: res.digits.join(' · '), colorClass: 'bg-white text-slate-900' },
        { label: `মোট ${res.sum}`, colorClass: 'bg-amber-400 text-slate-900' },
        {
          label: `${res.size === 'big' ? 'Big' : 'Small'} / ${res.parity === 'even' ? 'Even' : 'Odd'}`,
          colorClass: 'bg-emerald-600 text-white',
        },
      ],
    });
    showToast(won ? `জয়! +${formatBdt(payout, false)}` : `যোগফল ${res.sum}`);
  }

  return (
    <GamePageShell
      title="5D লটারি"
      subtitle="A/B/C/D/E পজিশনের সংখ্যা অথবা ৫ ডিজিটের যোগফল Big/Small, Odd/Even অনুমান করুন।"
      engineBadge="DKWIN স্টাইল · ৫-রিল ইঞ্জিন"
      accentGradient="from-[#15803D] via-[#065F46] to-[#0B1914]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Mechanical 5-Digit Reel Display */}
      <section className="rounded-3xl border border-emerald-300/35 bg-gradient-to-b from-[#047857] to-[#064E3B] p-4 text-center text-white shadow-xl">
        <div className="mb-3 flex items-center justify-between text-[11px] font-bold">
          <span>সর্বশেষ ড্র ফলাফল</span>
          <span className="font-mono-num rounded-lg bg-white px-2 py-0.5 text-emerald-800">
            00:{String(countdown).padStart(2, '0')}
          </span>
        </div>
        <div className="rounded-2xl border-4 border-[#10B981] bg-[#0B1A14] p-3 shadow-inner">
          <div className="grid grid-cols-5 gap-2">
            {(result?.digits ?? [7, 2, 0, 5, 9]).map((n, i) => (
              <div key={i} className="space-y-1">
                <div
                  className={`font-mono-num flex h-14 items-center justify-center rounded-xl text-2xl font-black shadow-lg ${
                    i === 0 ? 'bg-emerald-500 text-white' : 'bg-white text-slate-900'
                  }`}
                >
                  {rolling ? '•' : n}
                </div>
                <span className="block text-[10px] font-bold text-emerald-200">{POS_TABS[i]}</span>
              </div>
            ))}
          </div>
        </div>
        {result && (
          <p className="mt-2.5 text-xs font-extrabold text-[#FDE68A]">
            মোট: {result.sum} · {result.size === 'big' ? 'Big' : 'Small'} · {result.parity === 'even' ? 'Even' : 'Odd'}
          </p>
        )}
      </section>

      {/* Position Tabs & Controls */}
      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        <div className="grid grid-cols-6 gap-1 rounded-xl bg-slate-100 p-1">
          {POS_TABS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setActiveTab(t);
                if (t === 'SUM') setDigitPick(null);
              }}
              className={`rounded-lg py-2 text-[11px] font-extrabold transition-all ${
                activeTab === t ? 'bg-[#16A34A] text-white shadow' : 'text-slate-600'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[
            { id: 'big', label: activeTab === 'SUM' ? 'Big ≥23' : 'Big 5-9' },
            { id: 'small', label: activeTab === 'SUM' ? 'Small <23' : 'Small 0-4' },
            { id: 'odd', label: 'Odd' },
            { id: 'even', label: 'Even' },
          ].map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => {
                setDigitPick(null);
                setPick(o.id as typeof pick);
              }}
              className={`min-h-[44px] rounded-xl text-[11px] font-extrabold transition-all ${
                digitPick === null && pick === o.id
                  ? 'bg-[#F59E0B] text-white shadow'
                  : 'bg-slate-100 text-slate-700'
              }`}
            >
              {o.label}
            </button>
          ))}
        </div>

        {activeTab !== 'SUM' && (
          <div className="grid grid-cols-5 gap-2">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setDigitPick(digitPick === n ? null : n)}
                className={`font-mono-num flex h-10 items-center justify-center rounded-full border text-sm font-black transition-all ${
                  digitPick === n
                    ? 'border-[#F59E0B] bg-[#16A34A] text-white shadow'
                    : 'border-slate-200 bg-slate-50 text-slate-700'
                }`}
              >
                {n}
              </button>
            ))}
          </div>
        )}

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={rolling}
          onClick={() => void handleDraw()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${rolling ? 'animate-spin' : ''}`} aria-hidden="true" />
          5D ড্র করুন ({formatBdt(stake, false)})
        </button>
      </section>

      <GameHistoryList gameId="d5" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
