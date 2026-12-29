import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Minus,
  Plus,
  RefreshCw,
  Repeat,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import {
  WB_FEATURE_BUY_FACTOR,
  WB_MULTIPLIERS,
  createWbGrid,
  runWbSpin,
  type WbCell,
  type WbGrid,
  type WbSymbol,
} from '../../../utils/wildBountyEngine';

const BET_STEPS = [2, 5, 10, 20, 50, 100, 200, 500];

function WbSymbolArt({ symbol, gold }: { symbol: WbSymbol; gold: boolean }) {
  const frameClass = gold
    ? 'border-2 border-[#FDE047] bg-gradient-to-b from-[#78350F] via-[#B45309] to-[#451A03] shadow-[0_0_12px_rgba(253,224,71,0.65),inset_0_1px_0_rgba(255,255,255,0.45)]'
    : 'border border-[#5C3A21] bg-gradient-to-b from-[#2B1B12] via-[#1E130D] to-[#120B07] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]';

  let inner: React.ReactNode;
  switch (symbol) {
    case 'wild':
      inner = (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-md bg-gradient-to-b from-[#FDE68A] via-[#F59E0B] to-[#991B1B] p-0.5 text-center shadow-inner">
          <svg viewBox="0 0 40 30" className="h-6 w-8" aria-hidden="true">
            <path d="M5 17 Q20 2 35 17 Q20 12 5 17 Z" fill="#78350F" stroke="#FEF08A" strokeWidth="1.5" />
            <ellipse cx="20" cy="18" rx="9" ry="8" fill="#FDE68A" />
            <circle cx="17" cy="17" r="1.4" fill="#451A03" />
            <circle cx="23" cy="17" r="1.4" fill="#451A03" />
            <path d="M17 22 Q20 24 23 22" stroke="#991B1B" strokeWidth="1.5" fill="none" />
          </svg>
          <span className="mt-0.5 text-[7.5px] font-black tracking-wider text-white drop-shadow">
            WILD
          </span>
        </div>
      );
      break;
    case 'scatter':
      inner = (
        <div className="flex h-full w-full flex-col items-center justify-center rounded-md bg-gradient-to-b from-[#FEF08A] via-[#EAB308] to-[#A16207] p-0.5 text-center shadow-[0_0_12px_rgba(250,204,21,0.75)]">
          <svg viewBox="0 0 44 26" className="h-6 w-9" aria-hidden="true">
            <polygon points="8,10 18,4 28,4 22,10" fill="#FEF9C3" />
            <polygon points="4,22 10,12 22,12 18,22" fill="#FDE047" stroke="#854D0E" strokeWidth="1" />
            <polygon points="20,22 25,12 37,12 34,22" fill="#FACC15" stroke="#854D0E" strokeWidth="1" />
          </svg>
          <span className="text-[6.8px] font-black tracking-tight text-[#422006]">
            SCATTER
          </span>
        </div>
      );
      break;
    case 'bandit':
      inner = (
        <svg viewBox="0 0 44 44" className="h-9 w-9" aria-hidden="true">
          <path d="M6 16 Q22 3 38 16 Z" fill="#451A03" stroke="#D97706" strokeWidth="1.5" />
          <ellipse cx="22" cy="17" rx="17" ry="4" fill="#78350F" />
          <circle cx="22" cy="25" r="9" fill="#FDBA74" />
          <path d="M12 26 L32 26 L29 38 L15 38 Z" fill="#DC2626" />
          <circle cx="19" cy="23" r="1.5" fill="#1C1917" />
          <circle cx="25" cy="23" r="1.5" fill="#1C1917" />
          <rect x="29" y="25" width="9" height="4" rx="1" fill="#FDE047" transform="rotate(-22 32 27)" />
        </svg>
      );
      break;
    case 'revolver':
      inner = (
        <svg viewBox="0 0 48 40" className="h-9 w-9" aria-hidden="true">
          <rect x="12" y="12" width="26" height="6" rx="2" fill="#CBD5E1" stroke="#334155" strokeWidth="1.5" />
          <circle cx="22" cy="18" r="5" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.5" />
          <path d="M15 20 L10 34 L18 34 L21 22 Z" fill="#991B1B" stroke="#450A0A" strokeWidth="1.5" />
          <rect x="35" y="10" width="3" height="5" fill="#FDE047" />
        </svg>
      );
      break;
    case 'hat':
      inner = (
        <svg viewBox="0 0 48 38" className="h-9 w-9" aria-hidden="true">
          <ellipse cx="24" cy="25" rx="20" ry="7" fill="#A21CAF" stroke="#F0ABFC" strokeWidth="1.5" />
          <path d="M12 24 L16 9 Q24 5 32 9 L36 24 Z" fill="#86198F" stroke="#E879F9" strokeWidth="1.5" />
          <path d="M14 21 Q24 24 34 21" stroke="#FDE047" strokeWidth="3" fill="none" />
        </svg>
      );
      break;
    case 'bottle':
      inner = (
        <svg viewBox="0 0 44 44" className="h-9 w-9" aria-hidden="true">
          <rect x="18" y="5" width="8" height="8" rx="2" fill="#78350F" />
          <path d="M16 13 L28 13 L33 22 L33 36 Q33 39 29 39 L15 39 Q11 39 11 36 L11 22 Z" fill="#D97706" stroke="#FEF08A" strokeWidth="1.5" />
          <rect x="14" y="24" width="16" height="10" rx="2" fill="#FEF3C7" />
          <path d="M17 29 H27" stroke="#92400E" strokeWidth="2" />
        </svg>
      );
      break;
    case 'A':
      inner = (
        <span className="font-serif text-2xl font-black text-[#FDE047] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
          A
        </span>
      );
      break;
    case 'K':
      inner = (
        <span className="font-serif text-2xl font-black text-[#F87171] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
          K
        </span>
      );
      break;
    case 'Q':
      inner = (
        <span className="font-serif text-2xl font-black text-[#86EFAC] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
          Q
        </span>
      );
      break;
    default:
      inner = (
        <span className="font-serif text-2xl font-black text-[#7DD3FC] drop-shadow-[0_2px_2px_rgba(0,0,0,0.9)]">
          J
        </span>
      );
      break;
  }

  return (
    <div className={`relative flex h-12 w-full items-center justify-center rounded-lg p-0.5 sm:h-14 ${frameClass}`}>
      {gold && (
        <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#FEF08A] shadow-[0_0_6px_#FEF08A]" />
      )}
      {inner}
    </div>
  );
}

export function WildBountyGamePage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { profile, appSettings, placeVirtualPlay, refreshBalance, showToast } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;

  const [showPoster, setShowPoster] = useState(true);
  const [betIndex, setBetIndex] = useState(0); // defaults to 2 (Tk 2.00 -> Feature Buy 150.00!)
  const bet = BET_STEPS[betIndex];
  const featureCost = bet * WB_FEATURE_BUY_FACTOR;

  const [grid, setGrid] = useState<WbGrid>(() => createWbGrid());
  const [activeMultiplier, setActiveMultiplier] = useState(1);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [freeSpinTotalWin, setFreeSpinTotalWin] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoSpins, setAutoSpins] = useState(0);
  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [winCells, setWinCells] = useState<Set<string>>(new Set());
  const [goldCells, setGoldCells] = useState<Set<string>>(new Set());
  const [lastWin, setLastWin] = useState(0);
  const [statusBanner, setStatusBanner] = useState('৩৬০০ WAYS · গোল্ড ফ্রেম = WILD!');

  const cancelledRef = useRef(false);
  const balanceRef = useRef(balance);
  balanceRef.current = balance;

  useEffect(() => {
    const t = window.setTimeout(() => setShowPoster(false), 950);
    return () => {
      window.clearTimeout(t);
      cancelledRef.current = true;
    };
  }, []);

  const sleep = (ms: number) =>
    new Promise<void>((resolve) => {
      window.setTimeout(resolve, ms);
    });

  async function executeSpin(opts?: { freeSpin?: boolean; paidFeatureBuy?: boolean }) {
    if (spinning) return;
    const isFree = Boolean(opts?.freeSpin);
    const isBuy = Boolean(opts?.paidFeatureBuy);
    const cost = isFree ? 0 : isBuy ? featureCost : bet;

    if (cost > 0 && balanceRef.current < cost) {
      showToast('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই! ডিপোজিট করুন।');
      setAutoSpins(0);
      return;
    }

    setSpinning(true);
    setWinCells(new Set());
    setGoldCells(new Set());
    setLastWin(0);

    const startMult = isFree ? 8 : 1;
    setActiveMultiplier(startMult);

    const outcome = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'wild-bounty'),
      draw: () =>
        runWbSpin({
          bet,
          startMultiplier: startMult,
          isFreeSpin: isFree,
          forceScatters: isBuy ? 3 : 0,
        }),
      isWin: (o) => o.totalWin > 0,
      maxAttempts: 40,
    });

    const stepDelay = turbo ? 220 : 520;
    const dropDelay = turbo ? 180 : 380;

    if (outcome.steps.length === 0) {
      setGrid(outcome.finalGrid);
      setStatusBanner(
        outcome.freeSpinsAwarded > 0
          ? `SCATTER ×${outcome.scatterCount}! +${outcome.freeSpinsAwarded} ফ্রি স্পিন!`
          : 'আবার স্পিন করুন',
      );
      await sleep(turbo ? 120 : 280);
    } else {
      // Animate every cascading step so user sees matches glow -> vanish -> tiles drop from top -> multiplier doubles!
      for (let i = 0; i < outcome.steps.length; i++) {
        if (cancelledRef.current) break;
        const step = outcome.steps[i];
        setGrid(step.gridBefore);
        setActiveMultiplier(step.multiplier);
        setWinCells(new Set(step.winningCells.map((c) => `${c.reel}:${c.row}`)));
        setGoldCells(new Set(step.goldToWildCells.map((c) => `${c.reel}:${c.row}`)));
        setStatusBanner(
          `ক্যাসকেড ${i + 1}! গুণ ${step.multiplier}× · +${formatBdt(step.stepWin, false)}`,
        );
        await sleep(stepDelay);
        if (cancelledRef.current) break;

        setWinCells(new Set());
        setGoldCells(new Set());
        setGrid(step.gridAfter);
        await sleep(dropDelay);
      }
      setLastWin(outcome.totalWin);
    }

    if (outcome.freeSpinsAwarded > 0) {
      setFreeSpinsLeft((prev) => prev + outcome.freeSpinsAwarded);
      showToast(`🎉 ফ্রি স্পিন আনলক! +${outcome.freeSpinsAwarded} ফ্রি স্পিন (শুরু ×8)`);
    }

    if (isFree) {
      setFreeSpinsLeft((prev) => Math.max(0, prev - 1));
      setFreeSpinTotalWin((prev) => prev + outcome.totalWin);
    }

    await placeVirtualPlay({
      gameId: 'wild-bounty',
      gameTitle: 'Wild Bounty Showdown',
      selection: isBuy
        ? `Feature Buy (৳${cost})`
        : isFree
          ? `ফ্রি স্পিন (শুরু ×8)`
          : `স্পিন ৳${bet}`,
      outcome:
        outcome.steps.length > 0
          ? `${outcome.steps.length} ক্যাসকেড · পিক ×${outcome.peakMultiplier}`
          : outcome.freeSpinsAwarded > 0
            ? `${outcome.freeSpinsAwarded} ফ্রি স্পিন আনলক`
            : 'কোনো ম্যাচ নেই',
      stake: cost,
      payout: outcome.totalWin,
      status: outcome.totalWin > 0 ? 'won' : 'lost',
    });

    setSpinning(false);
  }

  // Handle auto-spins & active free-spins cleanly
  useEffect(() => {
    if (spinning || showPoster || buyModalOpen) return;
    if (freeSpinsLeft > 0) {
      const id = window.setTimeout(() => {
        void executeSpin({ freeSpin: true });
      }, turbo ? 320 : 650);
      return () => window.clearTimeout(id);
    }
    if (autoSpins > 0) {
      const id = window.setTimeout(() => {
        setAutoSpins((n) => Math.max(0, n - 1));
        void executeSpin();
      }, turbo ? 320 : 680);
      return () => window.clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning, freeSpinsLeft, autoSpins, showPoster, buyModalOpen, turbo]);

  if (showPoster) {
    return (
      <div className="relative -mx-3 -mt-4 flex min-h-[82vh] flex-col items-center justify-end overflow-hidden bg-[#1D0F06] sm:-mx-5">
        <img
          src={KOTIPOTI_ASSETS.wildBountyPoster}
          alt="Wild Bounty Showdown"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative z-10 w-full bg-gradient-to-t from-black via-black/70 to-transparent p-6 text-center">
          <div className="mx-auto mb-3 h-2 w-48 overflow-hidden rounded-full border border-[#FDE047]/60 bg-black/70">
            <div className="animate-splash-progress h-full w-full bg-gradient-to-r from-[#DC2626] via-[#F59E0B] to-[#FDE047]" />
          </div>
          <button
            type="button"
            onClick={() => setShowPoster(false)}
            className="rounded-full border border-[#FDE047]/70 bg-[#78350F]/90 px-6 py-2 text-xs font-black text-[#FEF08A] shadow-lg"
          >
            এখনই খেলুন
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="-mx-3 -mt-4 min-h-[86vh] overflow-hidden bg-gradient-to-b from-[#3E2723] via-[#27150C] to-[#0F0A07] pb-6 text-amber-50 sm:-mx-5">
      {/* Top Wooden Bar */}
      <div className="flex items-center justify-between border-b border-[#8D6E63]/40 bg-[#1B0E07]/95 px-3 py-2">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#A16207]/60 bg-[#3E2723] px-3 text-[11px] font-bold text-[#FEF08A]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          হোম
        </button>
        <div className="text-center">
          <p className="text-[11px] font-black tracking-wide text-[#FDE047]">
            WILD BOUNTY SHOWDOWN
          </p>
          <p className="text-[9px] text-amber-200/80">3600 WAYS · PG STYLE</p>
        </div>
        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="inline-flex h-8 items-center gap-1 rounded-full border border-[#A16207]/60 bg-[#3E2723] px-2.5 text-[11px] font-bold text-[#FDE047]"
        >
          <RefreshCw className="h-3 w-3" />
          <span className="font-mono-num">{formatBdt(balance, false)}</span>
        </button>
      </div>

      {/* Top Wooden Multiplier Arch (matching screenshot x1 x2 x4 ... x512 x1024) */}
      <div className="px-2 pt-2">
        <div className="rounded-t-[24px] border-2 border-[#A16207] bg-gradient-to-b from-[#5D3A1A] via-[#3B210E] to-[#261408] px-2 py-1.5 shadow-[0_6px_18px_rgba(0,0,0,0.6),inset_0_2px_0_rgba(253,224,71,0.3)]">
          <div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-0.5">
            {WB_MULTIPLIERS.map((m) => {
              const isAct = activeMultiplier === m;
              return (
                <span
                  key={m}
                  className={`shrink-0 rounded-md px-1.5 py-0.5 font-serif text-[10px] font-black leading-none transition-all ${
                    isAct
                      ? 'scale-105 border border-[#FEF08A] bg-gradient-to-b from-[#FDE047] to-[#D97706] text-[#27150C] shadow-[0_0_10px_rgba(253,224,71,0.8)]'
                      : 'text-[#C28E5C]/80'
                  }`}
                >
                  ×{m}
                </span>
              );
            })}
          </div>
        </div>
      </div>

      {/* Free Spins Badge */}
      {freeSpinsLeft > 0 && (
        <div className="mx-3 mt-1.5 flex items-center justify-between rounded-xl border border-[#FDE047] bg-gradient-to-r from-[#B91C1C] via-[#D97706] to-[#B91C1C] px-3 py-1.5 text-xs font-black text-white shadow-lg">
          <span className="inline-flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-[#FEF08A]" />
            ফ্রি স্পিন বাকি: {freeSpinsLeft}
          </span>
          <span className="font-mono-num text-[#FEF08A]">জয়: {formatBdt(freeSpinTotalWin, false)}</span>
        </div>
      )}

      {/* Hexagonal 3-4-5-5-4-3 Reel Board */}
      <div className="px-2 pt-1">
        <div className="relative rounded-b-[26px] rounded-t-md border-2 border-[#A16207] bg-gradient-to-b from-[#2B1910] via-[#1B100A] to-[#2B1910] p-2 shadow-[0_14px_30px_rgba(0,0,0,0.75)]">
          <div className="mb-1 flex items-center justify-between px-2 text-[9px] font-black tracking-widest text-[#D6A873]">
            <span>3600 WAYS</span>
            <span className="text-[#FDE047]">গোল্ড = WILD</span>
            <span>3600 WAYS</span>
          </div>

          <div className="grid grid-cols-6 items-center gap-1">
            {grid.map((col, rIdx) => (
              <div key={rIdx} className="flex flex-col justify-center gap-1">
                {col.map((cell: WbCell, rowIdx) => {
                  const key = `${rIdx}:${rowIdx}`;
                  const isWin = winCells.has(key);
                  const isGoldTransform = goldCells.has(key);
                  return (
                    <div
                      key={cell.id}
                      className={`transition-all duration-200 ${
                        cell.isNew ? 'animate-wb-drop' : ''
                      } ${
                        isWin
                          ? 'animate-wb-win-pop z-10 rounded-lg ring-2 ring-[#FEF08A] brightness-125'
                          : ''
                      } ${
                        isGoldTransform
                          ? 'ring-2 ring-cyan-300 shadow-[0_0_16px_rgba(34,211,238,0.9)]'
                          : ''
                      }`}
                    >
                      <WbSymbolArt symbol={cell.symbol} gold={cell.gold} />
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          {/* Win / Status Banner + Feature Buy Sign */}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div className="flex-1 rounded-xl border border-[#8D6E63]/60 bg-black/55 px-2.5 py-1.5 text-center">
              <p className="truncate text-[10.5px] font-black text-[#FDE047]">
                {lastWin > 0 ? `মোট জয়: ${formatBdt(lastWin, false)}` : statusBanner}
              </p>
            </div>
            <button
              type="button"
              disabled={spinning || freeSpinsLeft > 0}
              onClick={() => setBuyModalOpen(true)}
              className="shrink-0 rounded-xl border-2 border-[#FDE047]/80 bg-gradient-to-b from-[#6D3B1A] to-[#3E200C] px-3 py-1.5 text-[10px] font-black leading-tight text-[#FEF08A] shadow-lg disabled:opacity-50"
            >
              FEATURE
              <br />
              BUY
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Wooden Controls Strip (matching screenshot) */}
      <div className="mt-2 space-y-2.5 px-3">
        <div className="flex items-center justify-between gap-2 rounded-full border border-[#8D6E63]/50 bg-[#1B120C]/95 px-3 py-1.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={onOpenWallet}
            className="font-mono-num text-amber-100"
          >
            {formatBdt(balance)}
          </button>
          <span className="rounded bg-[#3E2723] px-2 py-0.5 text-[9px] font-black tracking-widest text-[#FDE047]">
            PG
          </span>
          <span className="font-mono-num text-[#FDE047]">{formatBdt(bet)}</span>
        </div>

        <div className="flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            aria-label="Turbo টগল"
            onClick={() => setTurbo((t) => !t)}
            className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all ${
              turbo
                ? 'border-[#FDE047] bg-[#D97706] text-[#1C1917] shadow-[0_0_12px_rgba(253,224,71,0.7)]'
                : 'border-[#5D4037] bg-[#211610] text-amber-200/70'
            }`}
          >
            <Zap className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="বাজি কমান"
            disabled={spinning}
            onClick={() => setBetIndex((i) => Math.max(0, i - 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#5D4037] bg-[#211610] text-amber-100 disabled:opacity-40"
          >
            <Minus className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="স্পিন করুন"
            disabled={spinning || freeSpinsLeft > 0}
            onClick={() => void executeSpin()}
            className="flex h-20 w-20 items-center justify-center rounded-full border-4 border-[#B45309] bg-gradient-to-b from-[#6D3B1A] via-[#3E200C] to-[#1F1006] text-[#FDE047] shadow-[0_8px_24px_rgba(0,0,0,0.8),inset_0_2px_4px_rgba(253,224,71,0.45)] transition-transform active:scale-95 disabled:opacity-65"
          >
            <RefreshCw className={`h-9 w-9 ${spinning ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            aria-label="বাজি বাড়ান"
            disabled={spinning}
            onClick={() => setBetIndex((i) => Math.min(BET_STEPS.length - 1, i + 1))}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-[#5D4037] bg-[#211610] text-amber-100 disabled:opacity-40"
          >
            <Plus className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="অটো স্পিন"
            onClick={() => setAutoSpins((n) => (n > 0 ? 0 : 10))}
            className={`relative flex h-11 w-11 items-center justify-center rounded-full border text-[10px] font-black transition-all ${
              autoSpins > 0
                ? 'border-[#FDE047] bg-[#16A34A] text-white'
                : 'border-[#5D4037] bg-[#211610] text-amber-200/70'
            }`}
          >
            {autoSpins > 0 ? autoSpins : <Repeat className="h-4 w-4" />}
          </button>
        </div>

        <p className="text-center text-[10px] text-amber-200/60">
          ম্যাচ হলে উপরের প্রতীক নিচে পড়ে এবং প্রতি ক্যাসকেডে গুণ দ্বিগুণ হয় (×1 → ×1024)। ফ্রি-টু-প্লে ভার্চুয়াল গেম।
        </p>
      </div>

      {/* Parchment FEATURE BUY Modal (matching attached screenshot!) */}
      {buyModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Feature Buy"
            className="w-full max-w-[330px] rounded-2xl border-4 border-[#6D4C41] bg-gradient-to-b from-[#E5CBA3] via-[#D4B07A] to-[#BC9158] p-5 text-center text-[#3E2723] shadow-[0_24px_60px_rgba(0,0,0,0.9)]"
          >
            <h2 className="font-serif text-2xl font-black tracking-wide text-[#FDE047] drop-shadow-[0_2px_2px_#4E342E]">
              FEATURE BUY
            </h2>

            <div className="mx-auto mt-3 rounded-xl border-4 border-[#8D6E63] bg-gradient-to-b from-[#4E342E] to-[#2B1910] px-5 py-3 shadow-inner">
              <p className="text-[11px] font-black tracking-widest text-[#FDE68A]">COST</p>
              <p className="font-mono-num mt-1 text-3xl font-black text-[#FDE047] drop-shadow">
                {featureCost.toFixed(2)}
              </p>
            </div>

            <p className="mt-3 text-[11px] font-black uppercase leading-snug tracking-tight text-[#4E342E]">
              SELECT &quot;START&quot; TO TRIGGER THE FREE SPINS FEATURE AT THE CURRENT BET SIZE (৳{bet})
            </p>

            <div className="mt-4 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setBuyModalOpen(false)}
                className="rounded-xl border-2 border-[#A16207] bg-gradient-to-b from-[#5D3A1A] to-[#2B1910] py-2.5 text-sm font-black text-[#FDE68A] shadow-md"
              >
                CANCEL
              </button>
              <button
                type="button"
                onClick={() => {
                  setBuyModalOpen(false);
                  void executeSpin({ paidFeatureBuy: true });
                }}
                className="rounded-xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#92400E] to-[#451A03] py-2.5 text-sm font-black text-[#FDE047] shadow-md"
              >
                START
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
