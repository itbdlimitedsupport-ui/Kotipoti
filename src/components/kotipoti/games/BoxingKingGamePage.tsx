import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Flame,
  Minus,
  Plus,
  RefreshCw,
  Repeat,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import {
  BK_BUY_BONUS_FACTOR,
  BK_COMBO_MULTIPLIERS,
  createBkGrid,
  runBkSpin,
  type BkGrid,
  type BkSymbol,
} from '../../../utils/boxingKingEngine';

const BET_STEPS = [2, 5, 10, 20, 50, 100, 200, 500];
const BOXER_HERO = '/assets/aistudio/images__15__7f922c8d.jpeg';

function sleep(ms: number) {
  return new Promise<void>((res) => window.setTimeout(res, ms));
}

function BkSymbolTile({ symbol, active }: { symbol: BkSymbol; active: boolean }) {
  const glow = active
    ? 'ring-2 ring-[#FDE047] shadow-[0_0_16px_rgba(253,224,71,0.9)] scale-[1.04] z-10'
    : 'shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]';

  switch (symbol) {
    case 'wild':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border-2 border-[#FDE047] bg-gradient-to-b from-[#FEF08A] via-[#D97706] to-[#78350F] p-0.5 text-center transition-all ${glow}`}
        >
          <svg viewBox="0 0 44 26" className="h-6 w-10" aria-hidden="true">
            <rect x="2" y="7" width="40" height="12" rx="4" fill="#92400E" stroke="#FEF08A" strokeWidth="1.5" />
            <circle cx="22" cy="13" r="8" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.8" />
            <path d="M18 13 L22 9 L26 13 L22 17 Z" fill="#B91C1C" />
          </svg>
          <span className="text-[7px] font-black tracking-wider text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
            WILD
          </span>
        </div>
      );
    case 'scatter':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border-2 border-[#FEF08A] bg-gradient-to-b from-[#F59E0B] via-[#DC2626] to-[#7F1D1D] p-0.5 text-center transition-all ${glow}`}
        >
          <svg viewBox="0 0 36 32" className="h-6 w-7" aria-hidden="true">
            <path d="M18 4 C11 4 8 11 8 19 L5 23 L31 23 L28 19 C28 11 25 4 18 4 Z" fill="#FACC15" stroke="#FEF08A" strokeWidth="1.5" />
            <circle cx="18" cy="25" r="3" fill="#FEF9C3" />
          </svg>
          <span className="text-[6.5px] font-black tracking-tight text-[#FEF08A]">
            SCATTER
          </span>
        </div>
      );
    case 'boxer':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border border-[#F97316]/80 bg-gradient-to-b from-[#9A3412] via-[#7C2D12] to-[#431407] p-0.5 transition-all ${glow}`}
        >
          <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
            <path d="M11 10 L18 3 L25 10 L23 17 L13 17 Z" fill="#EF4444" />
            <circle cx="18" cy="18" r="8" fill="#FDBA74" stroke="#7C2D12" strokeWidth="1.2" />
            <path d="M14 17 H17 M19 17 H22" stroke="#1C1917" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M14 22 Q18 20 22 22" stroke="#7C2D12" strokeWidth="1.6" fill="none" />
          </svg>
          <span className="text-[6px] font-black text-[#FED7AA]">KING</span>
        </div>
      );
    case 'elder':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border border-[#38BDF8]/80 bg-gradient-to-b from-[#0C4A6E] via-[#075985] to-[#082F49] p-0.5 transition-all ${glow}`}
        >
          <svg viewBox="0 0 36 36" className="h-7 w-7" aria-hidden="true">
            <circle cx="18" cy="18" r="9" fill="#93C5FD" stroke="#E0F2FE" strokeWidth="1.3" />
            <path d="M12 13 Q18 8 24 13" stroke="#FFFFFF" strokeWidth="2.5" fill="none" />
            <circle cx="15" cy="18" r="1.4" fill="#0F172A" />
            <circle cx="21" cy="18" r="1.4" fill="#0F172A" />
            <path d="M14 23 H22" stroke="#0F172A" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          <span className="text-[6px] font-black text-[#BAE6FD]">RIVAL</span>
        </div>
      );
    case 'glove':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border border-[#FB7185]/80 bg-gradient-to-b from-[#881337] via-[#9F1239] to-[#4C0519] p-0.5 transition-all ${glow}`}
        >
          <svg viewBox="0 0 36 32" className="h-7 w-8" aria-hidden="true">
            <path d="M10 18 C8 10 14 5 22 6 C28 7 30 14 27 21 L12 24 Z" fill="#EF4444" stroke="#FECACA" strokeWidth="1.4" />
            <rect x="11" y="21" width="14" height="6" rx="2" fill="#FACC15" />
          </svg>
          <span className="text-[5.5px] font-black text-[#FECDD3]">GLOVE</span>
        </div>
      );
    case 'fist':
      return (
        <div
          className={`flex h-full w-full flex-col items-center justify-center rounded-lg border border-[#60A5FA]/80 bg-gradient-to-b from-[#1E3A8A] via-[#1D4ED8] to-[#172554] p-0.5 transition-all ${glow}`}
        >
          <svg viewBox="0 0 36 32" className="h-7 w-8" aria-hidden="true">
            <rect x="9" y="8" width="18" height="14" rx="5" fill="#3B82F6" stroke="#DBEAFE" strokeWidth="1.4" />
            <path d="M13 8 V16 M18 8 V16 M23 8 V16" stroke="#DBEAFE" strokeWidth="1.2" />
            <rect x="11" y="21" width="14" height="6" rx="2" fill="#E2E8F0" />
          </svg>
          <span className="text-[5.5px] font-black text-[#DBEAFE]">FIST</span>
        </div>
      );
    default: {
      const palette: Record<'A' | 'K' | 'Q' | 'J', { bg: string; tx: string }> = {
        A: { bg: 'from-[#581C87] to-[#2E1065] border-[#C084FC]/70', tx: 'text-[#FDE047]' },
        K: { bg: 'from-[#701A75] to-[#3B0764] border-[#E879F9]/70', tx: 'text-[#FCA5A5]' },
        Q: { bg: 'from-[#312E81] to-[#1E1B4B] border-[#818CF8]/70', tx: 'text-[#93C5FD]' },
        J: { bg: 'from-[#164E63] to-[#083344] border-[#22D3EE]/70', tx: 'text-[#A5F3FC]' },
      };
      const st = palette[symbol];
      return (
        <div
          className={`flex h-full w-full items-center justify-center rounded-lg border bg-gradient-to-b ${st.bg} transition-all ${glow}`}
        >
          <span className={`font-display text-2xl font-black drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] ${st.tx}`}>
            {symbol}
          </span>
        </div>
      );
    }
  }
}

export function BoxingKingGamePage({
  onBack,
  onDeposit,
}: {
  onBack: () => void;
  onDeposit: () => void;
}) {
  const { profile, appSettings, placeVirtualPlay, showToast, refreshBalance } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;
  const balanceRef = useRef(balance);
  useEffect(() => {
    balanceRef.current = balance;
  }, [balance]);

  const [betIdx, setBetIdx] = useState(2); // 10
  const bet = BET_STEPS[betIdx] ?? 10;
  const [grid, setGrid] = useState<BkGrid>(() => createBkGrid());
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [activeMult, setActiveMult] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoSpins, setAutoSpins] = useState(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [statusMsg, setStatusMsg] = useState('স্পিন করে চ্যাম্পিয়ন বেল্ট WILD ধরুন!');
  const [buyModalOpen, setBuyModalOpen] = useState(false);

  const spinningRef = useRef(false);
  const freeRef = useRef(0);
  const autoRef = useRef(0);
  useEffect(() => {
    freeRef.current = freeSpinsLeft;
  }, [freeSpinsLeft]);
  useEffect(() => {
    autoRef.current = autoSpins;
  }, [autoSpins]);

  const executeSpin = async (opts?: { isBuyBonus?: boolean }) => {
    if (spinningRef.current) return;
    const isBuy = Boolean(opts?.isBuyBonus);
    const isFree = !isBuy && freeRef.current > 0;
    const cost = isBuy ? bet * BK_BUY_BONUS_FACTOR : isFree ? 0 : bet;

    if (cost > 0 && balanceRef.current < cost) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      setAutoSpins(0);
      return;
    }

    spinningRef.current = true;
    setSpinning(true);
    setWinCells(new Set());
    setLastWin(0);
    setActiveMult(isFree ? 2 : 1);

    if (isBuy) {
      setBuyModalOpen(false);
    }

    const outcome = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'boxing-king'),
      draw: () =>
        runBkSpin({
          bet,
          isFreeSpin: isFree,
          forceScatters: isBuy ? 3 : 0,
        }),
      isWin: (o) => o.totalWin > 0,
      maxAttempts: 40,
    });

    const stepDelay = turbo ? 210 : 500;
    const dropDelay = turbo ? 170 : 340;

    if (outcome.steps.length === 0) {
      setGrid(outcome.finalGrid);
      setStatusMsg(
        outcome.freeSpinsAwarded > 0
          ? `🔔 SCATTER ×${outcome.scatterCount}! +${outcome.freeSpinsAwarded} ফ্রি স্পিন!`
          : 'পরবর্তী রাউন্ডে আবার চেষ্টা করুন',
      );
      await sleep(turbo ? 120 : 250);
    } else {
      for (let i = 0; i < outcome.steps.length; i++) {
        const st = outcome.steps[i];
        setGrid(st.gridBefore);
        setActiveMult(st.multiplier);
        setWinCells(new Set(st.winningCells.map((c) => `${c.reel}:${c.row}`)));
        setStatusMsg(`কম্বো ×${st.multiplier}! +${formatBdt(st.stepWin)}`);
        await sleep(stepDelay);
        setWinCells(new Set());
        setGrid(st.gridAfter);
        await sleep(dropDelay);
      }
      setLastWin(outcome.totalWin);
      setStatusMsg(
        outcome.freeSpinsAwarded > 0
          ? `মোট জয় ${formatBdt(outcome.totalWin)} • +${outcome.freeSpinsAwarded} ফ্রি স্পিন!`
          : `🔥 নকআউট জয়: ${formatBdt(outcome.totalWin)} (সর্বোচ্চ ×${outcome.peakMultiplier})`,
      );
    }

    if (isFree) {
      setFreeSpinsLeft((prev) => Math.max(0, prev - 1 + outcome.freeSpinsAwarded));
    } else if (outcome.freeSpinsAwarded > 0) {
      setFreeSpinsLeft((prev) => prev + outcome.freeSpinsAwarded);
    }

    if (cost > 0 || outcome.totalWin > 0) {
      await placeVirtualPlay({
        gameId: 'boxing-king',
        gameTitle: 'Boxing King',
        selection: isBuy
          ? `Buy Bonus (Bet ${bet})`
          : isFree
            ? `Free Spin (Bet ${bet})`
            : `Spin (Bet ${bet})`,
        outcome:
          outcome.totalWin > 0
            ? `জয় ${formatBdt(outcome.totalWin)} (×${outcome.peakMultiplier})`
            : outcome.freeSpinsAwarded > 0
              ? `SCATTER +${outcome.freeSpinsAwarded} FS`
              : 'No Combo',
        stake: cost,
        payout: outcome.totalWin,
        status: outcome.totalWin > 0 ? 'won' : 'lost',
      });
    }

    spinningRef.current = false;
    setSpinning(false);
  };

  useEffect(() => {
    if (spinning) return;
    if (freeSpinsLeft > 0) {
      const t = window.setTimeout(() => void executeSpin(), turbo ? 260 : 620);
      return () => window.clearTimeout(t);
    }
    if (autoSpins > 0) {
      const t = window.setTimeout(() => {
        setAutoSpins((prev) => Math.max(0, prev - 1));
        void executeSpin();
      }, turbo ? 260 : 650);
      return () => window.clearTimeout(t);
    }
  }, [spinning, freeSpinsLeft, autoSpins, turbo]);

  const activeLadder = freeSpinsLeft > 0 ? [2, 3, 5, 8, 12] : [...BK_COMBO_MULTIPLIERS];

  return (
    <div className="min-h-dvh bg-[#160B28] text-white flex flex-col">
      {/* Purple Boxing Arena Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-purple-500/30 bg-[#1B0D33]/95 px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-display text-sm font-black tracking-wide text-[#FDE047] drop-shadow">
            BOXING KING
          </span>
          <span className="text-[10px] font-semibold text-purple-200">
            5×5 ক্যাসকেডিং স্লট • JILI
          </span>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="flex items-center gap-1 rounded-xl border border-amber-400/40 bg-amber-500/15 px-2.5 py-1.5 text-xs font-extrabold text-amber-200"
        >
          <span>{formatBdt(balance)}</span>
          <RefreshCw className="h-3.5 w-3.5" />
        </button>
      </header>

      {/* Main Arena Body */}
      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-2 px-2.5 pb-4 pt-2">
        {/* Hero Boxer Strip + BUY BONUS */}
        <div className="relative h-28 overflow-hidden rounded-2xl border border-amber-400/40 shadow-[0_8px_24px_rgba(88,28,135,0.65)]">
          <img
            src={BOXER_HERO}
            alt="Boxing King"
            className="h-full w-full object-cover object-[center_22%]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#160B28] via-transparent to-transparent" />
          <div className="absolute bottom-2 left-3 flex items-center gap-1.5">
            <Flame className="h-4 w-4 text-orange-400" />
            <span className="text-xs font-black tracking-wide text-amber-200 drop-shadow">
              {freeSpinsLeft > 0 ? `FREE SPINS: ${freeSpinsLeft}` : 'WILD BELT • SCATTER BELL'}
            </span>
          </div>
          <button
            type="button"
            disabled={spinning || freeSpinsLeft > 0}
            onClick={() => setBuyModalOpen(true)}
            className="absolute right-2.5 top-2.5 rounded-xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#F59E0B] via-[#DC2626] to-[#991B1B] px-3 py-1 text-[11px] font-black tracking-wide text-white shadow-lg active:scale-95 disabled:opacity-50"
          >
            BUY BONUS
          </button>
        </div>

        {/* Combo Multiplier Ladder (flex-wrap safe on 390px) */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-purple-400/30 bg-[#251347]/90 px-2 py-1.5">
          {activeLadder.map((m) => {
            const isAct = activeMult === m;
            return (
              <span
                key={m}
                className={`rounded-lg px-2.5 py-0.5 text-xs font-black transition-all ${
                  isAct
                    ? 'scale-105 bg-gradient-to-r from-[#FDE047] to-[#F97316] text-[#1E1B4B] shadow-[0_0_12px_rgba(250,204,21,0.8)]'
                    : 'bg-white/10 text-purple-200'
                }`}
              >
                ×{m}
              </span>
            );
          })}
        </div>

        {/* Status / Win Bar */}
        <div className="flex items-center justify-between rounded-xl border border-amber-400/30 bg-[#1F0F3D] px-3 py-1.5 text-xs">
          <span className="truncate font-bold text-amber-100">{statusMsg}</span>
          {lastWin > 0 && (
            <span className="ml-2 shrink-0 rounded-md bg-amber-400/20 px-2 py-0.5 font-black text-[#FDE047]">
              +{formatBdt(lastWin)}
            </span>
          )}
        </div>

        {/* 5x5 Cascading Slot Grid */}
        <div className="rounded-2xl border-2 border-[#C084FC]/60 bg-gradient-to-b from-[#2E1065] via-[#1E0B3D] to-[#120726] p-1.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.8),0_0_24px_rgba(168,85,247,0.35)]">
          <div className="grid grid-cols-5 gap-1">
            {Array.from({ length: 5 }).map((_, rowIdx) =>
              Array.from({ length: 5 }).map((__, reelIdx) => {
                const cell = grid[reelIdx]?.[rowIdx];
                const isWin = winCells.has(`${reelIdx}:${rowIdx}`);
                return (
                  <div
                    key={cell?.id ?? `${reelIdx}-${rowIdx}`}
                    className={`aspect-[1/1.05] overflow-hidden rounded-lg transition-transform duration-200 ${
                      cell?.isNew ? 'animate-[fadeIn_0.22s_ease-out]' : ''
                    } ${isWin ? 'animate-pulse' : ''}`}
                  >
                    {cell && <BkSymbolTile symbol={cell.symbol} active={isWin} />}
                  </div>
                );
              }),
            )}
          </div>
        </div>

        {/* WIN & Bet Controls */}
        <div className="mt-auto space-y-2 rounded-2xl border border-purple-400/30 bg-[#1F103C] p-2.5 shadow-xl">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-black/35 px-3 py-1.5">
              <div className="text-[10px] font-bold uppercase text-purple-300">WIN</div>
              <div className="font-display text-sm font-black text-[#FDE047]">
                {formatBdt(lastWin)}
              </div>
            </div>
            <div className="rounded-xl bg-black/35 px-3 py-1.5">
              <div className="text-[10px] font-bold uppercase text-purple-300">Balance</div>
              <button
                type="button"
                onClick={onDeposit}
                className="font-display text-sm font-black text-emerald-300"
              >
                {formatBdt(balance)}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 rounded-xl border border-white/10 bg-black/40 p-1">
              <button
                type="button"
                disabled={spinning || betIdx <= 0}
                onClick={() => setBetIdx((i) => Math.max(0, i - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>
              <div className="min-w-[54px] text-center">
                <div className="text-[9px] text-purple-300">Bet</div>
                <div className="text-xs font-black text-white">৳{bet}</div>
              </div>
              <button
                type="button"
                disabled={spinning || betIdx >= BET_STEPS.length - 1}
                onClick={() => setBetIdx((i) => Math.min(BET_STEPS.length - 1, i + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={spinning}
              onClick={() => void executeSpin()}
              className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-4 border-[#FEF08A] bg-gradient-to-b from-[#FACC15] via-[#F59E0B] to-[#B45309] text-[#451A03] shadow-[0_0_20px_rgba(250,204,21,0.7)] active:scale-95 disabled:opacity-60"
              aria-label="Spin"
            >
              <Sparkles className={`h-7 w-7 ${spinning ? 'animate-spin' : ''}`} />
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setTurbo((t) => !t)}
                className={`flex h-10 flex-col items-center justify-center rounded-xl border px-2.5 text-[9px] font-black ${
                  turbo
                    ? 'border-amber-300 bg-amber-500/25 text-amber-200'
                    : 'border-white/15 bg-white/5 text-purple-200'
                }`}
              >
                <Zap className="h-4 w-4" />
                TURBO
              </button>
              <button
                type="button"
                onClick={() => setAutoSpins((a) => (a > 0 ? 0 : 10))}
                className={`flex h-10 flex-col items-center justify-center rounded-xl border px-2.5 text-[9px] font-black ${
                  autoSpins > 0
                    ? 'border-emerald-300 bg-emerald-500/25 text-emerald-200'
                    : 'border-white/15 bg-white/5 text-purple-200'
                }`}
              >
                <Repeat className="h-4 w-4" />
                {autoSpins > 0 ? `${autoSpins}` : 'AUTO'}
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Buy Bonus Modal */}
      {buyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-2xl border-2 border-[#FDE047] bg-gradient-to-b from-[#3B0764] to-[#1E0B3D] p-5 text-center shadow-2xl">
            <h3 className="font-display text-lg font-black text-[#FDE047]">BUY BONUS</h3>
            <p className="mt-1 text-xs text-purple-200">
              ৩টি SCATTER Bell গ্যারান্টিড — ফ্রি স্পিন ও উচ্চ কম্বো ×2 থেকে ×12!
            </p>
            <div className="my-4 rounded-xl border border-amber-400/40 bg-black/35 py-3 font-display text-2xl font-black text-white">
              {formatBdt(bet * BK_BUY_BONUS_FACTOR)}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setBuyModalOpen(false)}
                className="rounded-xl bg-white/15 py-2.5 text-sm font-bold text-white"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void executeSpin({ isBuyBonus: true })}
                className="rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F97316] py-2.5 text-sm font-black text-[#451A03]"
              >
                শুরু করুন
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
