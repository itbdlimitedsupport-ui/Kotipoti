import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, Minus, Plus, RefreshCw } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { formatBdt } from '../../../utils/kotipotiFormat';
import {
  generateControlledCrashPoint,
  nextCrashMultiplierTick,
  resolveEffectiveWinRate,
} from '../../../utils/gameWinRate';

type CrashPhase = 'waiting' | 'flying' | 'crashed';

interface CrashPanelState {
  mode: 'manual' | 'auto';
  stake: number;
  autoCashout: number;
  queued: boolean; // Waiting for upcoming round takeoff
  active: boolean; // Actively flying in current round
  cashedOutAt: number | null;
}

const QUICK_STAKES = [100, 200, 500, 1000];
const WAITING_SECONDS = 5;
const CRASH_PAUSE_MS = 2600;

function multiplierColor(val: number): string {
  if (val >= 10) return 'text-[#F472B6] bg-[#3B122B] border-[#F472B6]/35';
  if (val >= 2) return 'text-[#C084FC] bg-[#24133F] border-[#C084FC]/35';
  return 'text-[#38BDF8] bg-[#0D2238] border-[#38BDF8]/35';
}

export function CrashGamePage({
  theme = 'classic',
  onBackHome,
  onOpenWallet,
}: {
  theme?: 'classic' | 'vip-blue';
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const isVipBlue = theme === 'vip-blue';
  const gameId = isVipBlue ? 'vip-aviator' : 'crash';
  const gameTitle = isVipBlue ? 'VIP Aviator (নীল)' : 'স্কাই ক্রাশ';
  const accentHex = isVipBlue ? '#3B82F6' : '#E50539';
  const accentLight = isVipBlue ? '#60A5FA' : '#FF3B66';
  const accentDark = isVipBlue ? '#1D4ED8' : '#B9042E';
  const { profile, appSettings, playHistory, placeVirtualPlay, refreshBalance, showToast } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;

  const [phase, setPhase] = useState<CrashPhase>('waiting');
  const [countdown, setCountdown] = useState<number>(WAITING_SECONDS);
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [crashPoint, setCrashPoint] = useState<number>(1.0);
  const [roundNumber, setRoundNumber] = useState<number>(1);
  const [roundHistory, setRoundHistory] = useState<number[]>([]);
  const [ledgerTab, setLedgerTab] = useState<'mine' | 'history'>('history');

  const [panel1, setPanel1] = useState<CrashPanelState>({
    mode: 'manual',
    stake: 100,
    autoCashout: 2.0,
    queued: false,
    active: false,
    cashedOutAt: null,
  });
  const [panel2, setPanel2] = useState<CrashPanelState>({
    mode: 'manual',
    stake: 200,
    autoCashout: 3.0,
    queued: false,
    active: false,
    cashedOutAt: null,
  });

  const panel1Ref = useRef(panel1);
  const panel2Ref = useRef(panel2);
  panel1Ref.current = panel1;
  panel2Ref.current = panel2;

  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const placeVirtualPlayRef = useRef(placeVirtualPlay);
  placeVirtualPlayRef.current = placeVirtualPlay;
  const showToastRef = useRef(showToast);
  showToastRef.current = showToast;
  const appSettingsRef = useRef(appSettings);
  appSettingsRef.current = appSettings;

  const settlePanelCashout = useCallback((slot: 1 | 2, mult: number) => {
    const p = slot === 1 ? panel1Ref.current : panel2Ref.current;
    if (!p.active || p.cashedOutAt !== null) return;
    const payout = Math.round(p.stake * mult);
    const updater = (prev: CrashPanelState): CrashPanelState => ({
      ...prev,
      active: false,
      cashedOutAt: mult,
    });
    if (slot === 1) setPanel1(updater);
    else setPanel2(updater);

    void placeVirtualPlayRef.current({
      gameId,
      gameTitle,
      selection: `প্যানেল ${slot}: ক্যাশ আউট ${mult.toFixed(2)}x`,
      outcome: `সফল (${mult.toFixed(2)}x)`,
      stake: p.stake,
      payout,
      status: 'won',
    });
    showToastRef.current(`প্যানেল ${slot} ক্যাশ আউট! +${formatBdt(payout, false)}`);
  }, [gameId, gameTitle]);

  // Automatic Continuous Round Loop: waiting (5s) -> flying -> crashed (2.6s) -> waiting ...
  useEffect(() => {
    let flightInterval: number | null = null;
    let countdownInterval: number | null = null;
    let pauseTimeout: number | null = null;
    let cancelled = false;

    const runWaitingPhase = () => {
      if (cancelled) return;
      setPhase('waiting');
      setMultiplier(1.0);
      setCountdown(WAITING_SECONDS);

      let left = WAITING_SECONDS;
      countdownInterval = window.setInterval(() => {
        if (cancelled) return;
        left = Number((left - 0.1).toFixed(1));
        if (left <= 0) {
          if (countdownInterval) window.clearInterval(countdownInterval);
          runFlightPhase();
        } else {
          setCountdown(left);
        }
      }, 100);
    };

    const runFlightPhase = () => {
      if (cancelled) return;

      // Promote queued bets into active flight if balance covers stake
      const p1 = panel1Ref.current;
      const p2 = panel2Ref.current;
      if (p1.queued) {
        if (balanceRef.current >= p1.stake) {
          setPanel1((prev) => ({ ...prev, queued: false, active: true, cashedOutAt: null }));
        } else {
          setPanel1((prev) => ({ ...prev, queued: false, active: false }));
          showToastRef.current('প্যানেল ১: পর্যাপ্ত ব্যালেন্স নেই!');
        }
      }
      if (p2.queued) {
        if (balanceRef.current >= p2.stake) {
          setPanel2((prev) => ({ ...prev, queued: false, active: true, cashedOutAt: null }));
        } else {
          setPanel2((prev) => ({ ...prev, queued: false, active: false }));
          showToastRef.current('প্যানেল ২: পর্যাপ্ত ব্যালেন্স নেই!');
        }
      }

      const winRatePct = resolveEffectiveWinRate(appSettingsRef.current, gameId);
      const target = generateControlledCrashPoint({
        winRatePct,
        maxMultiplier: appSettingsRef.current.crashMaxMultiplier,
      });
      setCrashPoint(target);
      setMultiplier(1.0);
      setPhase('flying');

      let cur = 1.0;
      flightInterval = window.setInterval(() => {
        if (cancelled) return;
        cur = nextCrashMultiplierTick(cur);

        // Handle Auto Cashout during flight
        if (
          panel1Ref.current.active &&
          panel1Ref.current.mode === 'auto' &&
          cur >= panel1Ref.current.autoCashout &&
          cur < target
        ) {
          settlePanelCashout(1, panel1Ref.current.autoCashout);
        }
        if (
          panel2Ref.current.active &&
          panel2Ref.current.mode === 'auto' &&
          cur >= panel2Ref.current.autoCashout &&
          cur < target
        ) {
          settlePanelCashout(2, panel2Ref.current.autoCashout);
        }

        if (cur >= target) {
          if (flightInterval) window.clearInterval(flightInterval);
          setMultiplier(target);
          setPhase('crashed');
          setRoundHistory((prev) => [target, ...prev].slice(0, 16));
          setRoundNumber((n) => n + 1);

          // Settle active un-cashed bets as lost
          if (panel1Ref.current.active) {
            const st = panel1Ref.current.stake;
            setPanel1((prev) => ({ ...prev, active: false, cashedOutAt: null }));
            void placeVirtualPlayRef.current({
              gameId,
              gameTitle,
              selection: `প্যানেল ১ (${formatBdt(st, false)})`,
              outcome: `ক্রাশ ${target.toFixed(2)}x`,
              stake: st,
              payout: 0,
              status: 'lost',
            });
          }
          if (panel2Ref.current.active) {
            const st = panel2Ref.current.stake;
            setPanel2((prev) => ({ ...prev, active: false, cashedOutAt: null }));
            void placeVirtualPlayRef.current({
              gameId,
              gameTitle,
              selection: `প্যানেল ২ (${formatBdt(st, false)})`,
              outcome: `ক্রাশ ${target.toFixed(2)}x`,
              stake: st,
              payout: 0,
              status: 'lost',
            });
          }

          pauseTimeout = window.setTimeout(() => {
            if (!cancelled) runWaitingPhase();
          }, CRASH_PAUSE_MS);
        } else {
          setMultiplier(cur);
        }
      }, 85);
    };

    runWaitingPhase();

    return () => {
      cancelled = true;
      if (flightInterval) window.clearInterval(flightInterval);
      if (countdownInterval) window.clearInterval(countdownInterval);
      if (pauseTimeout) window.clearTimeout(pauseTimeout);
    };
  }, [settlePanelCashout, gameId, gameTitle]);

  function handleQueueOrCancel(slot: 1 | 2) {
    const p = slot === 1 ? panel1 : panel2;
    const setter = slot === 1 ? setPanel1 : setPanel2;

    if (p.queued) {
      setter((prev) => ({ ...prev, queued: false }));
      showToast(`প্যানেল ${slot} বাতিল করা হয়েছে`);
      return;
    }

    if (balance < p.stake) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! জমা পেজ থেকে রিকোয়েস্ট পাঠান।');
      return;
    }

    setter((prev) => ({ ...prev, queued: true, cashedOutAt: null }));
    showToast(
      phase === 'waiting'
        ? `প্যানেল ${slot} প্রস্তুত — টেক-অফের সাথে শুরু হবে!`
        : `প্যানেল ${slot} পরবর্তী রাউন্ডের জন্য কিউ হয়েছে!`,
    );
  }

  // Normalized curve geometry for the radar stage
  const progress = Math.min(1, (multiplier - 1) / 4.2);
  const startX = 16;
  const startY = 176;
  const endX = startX + progress * 250;
  const endY = startY - Math.pow(progress, 0.82) * 132;
  const ctrlX = startX + (endX - startX) * 0.56;
  const pathD = `M ${startX} ${startY} Q ${ctrlX} ${startY - 6} ${endX} ${endY}`;
  const areaD = `${pathD} L ${endX} ${startY} Z`;

  const myCrashRows = playHistory.filter((h) => h.gameId === gameId).slice(0, 12);
  const waitPercent = Math.max(0, Math.min(100, (countdown / WAITING_SECONDS) * 100));

  return (
    <div className={`min-h-screen pb-10 text-slate-100 ${isVipBlue ? 'bg-[#040B1C]' : 'bg-[#0E0E11]'}`}>
      {/* Compact Top Bar */}
      <header
        className={`sticky top-0 z-20 flex h-12 items-center justify-between border-b px-3 ${
          isVipBlue ? 'border-sky-400/20 bg-[#0A1938]' : 'border-white/10 bg-[#1B1C1F]'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="হোমে ফিরুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-slate-100 hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <div>
            <span
              className={`text-lg font-black italic leading-none tracking-tight ${
                isVipBlue ? 'text-[#38BDF8]' : 'text-[#E50539]'
              }`}
            >
              {isVipBlue ? 'VIP Aviator' : 'SkyCrash'}
            </span>
            <p className="text-[9px] font-bold text-slate-300">
              {isVipBlue ? `ব্লু এডিশন · রাউন্ড #${roundNumber}` : `অটো রাউন্ড #${roundNumber}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#121316] px-3 py-1 text-xs font-extrabold"
        >
          <span className="font-mono-num text-[#28C76F]">
            {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </span>
          <span className="text-[10px] font-semibold text-slate-400">BDT</span>
          <RefreshCw className="h-3 w-3 text-slate-400" aria-hidden="true" />
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-2.5 px-2.5 pt-2.5">
        {/* Recent Multipliers Ribbon */}
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {roundHistory.length === 0 ? (
            <span className="rounded-full border border-white/10 bg-[#1B1C1F] px-3 py-1 text-[10px] text-slate-400">
              রাউন্ড অটো চলছে — ক্রাশ মাল্টিপ্লায়ার এখানে যুক্ত হবে
            </span>
          ) : (
            roundHistory.map((m, i) => (
              <span
                key={`${i}-${m}`}
                className={`font-mono-num shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${multiplierColor(m)}`}
              >
                {m.toFixed(2)}x
              </span>
            ))
          )}
        </div>

        {/* Low balance compact bar */}
        {balance <= 0 && (
          <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-100">
            <span>বাজি ধরতে ভার্চুয়াল ব্যালেন্স প্রয়োজন।</span>
            <button
              type="button"
              onClick={onOpenWallet}
              className="rounded-full bg-[#28A745] px-3 py-1 text-[10px] font-bold text-white"
            >
              জমা দিন
            </button>
          </div>
        )}

        {/* Iconic Sunburst Flight Canvas */}
        <section
          data-phase={phase}
          className={`relative h-[220px] overflow-hidden rounded-2xl border ${
            isVipBlue ? 'border-sky-400/35 bg-[#06122E]' : 'border-white/10 bg-[#0A0A0C]'
          }`}
        >
          <div
            className="pointer-events-none absolute -bottom-24 -left-24 h-[520px] w-[520px] opacity-40"
            style={{
              background: isVipBlue
                ? 'repeating-conic-gradient(from 0deg, #0F2D6B 0deg 9deg, #06122E 9deg 18deg)'
                : 'repeating-conic-gradient(from 0deg, #1F2024 0deg 9deg, #0A0A0C 9deg 18deg)',
            }}
          />

          <div
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              background: isVipBlue
                ? 'radial-gradient(circle at 30% 80%, rgba(56,189,248,0.35), transparent 65%)'
                : 'radial-gradient(circle at 30% 80%, rgba(229,5,57,0.28), transparent 65%)',
            }}
          />

          <svg viewBox="0 0 300 190" className="relative h-full w-full">
            <defs>
              <linearGradient id={isVipBlue ? 'vipBlueArea' : 'aviatorArea'} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={accentHex} stopOpacity="0.65" />
                <stop offset="100%" stopColor={accentHex} stopOpacity="0.06" />
              </linearGradient>
            </defs>

            <line x1="16" y1="176" x2="292" y2="176" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
            <line x1="16" y1="14" x2="16" y2="176" stroke="rgba(255,255,255,0.16)" strokeWidth="1" />

            {phase === 'flying' && (
              <>
                <path d={areaD} fill={`url(#${isVipBlue ? 'vipBlueArea' : 'aviatorArea'})`} />
                <path
                  d={pathD}
                  fill="none"
                  stroke={accentHex}
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
              </>
            )}

            {phase === 'flying' && (
              <g transform={`translate(${endX - 18}, ${endY - 16}) rotate(-18)`}>
                <path d="M2 16 L18 12 L34 15 L20 20 Z" fill={accentHex} />
                <path d="M12 13 L18 4 L22 13 Z" fill={accentLight} />
                <path d="M4 17 L0 10 L8 14 Z" fill={accentDark} />
                <circle cx="35" cy="15" r="2.2" fill="#FDE68A" />
                <line x1="35" y1="7" x2="35" y2="23" stroke="rgba(255,255,255,0.65)" strokeWidth="1.4" />
              </g>
            )}
          </svg>

          {/* Center Readout Overlay */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6">
            {phase === 'crashed' ? (
              <>
                <p className={`text-xs font-extrabold uppercase tracking-[0.2em] ${isVipBlue ? 'text-sky-300' : 'text-rose-400'}`}>
                  FLEW AWAY!
                </p>
                <p className={`font-mono-num text-5xl font-black drop-shadow-lg ${isVipBlue ? 'text-[#38BDF8]' : 'text-[#E50539]'}`}>
                  {crashPoint.toFixed(2)}x
                </p>
                <p className="mt-1 text-[10px] font-bold text-slate-300">
                  পরবর্তী রাউন্ড শুরু হচ্ছে...
                </p>
              </>
            ) : phase === 'flying' ? (
              <p className="font-mono-num text-5xl font-black text-white drop-shadow-[0_2px_16px_rgba(0,0,0,0.8)]">
                {multiplier.toFixed(2)}x
              </p>
            ) : (
              <div className="w-full max-w-[240px] space-y-2.5 text-center">
                <p className="text-xs font-extrabold uppercase tracking-wider text-[#FDE68A]">
                  পরবর্তী রাউন্ড শুরু: <span className="font-mono-num">{Math.ceil(countdown)}s</span>
                </p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/15">
                  <div
                    className={`h-full rounded-full transition-[width] duration-100 ${
                      isVipBlue
                        ? 'bg-gradient-to-r from-[#2563EB] to-[#38BDF8]'
                        : 'bg-gradient-to-r from-[#E50539] to-[#F59E0B]'
                    }`}
                    style={{ width: `${waitPercent}%` }}
                  />
                </div>
                <p className="text-[10px] font-semibold text-slate-300">
                  {isVipBlue ? 'VIP নীল জেট প্রস্তুত — এখনই পিক কিউ করুন' : 'অটো লুপ চালু — এখনই পিক কিউ করুন'}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Dual Independent Bet Panels */}
        <BetControlPanel
          slot={1}
          state={panel1}
          phase={phase}
          multiplier={multiplier}
          onChange={setPanel1}
          onBetOrCancel={() => handleQueueOrCancel(1)}
          onCashout={() => settlePanelCashout(1, multiplier)}
        />

        <BetControlPanel
          slot={2}
          state={panel2}
          phase={phase}
          multiplier={multiplier}
          onChange={setPanel2}
          onBetOrCancel={() => handleQueueOrCancel(2)}
          onCashout={() => settlePanelCashout(2, multiplier)}
        />

        {/* Bottom Tabbed History Strip */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-[#1B1C1F]">
          <div className="grid grid-cols-2 border-b border-white/10 p-1">
            <button
              type="button"
              onClick={() => setLedgerTab('history')}
              className={`rounded-xl py-1.5 text-xs font-bold transition-colors ${
                ledgerTab === 'history' ? 'bg-[#2C2D32] text-white' : 'text-slate-400'
              }`}
            >
              পূর্বের ক্রাশ ({roundHistory.length})
            </button>
            <button
              type="button"
              onClick={() => setLedgerTab('mine')}
              className={`rounded-xl py-1.5 text-xs font-bold transition-colors ${
                ledgerTab === 'mine' ? 'bg-[#2C2D32] text-white' : 'text-slate-400'
              }`}
            >
              আমার রাউন্ড ({myCrashRows.length})
            </button>
          </div>

          <div className="max-h-48 divide-y divide-white/5 overflow-y-auto p-2 text-[11px]">
            {ledgerTab === 'mine' ? (
              myCrashRows.length === 0 ? (
                <p className="py-6 text-center text-slate-400">এখনো কোনো রাউন্ড খেলা হয়নি।</p>
              ) : (
                myCrashRows.map((r) => (
                  <div key={r.id} className="flex items-center justify-between px-2 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-white">{r.selection}</p>
                      <p className="truncate text-[10px] text-slate-400">{r.outcome}</p>
                    </div>
                    <span
                      className={`font-mono-num shrink-0 font-bold ${
                        r.status === 'won' ? 'text-[#28C76F]' : 'text-rose-400'
                      }`}
                    >
                      {r.status === 'won' ? `+${formatBdt(r.payout, false)}` : `-${formatBdt(r.stake, false)}`}
                    </span>
                  </div>
                ))
              )
            ) : roundHistory.length === 0 ? (
              <p className="py-6 text-center text-slate-400">প্রথম রাউন্ড চলছে — কিছুক্ষণের মধ্যে ক্রাশ তালিকা আসবে।</p>
            ) : (
              <div className="flex flex-wrap gap-1.5 p-2">
                {roundHistory.map((m, idx) => (
                  <span
                    key={`${idx}-${m}`}
                    className={`font-mono-num rounded-full border px-2.5 py-1 text-xs font-bold ${multiplierColor(m)}`}
                  >
                    {m.toFixed(2)}x
                  </span>
                ))}
              </div>
            )}
          </div>
        </section>

        <p className="text-center text-[10px] text-slate-500">
          অটো-লুপিং CSPRNG ক্রাশ সিমুলেটর — কোনো বাস্তব অর্থ লেনদেন হয় না।
        </p>
      </div>
    </div>
  );
}

function BetControlPanel({
  slot,
  state,
  phase,
  multiplier,
  onChange,
  onBetOrCancel,
  onCashout,
}: {
  slot: 1 | 2;
  state: CrashPanelState;
  phase: CrashPhase;
  multiplier: number;
  onChange: React.Dispatch<React.SetStateAction<CrashPanelState>>;
  onBetOrCancel: () => void;
  onCashout: () => void;
}) {
  const canCashout = phase === 'flying' && state.active && state.cashedOutAt === null;
  const lockedInput = state.active || state.queued;

  return (
    <section className="space-y-2.5 rounded-2xl border border-white/10 bg-[#1B1C1F] p-3">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-bold text-slate-400">প্যানেল {slot}</span>
        <div className="inline-flex rounded-full bg-[#0F1013] p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, mode: 'manual' }))}
            className={`rounded-full px-4 py-1 transition-colors ${
              state.mode === 'manual' ? 'bg-[#2C2D32] text-white' : 'text-slate-400'
            }`}
          >
            খেলা
          </button>
          <button
            type="button"
            onClick={() => onChange((prev) => ({ ...prev, mode: 'auto' }))}
            className={`rounded-full px-4 py-1 transition-colors ${
              state.mode === 'auto' ? 'bg-[#2C2D32] text-white' : 'text-slate-400'
            }`}
          >
            অটো
          </button>
        </div>
        {state.mode === 'auto' ? (
          <div className="flex items-center gap-1 text-[10px] text-slate-300">
            <span>টার্গেট</span>
            <input
              type="number"
              step="0.1"
              min="1.1"
              max="15"
              value={state.autoCashout}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  autoCashout: Math.max(1.1, Math.min(15, Number(e.target.value) || 2)),
                }))
              }
              className="font-mono-num w-14 rounded-lg border border-white/15 bg-[#0F1013] px-1.5 py-0.5 text-center text-[11px] font-bold text-[#FDE68A]"
            />
            <span>x</span>
          </div>
        ) : (
          <span className="w-12" />
        )}
      </div>

      <div className="grid grid-cols-[1fr_1.15fr] gap-2.5">
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-full border border-white/10 bg-[#0F1013] px-2 py-1">
            <button
              type="button"
              disabled={lockedInput}
              onClick={() =>
                onChange((prev) => ({ ...prev, stake: Math.max(10, prev.stake - 10) }))
              }
              aria-label="পরিমাণ কমান"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2C2D32] text-slate-200 disabled:opacity-40"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <input
              type="number"
              disabled={lockedInput}
              min={10}
              value={state.stake}
              onChange={(e) =>
                onChange((prev) => ({
                  ...prev,
                  stake: Math.max(10, Number(e.target.value) || 10),
                }))
              }
              className="font-mono-num w-16 bg-transparent text-center text-sm font-extrabold text-white focus:outline-none"
            />
            <button
              type="button"
              disabled={lockedInput}
              onClick={() => onChange((prev) => ({ ...prev, stake: prev.stake + 10 }))}
              aria-label="পরিমাণ বাড়ান"
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#2C2D32] text-slate-200 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            {QUICK_STAKES.map((amt) => (
              <button
                key={amt}
                type="button"
                disabled={lockedInput}
                onClick={() => onChange((prev) => ({ ...prev, stake: amt }))}
                className={`font-mono-num rounded-full py-1 text-[11px] font-bold transition-colors disabled:opacity-40 ${
                  state.stake === amt
                    ? 'bg-[#36383E] text-[#FDE68A]'
                    : 'bg-[#121316] text-slate-300 hover:bg-[#27282D]'
                }`}
              >
                {amt.toLocaleString('en-IN')}
              </button>
            ))}
          </div>
        </div>

        {canCashout ? (
          <button
            type="button"
            onClick={onCashout}
            className="flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 border-[#FDE68A] bg-gradient-to-b from-[#F59E0B] to-[#D97706] px-2 text-center shadow-[0_0_24px_rgba(245,158,11,0.4)] transition-transform active:scale-[0.98]"
          >
            <span className="text-sm font-extrabold uppercase tracking-wide text-[#090B16]">
              ক্যাশ আউট
            </span>
            <span className="font-mono-num text-lg font-black text-[#090B16]">
              {Math.round(state.stake * multiplier).toLocaleString('en-IN')} BDT
            </span>
          </button>
        ) : state.queued ? (
          <button
            type="button"
            onClick={onBetOrCancel}
            className="flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 border-rose-400/80 bg-gradient-to-b from-[#E11D48] to-[#BE123C] px-2 text-center shadow-[0_0_20px_rgba(225,29,72,0.3)] transition-transform active:scale-[0.98]"
          >
            <span className="text-sm font-extrabold text-white">বাতিল করুন</span>
            <span className="text-[10px] font-bold text-rose-100">পরবর্তী রাউন্ডের অপেক্ষায়</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onBetOrCancel}
            className="flex min-h-[82px] flex-col items-center justify-center rounded-2xl border-2 border-[#4ADE80]/80 bg-gradient-to-b from-[#28C76F] to-[#16A34A] px-2 text-center shadow-[0_0_20px_rgba(40,199,111,0.3)] transition-transform active:scale-[0.98]"
          >
            <span className="text-sm font-extrabold text-white">
              {phase === 'waiting' ? 'খেলুন' : 'পরের রাউন্ড'}
            </span>
            <span className="font-mono-num text-lg font-black text-white">
              {state.stake.toLocaleString('en-IN')}.00 <span className="text-xs font-bold">BDT</span>
            </span>
          </button>
        )}
      </div>
    </section>
  );
}
