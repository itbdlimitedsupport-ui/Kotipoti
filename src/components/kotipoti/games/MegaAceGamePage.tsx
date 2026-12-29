import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Crown,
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
  MA_BASE_MULTIPLIERS,
  MA_BUY_BONUS_FACTOR,
  MA_FREE_MULTIPLIERS,
  createMaBoard,
  runMaSpin,
  type MaBoard,
  type MaCardBlock,
} from '../../../utils/megaAceEngine';

const BET_STEPS = [2, 5, 10, 20, 50, 100, 200, 500];
const MEGA_ACE_POSTER = '/assets/aistudio/images__16__f4c2fc10.jpeg';

function sleep(ms: number) {
  return new Promise<void>((res) => window.setTimeout(res, ms));
}

function MaCardTile({ block, isWin }: { block: MaCardBlock; isWin: boolean }) {
  const flexStyle = { flexGrow: block.span, flexBasis: 0 };

  if (block.symbol === 'wild') {
    return (
      <div
        style={flexStyle}
        className={`flex min-h-0 flex-col items-center justify-center rounded-md border-2 border-[#FEF08A] bg-gradient-to-b from-[#F59E0B] via-[#DC2626] to-[#7F1D1D] p-0.5 text-center shadow-[0_0_12px_rgba(250,204,21,0.75)] ${
          isWin ? 'ring-2 ring-white scale-[1.03]' : ''
        }`}
      >
        <Crown className="h-4 w-4 text-[#FEF08A]" />
        <span className="text-[7px] font-black tracking-wider text-white">WILD</span>
      </div>
    );
  }

  if (block.symbol === 'scatter') {
    return (
      <div
        style={flexStyle}
        className={`flex min-h-0 flex-col items-center justify-center rounded-md border-2 border-[#FEF08A] bg-gradient-to-b from-[#FDE047] via-[#CA8A04] to-[#713F12] p-0.5 text-center shadow-[0_0_12px_rgba(253,224,71,0.8)] ${
          isWin ? 'ring-2 ring-white animate-pulse' : ''
        }`}
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-full border border-[#FEF9C3] bg-[#EAB308] text-[10px] font-black text-[#422006]">
          $
        </div>
        <span className="text-[5.5px] font-black text-[#422006]">SCATTER</span>
      </div>
    );
  }

  const isRed = block.symbol === 'heart' || block.symbol === 'diamond' || block.symbol === 'K' || block.symbol === '7';
  const labelMap: Record<string, string> = {
    ace: 'A',
    spade: '♠',
    heart: '♥',
    diamond: '♦',
    club: '♣',
  };
  const label = labelMap[block.symbol] ?? block.symbol;
  const sub =
    block.symbol === 'ace'
      ? 'ACE'
      : block.symbol === 'K'
        ? 'KING'
        : block.symbol === 'Q'
          ? 'QUEEN'
          : block.symbol === 'J'
            ? 'JACK'
            : '';

  const baseBg = block.gold
    ? 'border-2 border-[#FACC15] bg-gradient-to-b from-[#FEF9C3] via-[#FDE047] to-[#D97706] shadow-[0_0_10px_rgba(250,204,21,0.55)]'
    : 'border border-slate-300 bg-gradient-to-b from-white via-slate-50 to-slate-200 shadow-[inset_0_1px_0_#fff]';

  return (
    <div
      style={flexStyle}
      className={`flex min-h-0 flex-col items-center justify-center rounded-md transition-all ${baseBg} ${
        isWin ? 'ring-2 ring-[#22D3EE] shadow-[0_0_14px_rgba(34,211,238,0.9)] scale-[1.03]' : ''
      }`}
    >
      <span
        className={`font-display leading-none font-black ${
          block.span >= 3 ? 'text-2xl' : block.span === 2 ? 'text-xl' : 'text-sm'
        } ${isRed ? 'text-[#DC2626]' : 'text-[#0F172A]'}`}
      >
        {label}
      </span>
      {sub && block.span >= 2 && (
        <span className="mt-0.5 text-[6px] font-black tracking-wide text-slate-700">
          {sub}
        </span>
      )}
    </div>
  );
}

export function MegaAceGamePage({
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

  const [betIdx, setBetIdx] = useState(2);
  const bet = BET_STEPS[betIdx] ?? 10;
  const [board, setBoard] = useState<MaBoard>(() => createMaBoard());
  const [winSet, setWinSet] = useState<Set<string>>(new Set());
  const [activeMult, setActiveMult] = useState(1);
  const [spinning, setSpinning] = useState(false);
  const [turbo, setTurbo] = useState(false);
  const [autoSpins, setAutoSpins] = useState(0);
  const [freeSpinsLeft, setFreeSpinsLeft] = useState(0);
  const [lastWin, setLastWin] = useState(0);
  const [statusMsg, setStatusMsg] = useState('9000 WAYS • সোনালি কার্ড মিললে WILD!');
  const [buyOpen, setBuyOpen] = useState(false);

  const spinningRef = useRef(false);
  const freeRef = useRef(0);
  useEffect(() => {
    freeRef.current = freeSpinsLeft;
  }, [freeSpinsLeft]);

  const executeSpin = async (opts?: { isBuyBonus?: boolean }) => {
    if (spinningRef.current) return;
    const isBuy = Boolean(opts?.isBuyBonus);
    const isFree = !isBuy && freeRef.current > 0;
    const cost = isBuy ? bet * MA_BUY_BONUS_FACTOR : isFree ? 0 : bet;

    if (cost > 0 && balanceRef.current < cost) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      setAutoSpins(0);
      return;
    }

    spinningRef.current = true;
    setSpinning(true);
    setWinSet(new Set());
    setLastWin(0);
    setActiveMult(isFree ? 2 : 1);
    if (isBuy) setBuyOpen(false);

    const outcome = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'mega-ace'),
      draw: () =>
        runMaSpin({
          bet,
          isFreeSpin: isFree,
          forceScatters: isBuy ? 3 : 0,
        }),
      isWin: (o) => o.totalWin > 0,
      maxAttempts: 40,
    });

    const stepDelay = turbo ? 220 : 500;
    const dropDelay = turbo ? 170 : 340;

    if (outcome.steps.length === 0) {
      setBoard(outcome.finalBoard);
      setStatusMsg(
        outcome.freeSpinsAwarded > 0
          ? `SCATTER ×${outcome.scatterCount}! +${outcome.freeSpinsAwarded} ফ্রি স্পিন!`
          : 'পরবর্তী স্পিনে আবার চেষ্টা করুন',
      );
      await sleep(turbo ? 120 : 240);
    } else {
      for (let i = 0; i < outcome.steps.length; i++) {
        const st = outcome.steps[i];
        setBoard(st.boardBefore);
        setActiveMult(st.multiplier);
        setWinSet(new Set(st.winningCards.map((c) => `${c.reel}:${c.index}`)));
        setStatusMsg(
          st.goldToWildCards.length > 0
            ? `×${st.multiplier} কম্বো • গোল্ড কার্ড → WILD!`
            : `EX ×${st.multiplier} • +${formatBdt(st.stepWin)}`,
        );
        await sleep(stepDelay);
        setWinSet(new Set());
        setBoard(st.boardAfter);
        await sleep(dropDelay);
      }
      setLastWin(outcome.totalWin);
      setStatusMsg(
        outcome.freeSpinsAwarded > 0
          ? `মোট জয় ${formatBdt(outcome.totalWin)} • +${outcome.freeSpinsAwarded} FS!`
          : `জয় ${formatBdt(outcome.totalWin)} (সর্বোচ্চ ×${outcome.peakMultiplier})`,
      );
    }

    if (isFree) {
      setFreeSpinsLeft((p) => Math.max(0, p - 1 + outcome.freeSpinsAwarded));
    } else if (outcome.freeSpinsAwarded > 0) {
      setFreeSpinsLeft((p) => p + outcome.freeSpinsAwarded);
    }

    if (cost > 0 || outcome.totalWin > 0) {
      await placeVirtualPlay({
        gameId: 'mega-ace',
        gameTitle: 'Mega Ace',
        selection: isBuy ? `Buy Bonus (Bet ${bet})` : isFree ? `Free Spin (Bet ${bet})` : `Spin (Bet ${bet})`,
        outcome:
          outcome.totalWin > 0
            ? `জয় ${formatBdt(outcome.totalWin)} (×${outcome.peakMultiplier})`
            : outcome.freeSpinsAwarded > 0
              ? `SCATTER +${outcome.freeSpinsAwarded} FS`
              : 'No Match',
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
        setAutoSpins((p) => Math.max(0, p - 1));
        void executeSpin();
      }, turbo ? 260 : 650);
      return () => window.clearTimeout(t);
    }
  }, [spinning, freeSpinsLeft, autoSpins, turbo]);

  const ladder = freeSpinsLeft > 0 ? [...MA_FREE_MULTIPLIERS] : [...MA_BASE_MULTIPLIERS];

  return (
    <div className="min-h-dvh bg-[#062C2B] text-white flex flex-col">
      {/* Teal Felt Table Top Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-teal-400/30 bg-[#052322]/95 px-3 py-2.5 backdrop-blur">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 active:scale-95"
          aria-label="Back"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>

        <div className="flex flex-col items-center">
          <span className="font-display text-sm font-black tracking-wide text-[#FDE047]">
            MEGA ACE
          </span>
          <span className="text-[10px] font-bold text-teal-200">9000 WAYS • JILI</span>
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

      <main className="mx-auto flex w-full max-w-[430px] flex-1 flex-col gap-2 px-2.5 pb-4 pt-2">
        {/* Hero Card Strip */}
        <div className="relative h-24 overflow-hidden rounded-2xl border border-amber-400/40 shadow-xl">
          <img
            src={MEGA_ACE_POSTER}
            alt="Mega Ace"
            className="h-full w-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#062C2B] via-transparent to-transparent" />
          <div className="absolute bottom-1.5 left-3 flex items-center gap-1.5 text-xs font-black text-amber-200 drop-shadow">
            <span>{freeSpinsLeft > 0 ? `FREE SPINS: ${freeSpinsLeft}` : 'GOLD CARD → JOKER WILD'}</span>
          </div>
          <button
            type="button"
            disabled={spinning || freeSpinsLeft > 0}
            onClick={() => setBuyOpen(true)}
            className="absolute right-2.5 top-2 rounded-xl border-2 border-[#FEF08A] bg-gradient-to-b from-[#EAB308] to-[#B45309] px-3 py-1 text-[11px] font-black text-[#422006] shadow-lg active:scale-95 disabled:opacity-50"
          >
            BUY BONUS
          </button>
        </div>

        {/* EX Multiplier Bar */}
        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-teal-400/30 bg-[#0A3D3B] px-2 py-1.5">
          <span className="rounded bg-cyan-400/20 px-2 py-0.5 text-[10px] font-black text-cyan-200">
            EX
          </span>
          {ladder.map((m) => (
            <span
              key={m}
              className={`rounded-lg px-2.5 py-0.5 text-xs font-black transition-all ${
                activeMult === m
                  ? 'scale-105 bg-gradient-to-r from-[#FDE047] to-[#F59E0B] text-[#052322] shadow-[0_0_12px_rgba(250,204,21,0.8)]'
                  : 'bg-white/10 text-teal-100'
              }`}
            >
              ×{m}
            </span>
          ))}
        </div>

        {/* Status Bar */}
        <div className="flex items-center justify-between rounded-xl border border-teal-400/25 bg-[#041F1E] px-3 py-1.5 text-xs">
          <span className="truncate font-bold text-teal-100">{statusMsg}</span>
          {lastWin > 0 && (
            <span className="ml-2 shrink-0 rounded bg-amber-400/20 px-2 py-0.5 font-black text-[#FDE047]">
              +{formatBdt(lastWin)}
            </span>
          )}
        </div>

        {/* 6-Reel Variable-Height Stacked Card Board */}
        <div className="rounded-2xl border-2 border-[#D97706] bg-gradient-to-b from-[#0C4A47] to-[#041F1E] p-1.5 shadow-[inset_0_0_24px_rgba(0,0,0,0.75)]">
          <div className="grid h-[310px] grid-cols-6 gap-1">
            {board.map((reelCol, reelIdx) => (
              <div key={reelIdx} className="flex h-full flex-col gap-1">
                {reelCol.map((block, idx) => (
                  <MaCardTile
                    key={block.id}
                    block={block}
                    isWin={winSet.has(`${reelIdx}:${idx}`)}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Controls */}
        <div className="mt-auto space-y-2 rounded-2xl border border-teal-400/30 bg-[#052423] p-2.5 shadow-xl">
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-black/35 px-3 py-1.5">
              <div className="text-[10px] font-bold uppercase text-teal-300">WIN</div>
              <div className="font-display text-sm font-black text-[#FDE047]">
                {formatBdt(lastWin)}
              </div>
            </div>
            <div className="rounded-xl bg-black/35 px-3 py-1.5">
              <div className="text-[10px] font-bold uppercase text-teal-300">Balance</div>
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
                <div className="text-[9px] text-teal-300">Bet</div>
                <div className="text-xs font-black">৳{bet}</div>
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
                    : 'border-white/15 bg-white/5 text-teal-200'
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
                    : 'border-white/15 bg-white/5 text-teal-200'
                }`}
              >
                <Repeat className="h-4 w-4" />
                {autoSpins > 0 ? `${autoSpins}` : 'AUTO'}
              </button>
            </div>
          </div>
        </div>
      </main>

      {buyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs rounded-2xl border-2 border-[#FDE047] bg-gradient-to-b from-[#0F766E] to-[#042F2E] p-5 text-center shadow-2xl">
            <h3 className="font-display text-lg font-black text-[#FDE047]">BUY BONUS</h3>
            <p className="mt-1 text-xs text-teal-100">
              ৩টি Golden Coin SCATTER — ফ্রি স্পিন ও EX ×2 ×4 ×6 ×10!
            </p>
            <div className="my-4 rounded-xl border border-amber-400/40 bg-black/35 py-3 font-display text-2xl font-black text-white">
              {formatBdt(bet * MA_BUY_BONUS_FACTOR)}
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setBuyOpen(false)}
                className="rounded-xl bg-white/15 py-2.5 text-sm font-bold text-white"
              >
                বাতিল
              </button>
              <button
                type="button"
                onClick={() => void executeSpin({ isBuyBonus: true })}
                className="rounded-xl bg-gradient-to-r from-[#FACC15] to-[#F59E0B] py-2.5 text-sm font-black text-[#052322]"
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
