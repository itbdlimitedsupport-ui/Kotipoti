import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  ChevronsUpDown,
  FileText,
  List,
  Play,
  Radio,
  ReceiptText,
  RefreshCw,
  Search,
  Star,
  Wallet,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import {
  buildCricketMarkets,
  createInitialCricketState,
  evaluateBallPick,
  formatOvers,
  simulateNextBall,
  type CricketMarketGroup,
  type CricketMarketOption,
} from '../../../utils/cricketMarkets';
import { formatBdt } from '../../../utils/kotipotiFormat';

export interface CricketMatchSummary {
  id: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  homeMultiplier: number;
  awayMultiplier: number;
  liveScore?: string;
}

interface CricketMarketsViewProps {
  match: CricketMatchSummary;
  onBack: () => void;
  onOpenWallet: () => void;
  onOpenHistory: () => void;
}

interface PendingBallPick {
  optionId: string;
  label: string;
  odds: number;
  stake: number;
  targetBallLabel: string;
}

const FILTER_TABS: { id: CricketMarketGroup; label: string }[] = [
  { id: 'all', label: 'All Markets' },
  { id: 'main', label: 'Main' },
  { id: 'overs', label: 'Overs' },
  { id: 'balls', label: 'Balls' },
  { id: 'boundaries', label: 'Boundaries' },
  { id: 'players', label: 'Players' },
];

const STAKE_CHIPS = [20, 50, 100, 200, 500];

export function CricketMarketsView({
  match,
  onBack,
  onOpenWallet,
  onOpenHistory,
}: CricketMarketsViewProps) {
  const { profile, refreshBalance, placeVirtualPlay, showToast } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;

  const seed = useMemo(
    () => match.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 11),
    [match.id],
  );

  const [liveState, setLiveState] = useState(() =>
    createInitialCricketState({ homeTeam: match.homeTeam, awayTeam: match.awayTeam, seed }),
  );
  const [group, setGroup] = useState<CricketMarketGroup>('all');
  const [showSearch, setShowSearch] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [collapsedIds, setCollapsedIds] = useState<Record<string, boolean>>({});
  const [favMarkets, setFavMarkets] = useState<Record<string, boolean>>({});
  const [selectedOption, setSelectedOption] = useState<CricketMarketOption | null>(null);
  const [slipOpen, setSlipOpen] = useState(false);
  const [stake, setStake] = useState(50);
  const [submitting, setSubmitting] = useState(false);
  const [autoFeed, setAutoFeed] = useState(false);
  const [pendingBallPick, setPendingBallPick] = useState<PendingBallPick | null>(null);
  const liveStateRef = useRef(liveState);
  liveStateRef.current = liveState;
  const pendingBallPickRef = useRef(pendingBallPick);
  pendingBallPickRef.current = pendingBallPick;

  const allMarkets = useMemo(
    () =>
      buildCricketMarkets({
        matchId: match.id,
        homeTeam: match.homeTeam,
        awayTeam: match.awayTeam,
        homeOdds: match.homeMultiplier,
        awayOdds: match.awayMultiplier,
        state: liveState,
      }),
    [match, liveState],
  );

  const visibleMarkets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allMarkets.filter((m) => {
      const groupOk = group === 'all' || m.group === group;
      const queryOk =
        !q ||
        m.title.toLowerCase().includes(q) ||
        m.options.some((o) => o.label.toLowerCase().includes(q));
      return groupOk && queryOk;
    });
  }, [allMarkets, group, searchQuery]);

  const anyExpanded = visibleMarkets.some((m) => !collapsedIds[m.id]);

  function toggleCollapseAll() {
    if (anyExpanded) {
      const next: Record<string, boolean> = {};
      allMarkets.forEach((m) => {
        next[m.id] = true;
      });
      setCollapsedIds(next);
    } else {
      setCollapsedIds({});
    }
  }

  function advanceBall() {
    const activePick = pendingBallPickRef.current;
    if (selectedOption?.group === 'balls' && !activePick) {
      setSelectedOption(null);
      setSlipOpen(false);
    }
    const res = simulateNextBall(liveStateRef.current);
    liveStateRef.current = res.nextState;
    setLiveState(res.nextState);

    if (activePick) {
      pendingBallPickRef.current = null;
      setPendingBallPick(null);
      const winAmt = evaluateBallPick(
        activePick.optionId,
        res.key,
        activePick.odds,
        activePick.stake,
      );
      void placeVirtualPlay({
        gameId: 'sports-pick',
        gameTitle: 'ক্রিকেট বল-বাই-বল',
        selection: `${match.homeTeam} (${activePick.targetBallLabel}: ${activePick.label})`,
        outcome: `ফলাফল: ${res.label} (${res.runs} রান${res.isWicket ? ', উইকেট' : ''})`,
        stake: activePick.stake,
        payout: winAmt,
        status: winAmt > 0 ? 'won' : 'lost',
      });
      showToast(
        winAmt > 0
          ? `বল ${res.label}! দারুণ পিক +${formatBdt(winAmt, false)}`
          : `বল ${res.label} — পরের বলে আবার চেষ্টা করুন`,
      );
    } else if (res.completedOverSummary) {
      showToast(
        `ওভার ${res.completedOverSummary.overNumber} শেষ: মোট ${res.completedOverSummary.totalRuns} রান`,
      );
    }
  }

  useEffect(() => {
    if (!autoFeed) return;
    const id = window.setInterval(() => {
      advanceBall();
    }, 4500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoFeed, pendingBallPick]);

  async function handleConfirmPick() {
    if (!selectedOption || submitting) return;

    if (selectedOption.group === 'balls') {
      if (pendingBallPick) {
        showToast('আগের বলের পিক এখনো নিষ্পত্তি হয়নি — "পরবর্তী বল" দিন।');
        return;
      }
      if (balance < stake) {
        showToast('পর্যাপ্ত ভার্চুয়াল ব্যালেন্স নেই! জমা পেজ থেকে রিকোয়েস্ট পাঠান।');
        return;
      }
      setPendingBallPick({
        optionId: selectedOption.id,
        label: selectedOption.label,
        odds: selectedOption.odds,
        stake,
        targetBallLabel: `Ov ${liveState.completedOvers}.${liveState.ballsInOver + 1}`,
      });
      setSlipOpen(false);
      setSelectedOption(null);
      showToast('পরবর্তী বলের পিক লক হয়েছে! "পরবর্তী বল" বা অটো চালু করুন।');
      return;
    }

    setSubmitting(true);
    const potential = Math.round(stake * selectedOption.odds);
    const res = await placeVirtualPlay({
      gameId: 'sports-pick',
      gameTitle: 'ক্রিকেট লাইভ মার্কেট',
      selection: `${match.homeTeam} vs ${match.awayTeam} — ${selectedOption.marketTitle}: ${selectedOption.label} (${selectedOption.odds.toFixed(2)}x)`,
      outcome: `সম্ভাব্য রিটার্ন: ${formatBdt(potential, false)} (অপেক্ষমাণ)`,
      stake,
      payout: 0,
      status: 'pending',
    });
    setSubmitting(false);
    if (!res.ok) return;

    showToast(`পিক নিশ্চিত! সম্ভাব্য রিটার্ন ${formatBdt(potential, false)}`);
    setSlipOpen(false);
    setSelectedOption(null);
  }

  return (
    <div className="min-h-screen bg-[#F2F4F7] pb-24 text-slate-900">
      {/* Dark Top Header inspired by Reference */}
      <header className="sticky top-0 z-30 flex h-12 items-center justify-between bg-[#1F242D] px-3 text-white shadow-md">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            aria-label="স্পোর্টস তালিকায় ফিরুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <span className="text-sm font-black tracking-tight text-white">
            কোটিপতি <span className="text-[#4ADE80]">লাইভ</span>
          </span>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-xs font-bold"
        >
          <RefreshCw className="h-3 w-3 text-[#4ADE80]" aria-hidden="true" />
          <span className="text-slate-300">Balance:</span>
          <span className="font-mono-num text-white">
            {balance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} BDT
          </span>
        </button>
      </header>

      {/* Stadium Hero Scorecard Banner */}
      <section className="relative mx-2.5 mt-2.5 overflow-hidden rounded-xl bg-[#161B22] text-white shadow-md">
        <img
          src={KOTIPOTI_ASSETS.cricketHero}
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="relative bg-gradient-to-b from-black/60 via-black/55 to-black/75 p-3">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-bold text-[#4ADE80]">
              {liveState.inning} · Ov {formatOvers(liveState.completedOvers, liveState.ballsInOver)}
            </span>
            <span className="font-bold text-slate-200">{match.league}</span>
          </div>

          <div className="divide-y divide-white/15 rounded-lg bg-black/35 px-3 py-1 backdrop-blur-[2px]">
            <div className="flex items-center justify-between py-2">
              <span className="truncate text-sm font-extrabold">🏏 {liveState.battingTeam}</span>
              <span className="font-mono-num text-sm font-black text-[#FDE68A]">
                {liveState.battingScore}/{liveState.battingWickets}
              </span>
            </div>
            <div className="flex items-center justify-between py-2">
              <span className="truncate text-sm font-semibold text-slate-200">
                {liveState.bowlingTeam}
              </span>
              <span className="font-mono-num text-sm font-bold text-slate-200">
                {liveState.bowlingScore}/{liveState.bowlingWickets}
              </span>
            </div>
          </div>

          {/* Live Over Ball Bubbles + Simulation Controls */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1">
              <span className="mr-1 text-[10px] font-bold text-slate-300">এই ওভার:</span>
              {liveState.overHistory.map((b, i) => (
                <span
                  key={i}
                  className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-black ${
                    b === 'W'
                      ? 'bg-rose-500 text-white'
                      : b === '6'
                        ? 'bg-purple-500 text-white'
                        : b === '4'
                          ? 'bg-emerald-500 text-white'
                          : 'bg-white/20 text-white'
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={advanceBall}
                className="inline-flex items-center gap-1 rounded-full bg-[#22C55E] px-2.5 py-1 text-[10px] font-extrabold text-[#052E16]"
              >
                <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                পরবর্তী বল
              </button>
              <button
                type="button"
                onClick={() => setAutoFeed((prev) => !prev)}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  autoFeed ? 'bg-rose-500 text-white' : 'bg-white/15 text-slate-100'
                }`}
              >
                {autoFeed ? 'অটো বন্ধ' : 'অটো বল'}
              </button>
            </div>
          </div>

          {pendingBallPick && (
            <div className="mt-2 rounded-lg border border-[#4ADE80]/50 bg-[#052E16]/80 px-2.5 py-1.5 text-[10px] font-bold text-[#86EFAC]">
              লকড পিক ({pendingBallPick.targetBallLabel}): {pendingBallPick.label} · {formatBdt(pendingBallPick.stake, false)} — নিষ্পত্তির জন্য “পরবর্তী বল” ট্যাপ করুন।
            </div>
          )}
        </div>
      </section>

      {/* Market Filter Chip Strip */}
      <div className="no-scrollbar mt-3 flex items-center gap-2 overflow-x-auto px-2.5 pb-1">
        <button
          type="button"
          onClick={() => setShowSearch((prev) => !prev)}
          aria-label="মার্কেট অনুসন্ধান"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-sm"
        >
          <Search className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={toggleCollapseAll}
          aria-label="সব মার্কেট খুলুন বা বন্ধ করুন"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 shadow-sm"
        >
          <ChevronsUpDown className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        {FILTER_TABS.map((t) => {
          const count =
            t.id === 'all' ? allMarkets.length : allMarkets.filter((m) => m.group === t.id).length;
          const active = group === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setGroup(t.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                active
                  ? 'bg-gradient-to-b from-[#4ADE80] to-[#22C55E] text-[#052E16] shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 shadow-sm'
              }`}
            >
              {t.label} <span className="font-mono-num ml-0.5 text-[11px]">{count}</span>
            </button>
          );
        })}
      </div>

      {showSearch && (
        <div className="px-2.5 pt-2">
          <div className="flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 shadow-sm">
            <Search className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="মার্কেট বা প্লেয়ার খুঁজুন..."
              className="w-full bg-transparent text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* White Accordion Market Cards */}
      <div className="mt-2.5 space-y-2.5 px-2.5">
        {visibleMarkets.map((market) => {
          const collapsed = !!collapsedIds[market.id];
          const isFav = !!favMarkets[market.id];
          return (
            <section
              key={market.id}
              className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
            >
              <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-3 py-2.5">
                <div className="flex min-w-0 items-center gap-2">
                  <button
                    type="button"
                    aria-label={`${market.title} পছন্দ টগল`}
                    onClick={() =>
                      setFavMarkets((prev) => ({ ...prev, [market.id]: !prev[market.id] }))
                    }
                    className="shrink-0 text-slate-400"
                  >
                    <Star
                      className={`h-4 w-4 ${isFav ? 'fill-amber-400 text-amber-500' : 'text-slate-400'}`}
                    />
                  </button>
                  <h2 className="truncate text-xs font-bold text-slate-800">{market.title}</h2>
                </div>
                <button
                  type="button"
                  aria-label={`${market.title} টগল করুন`}
                  aria-expanded={!collapsed}
                  onClick={() =>
                    setCollapsedIds((prev) => ({ ...prev, [market.id]: !prev[market.id] }))
                  }
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100"
                >
                  {collapsed ? (
                    <ChevronDown className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <ChevronUp className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>

              {!collapsed && (
                <div
                  className={`grid gap-2 p-2.5 ${
                    market.columns === 3 ? 'grid-cols-3' : 'grid-cols-2'
                  }`}
                >
                  {market.options.map((opt) => {
                    const active = selectedOption?.id === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSelectedOption(active ? null : opt);
                          if (!active) setSlipOpen(true);
                        }}
                        className={`flex min-h-[40px] items-center justify-between gap-1.5 rounded-lg px-2.5 py-2 text-left text-xs transition-all ${
                          active
                            ? 'bg-gradient-to-b from-[#4ADE80] to-[#22C55E] font-extrabold text-[#052E16] shadow-sm'
                            : 'bg-[#F1F5F9] font-semibold text-slate-800 hover:bg-[#E2E8F0]'
                        }`}
                      >
                        <span className="min-w-0 truncate">{opt.label}</span>
                        <span className="font-mono-num shrink-0 text-xs font-extrabold">
                          {opt.odds.toFixed(2)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}

        <p className="py-1 text-center text-[10px] text-slate-500">
          সিমুলেটেড ওভার/বল মার্কেট — শুধু ভার্চুয়াল পয়েন্টস, কোনো আসল অর্থ নয়।
        </p>
      </div>

      {/* Floating Bet Slip Bottom Sheet */}
      {slipOpen && selectedOption && (
        <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/45">
          <div className="w-full max-w-[480px] rounded-t-3xl bg-white p-4 pb-6 text-slate-900 shadow-2xl">
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold text-emerald-700">{selectedOption.marketTitle}</p>
                <p className="text-sm font-black text-slate-900">
                  {selectedOption.label}{' '}
                  <span className="font-mono-num text-emerald-600">
                    @ {selectedOption.odds.toFixed(2)}
                  </span>
                </p>
              </div>
              <button
                type="button"
                aria-label="পিক স্লিপ বন্ধ করুন"
                onClick={() => setSlipOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {STAKE_CHIPS.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setStake(amt)}
                  className={`font-mono-num rounded-full border px-3 py-1.5 text-xs font-extrabold ${
                    stake === amt
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-700'
                  }`}
                >
                  ৳{amt}
                </button>
              ))}
            </div>

            <div className="mb-3 flex items-center justify-between rounded-xl bg-slate-100 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-600">সম্ভাব্য ভার্চুয়াল রিটার্ন</span>
              <span className="font-mono-num text-sm font-black text-emerald-700">
                {formatBdt(Math.round(stake * selectedOption.odds), false)}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleConfirmPick()}
              className="flex min-h-[46px] w-full items-center justify-center rounded-full bg-gradient-to-b from-[#4ADE80] to-[#16A34A] text-sm font-black text-white shadow-md disabled:opacity-60"
            >
              পিক নিশ্চিত করুন ({formatBdt(stake, false)})
            </button>
          </div>
        </div>
      )}

      {/* Bottom Sticky 5-Tab Bar matching Screenshot */}
      <nav
        aria-label="ক্রিকেট মার্কেট নেভিগেশন"
        className="fixed bottom-0 left-1/2 z-30 grid h-16 w-full max-w-[480px] -translate-x-1/2 grid-cols-5 items-center border-t border-slate-200 bg-white px-1 text-[10px] font-bold text-slate-600 shadow-[0_-4px_16px_rgba(0,0,0,0.06)]"
      >
        <button type="button" onClick={onBack} className="flex flex-col items-center gap-1 py-1">
          <List className="h-4 w-4" aria-hidden="true" />
          <span>Sports</span>
        </button>
        <button
          type="button"
          onClick={() => setGroup('balls')}
          className={`flex flex-col items-center gap-1 py-1 ${group === 'balls' ? 'text-emerald-600' : ''}`}
        >
          <Radio className="h-4 w-4" aria-hidden="true" />
          <span>Live Ball</span>
        </button>
        <button
          type="button"
          onClick={() => {
            if (selectedOption) setSlipOpen(true);
            else showToast('যেকোনো একটি মার্কেট অপশন নির্বাচন করুন।');
          }}
          className="relative flex flex-col items-center gap-1 py-1 text-slate-900"
        >
          <ReceiptText className="h-4 w-4" aria-hidden="true" />
          <span>Bet Slip</span>
          {(selectedOption || pendingBallPick) && (
            <span className="absolute right-4 top-0 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[9px] font-black text-white">
              1
            </span>
          )}
        </button>
        <button type="button" onClick={onOpenHistory} className="flex flex-col items-center gap-1 py-1">
          <FileText className="h-4 w-4" aria-hidden="true" />
          <span>My Bets</span>
        </button>
        <button type="button" onClick={onOpenWallet} className="flex flex-col items-center gap-1 py-1">
          <Wallet className="h-4 w-4" aria-hidden="true" />
          <span>Wallet</span>
        </button>
      </nav>
    </div>
  );
}
