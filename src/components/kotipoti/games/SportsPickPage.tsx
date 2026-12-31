import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  List,
  Lock,
  Radio,
  ReceiptText,
  RefreshCw,
  ScrollText,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import type { SportsType } from '../../../firebase/kotipotiSync';
import type { Match } from '../../../types/sports';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { parseCustomMarketsJson, type AdminCustomMarket } from '../../../utils/sportsAdminMarkets';
import type { CricketMatchSummary } from './CricketMarketsView';
import { ChipSelector, GameHistoryList } from './GamePageShell';

interface AdminMatchCard {
  id: string;
  sport: SportsType;
  league: string;
  homeTeam: string;
  awayTeam: string;
  kickoffText: string;
  liveScore?: string;
  note?: string;
  homeMultiplier: number;
  drawMultiplier: number;
  awayMultiplier: number;
  status: 'open' | 'closed' | 'settled';
  winner: '' | 'home' | 'draw' | 'away';
  customMarkets: AdminCustomMarket[];
}

interface SelectedPick {
  match: AdminMatchCard;
  key: string;
  marketTitle: string;
  label: string;
  multiplier: number;
}

interface SportsPickPageProps {
  initialSport?: 'all' | SportsType;
  apiMatches: Match[];
  apiSourceLabel: string;
  onBackHome: () => void;
  onOpenWallet: () => void;
  onOpenTelemetry: () => void;
  onOpenCricketMarkets?: (match: CricketMatchSummary) => void;
}

const SPORT_LABELS: Record<SportsType, string> = {
  cricket: 'ক্রিকেট',
  football: 'ফুটবল',
  basketball: 'বাস্কেটবল',
  'table-tennis': 'টেবিল টেনিস',
  'ice-hockey': 'আইস হকি',
};

const SPORT_LIST: { id: 'all' | SportsType; label: string }[] = [
  { id: 'all', label: 'সব' },
  { id: 'cricket', label: 'ক্রিকেট' },
  { id: 'football', label: 'ফুটবল' },
  { id: 'basketball', label: 'বাস্কেটবল' },
  { id: 'table-tennis', label: 'টেবিল টেনিস' },
  { id: 'ice-hockey', label: 'আইস হকি' },
];

export function SportsPickPage({
  initialSport = 'all',
  onBackHome,
  onOpenWallet,
  onOpenTelemetry,
  onOpenCricketMarkets,
}: SportsPickPageProps) {
  const { profile, sportsMatches, autoSportsLoading, refreshAutoSports, placeVirtualPlay, showToast, refreshBalance } = useKotipoti();
  const [sportTab, setSportTab] = useState<'all' | SportsType>(initialSport);
  const [phaseFilter, setPhaseFilter] = useState<'all' | 'live' | 'upcoming' | 'settled'>('all');
  const [groupMode, setGroupMode] = useState<'league' | 'time'>('league');
  const [bottomTab, setBottomTab] = useState<'sports' | 'live' | 'betslip' | 'mybets' | 'account'>('sports');
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [collapsedLeagues, setCollapsedLeagues] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<SelectedPick | null>(null);
  const [stake, setStake] = useState(50);
  const [submitting, setSubmitting] = useState(false);

  const balance = profile?.demoBalance ?? 0;

  // Combined Admin-controlled matches + live daily auto-synced sports API matches
  const allCards = useMemo<AdminMatchCard[]>(
    () =>
      sportsMatches.map((m) => ({
        id: m.id,
        sport: m.sport,
        league: m.league || SPORT_LABELS[m.sport] || 'Sports',
        homeTeam: m.homeTeam,
        awayTeam: m.awayTeam,
        kickoffText: m.kickoffText || 'শীঘ্রই শুরু',
        liveScore: m.liveScore || undefined,
        note: m.note || undefined,
        homeMultiplier: m.homeMultiplier,
        drawMultiplier: m.drawMultiplier,
        awayMultiplier: m.awayMultiplier,
        status: m.status,
        winner: m.winner,
        customMarkets: parseCustomMarketsJson(m.marketsJson),
      })),
    [sportsMatches],
  );

  const sportCounts = useMemo(() => {
    const map: Record<string, number> = { all: allCards.length };
    for (const c of allCards) {
      map[c.sport] = (map[c.sport] ?? 0) + 1;
    }
    return map;
  }, [allCards]);

  const filteredCards = useMemo(() => {
    return allCards.filter((c) => {
      if (sportTab !== 'all' && c.sport !== sportTab) return false;
      const isLive = Boolean(c.liveScore) && c.status === 'open';
      if (phaseFilter === 'live' && !isLive) return false;
      if (phaseFilter === 'upcoming' && (isLive || c.status !== 'open')) return false;
      if (phaseFilter === 'settled' && c.status !== 'settled') return false;
      return true;
    });
  }, [allCards, sportTab, phaseFilter]);

  const liveHighlights = useMemo(
    () => allCards.filter((c) => c.status === 'open').slice(0, 6),
    [allCards],
  );

  const groupedByLeague = useMemo(() => {
    if (groupMode === 'time') return [['সব ম্যাচ (সময় ক্রমে)', filteredCards] as const];
    const map = new Map<string, AdminMatchCard[]>();
    for (const c of filteredCards) {
      const k = `${SPORT_LABELS[c.sport]} • ${c.league}`;
      map.set(k, [...(map.get(k) ?? []), c]);
    }
    return Array.from(map.entries());
  }, [filteredCards, groupMode]);

  async function handleSubmitPick() {
    if (!selected || submitting) return;
    setSubmitting(true);
    const potential = Math.round(stake * selected.multiplier);
    const check = await placeVirtualPlay({
      gameId: 'sports-pick',
      gameTitle: `BTi ${SPORT_LABELS[selected.match.sport] ?? 'Sports'}`,
      selection: `${selected.match.homeTeam} vs ${selected.match.awayTeam} · ${selected.marketTitle} (${selected.label} · ${selected.multiplier.toFixed(2)}x)`,
      outcome: `সম্ভাব্য রিটার্ন: ${formatBdt(potential, false)} (ফলাফল অপেক্ষমাণ)`,
      stake,
      payout: 0,
      status: 'pending',
    });
    setSubmitting(false);
    if (!check.ok) return;

    showToast(`বেট নিশ্চিত হয়েছে! সম্ভাব্য রিটার্ন ${formatBdt(potential, false)}`);
    setSelected(null);
    setBottomTab('sports');
  }

  return (
    <div className="min-h-dvh bg-[#F1F5F9] pb-24 text-slate-900">
      {/* Dark Slate BTi Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#1E242E] px-3 py-2.5 text-white shadow-md">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/10 active:scale-95"
            aria-label="Back"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-1.5">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/15 font-display text-xs font-black text-[#10B981]">
              ●
            </span>
            <span className="font-display text-lg font-black tracking-tight text-white">BTi</span>
            <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300">
              SPORTS
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-extrabold text-white active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5 text-emerald-300" />
          <span>{formatBdt(balance)}</span>
        </button>
      </header>

      <div className="mx-auto max-w-[480px] space-y-2.5 px-2.5 pt-2.5">
        {/* Sport Filter Strip */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {SPORT_LIST.map((s) => {
            const act = sportTab === s.id;
            const cnt = sportCounts[s.id] ?? 0;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setSportTab(s.id);
                  setBottomTab('sports');
                }}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                  act
                    ? 'border-[#10B981] bg-[#10B981] text-white shadow-sm'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                <span>{s.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0 text-[10px] font-black ${
                    act ? 'bg-white/25 text-white' : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {cnt}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            disabled={autoSportsLoading}
            onClick={() => {
              void refreshAutoSports(true).then((count) => {
                showToast(count > 0 ? `আজকের ${count}টি ম্যাচ আপডেট হয়েছে!` : 'নতুন কোনো ম্যাচ পাওয়া যায়নি।');
              });
            }}
            className="flex shrink-0 items-center gap-1 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1.5 text-[11px] font-bold text-sky-700 disabled:opacity-60"
          >
            <RefreshCw className={`h-3 w-3 ${autoSportsLoading ? 'animate-spin' : ''}`} />
            <span>API আপডেট</span>
          </button>
        </div>

        {bottomTab === 'mybets' ? (
          <div className="rounded-2xl bg-[#0F172A] p-3 text-white shadow-lg">
            <h2 className="mb-2 text-sm font-black text-emerald-300">আমার স্পোর্টস বেটস</h2>
            <GameHistoryList gameId="sports-pick" />
          </div>
        ) : (
          <>
            {/* Horizontal Featured Match Cards (when admin has added matches) */}
            {liveHighlights.length > 0 && (
              <div className="flex gap-2.5 overflow-x-auto pb-1">
                {liveHighlights.map((m) => (
                  <div
                    key={m.id}
                    className="w-[260px] shrink-0 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm"
                  >
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] font-bold">
                      <span className="flex shrink-0 items-center gap-1 text-rose-600">
                        <Radio className="h-3 w-3 animate-pulse" />
                        {m.liveScore ? 'LIVE' : m.kickoffText}
                      </span>
                      <span className="truncate text-right text-slate-500">{m.league}</span>
                    </div>
                    <div className="space-y-1 text-xs font-extrabold text-slate-900">
                      <div className="flex justify-between">
                        <span className="truncate">{m.homeTeam}</span>
                        {m.liveScore && <span className="text-emerald-600">{m.liveScore}</span>}
                      </div>
                      <div className="truncate">{m.awayTeam}</div>
                    </div>
                    <div className="mt-2.5 grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelected({
                            match: m,
                            key: `${m.id}_home`,
                            marketTitle: 'ম্যাচ বিজয়ী',
                            label: m.homeTeam,
                            multiplier: m.homeMultiplier,
                          })
                        }
                        className="rounded-lg bg-slate-100 px-2 py-1.5 text-center text-[11px] font-black text-slate-900 hover:bg-emerald-50"
                      >
                        {m.homeMultiplier.toFixed(2)}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelected({
                            match: m,
                            key: `${m.id}_away`,
                            marketTitle: 'ম্যাচ বিজয়ী',
                            label: m.awayTeam,
                            multiplier: m.awayMultiplier,
                          })
                        }
                        className="rounded-lg bg-slate-100 px-2 py-1.5 text-center text-[11px] font-black text-slate-900 hover:bg-emerald-50"
                      >
                        {m.awayMultiplier.toFixed(2)}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Phase Filter Pills + League/Time Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-2.5 py-2 shadow-sm">
              <div className="flex items-center gap-1">
                {[
                  { id: 'all', label: 'সব' },
                  { id: 'live', label: 'লাইভ' },
                  { id: 'upcoming', label: 'আসন্ন' },
                  { id: 'settled', label: 'সমাপ্ত' },
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPhaseFilter(p.id as typeof phaseFilter)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      phaseFilter === p.id
                        ? 'bg-[#10B981] text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center rounded-full bg-slate-100 p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => setGroupMode('league')}
                  className={`rounded-full px-2.5 py-1 ${
                    groupMode === 'league' ? 'bg-[#1E242E] text-white' : 'text-slate-600'
                  }`}
                >
                  League
                </button>
                <button
                  type="button"
                  onClick={() => setGroupMode('time')}
                  className={`rounded-full px-2.5 py-1 ${
                    groupMode === 'time' ? 'bg-[#1E242E] text-white' : 'text-slate-600'
                  }`}
                >
                  Time
                </button>
              </div>
            </div>

            {/* Match Groups (100% Admin-only) */}
            {filteredCards.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center shadow-sm">
                <Trophy className="mx-auto mb-2 h-9 w-9 text-slate-400" />
                <p className="text-sm font-extrabold text-slate-800">
                  এখনো কোনো ম্যাচ যোগ করা হয়নি
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  অ্যাডমিন প্যানেল থেকে ক্রিকেট, ফুটবল, বাস্কেটবল, টেবিল টেনিস বা আইস হকি ম্যাচ সেটাপ করুন।
                </p>
                <button
                  type="button"
                  onClick={onOpenTelemetry}
                  className="mt-3 rounded-full bg-[#1E242E] px-4 py-1.5 text-xs font-bold text-white"
                >
                  লাইভ স্কোর বোর্ড
                </button>
              </div>
            ) : (
              groupedByLeague.map(([groupTitle, matches]) => {
                const isCollapsed = Boolean(collapsedLeagues[groupTitle]);
                return (
                  <section
                    key={groupTitle}
                    className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedLeagues((p) => ({ ...p, [groupTitle]: !p[groupTitle] }))
                      }
                      className="flex w-full items-center justify-between bg-[#F8FAFC] px-3 py-2 text-left text-xs font-extrabold text-slate-800 border-b border-slate-200"
                    >
                      <span>
                        {groupTitle} ({matches.length})
                      </span>
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronUp className="h-4 w-4 text-slate-500" />
                      )}
                    </button>

                    {!isCollapsed && (
                      <div className="divide-y divide-slate-100">
                        {matches.map((m) => {
                          const locked = m.status !== 'open';
                          const isExp = expandedMap[m.id] ?? m.customMarkets.length > 0;
                          return (
                            <article key={m.id} className="space-y-2.5 p-3">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="text-[10px] font-bold text-slate-500">
                                    {m.status === 'settled'
                                      ? 'সমাপ্ত'
                                      : m.status === 'closed'
                                        ? 'বেট বন্ধ'
                                        : m.kickoffText}
                                  </div>
                                  <div className="text-sm font-extrabold text-slate-900">
                                    {m.homeTeam} <span className="text-xs font-normal text-slate-400">vs</span> {m.awayTeam}
                                  </div>
                                </div>
                                {m.liveScore && (
                                  <span className="shrink-0 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-black text-emerald-700 border border-emerald-200">
                                    {m.liveScore}
                                  </span>
                                )}
                              </div>

                              {m.note && (
                                <p className="rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-800 border border-amber-200/60">
                                  {m.note}
                                </p>
                              )}

                              {/* Main Money Line Odds */}
                              <div className={`grid gap-1.5 ${m.drawMultiplier > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    setSelected({
                                      match: m,
                                      key: `${m.id}_home`,
                                      marketTitle: 'ম্যাচ বিজয়ী',
                                      label: m.homeTeam,
                                      multiplier: m.homeMultiplier,
                                    })
                                  }
                                  className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-bold transition-all disabled:opacity-50 ${
                                    selected?.key === `${m.id}_home`
                                      ? 'border-[#10B981] bg-[#10B981] text-white'
                                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                  }`}
                                >
                                  <span className="truncate">{m.homeTeam}</span>
                                  <span className="ml-1 font-mono font-black">{m.homeMultiplier.toFixed(2)}</span>
                                </button>

                                {m.drawMultiplier > 0 && (
                                  <button
                                    type="button"
                                    disabled={locked}
                                    onClick={() =>
                                      setSelected({
                                        match: m,
                                        key: `${m.id}_draw`,
                                        marketTitle: 'ম্যাচ বিজয়ী',
                                        label: 'Draw',
                                        multiplier: m.drawMultiplier,
                                      })
                                    }
                                    className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-bold transition-all disabled:opacity-50 ${
                                      selected?.key === `${m.id}_draw`
                                        ? 'border-[#10B981] bg-[#10B981] text-white'
                                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                    }`}
                                  >
                                    <span>ড্র</span>
                                    <span className="font-mono font-black">{m.drawMultiplier.toFixed(2)}</span>
                                  </button>
                                )}

                                <button
                                  type="button"
                                  disabled={locked}
                                  onClick={() =>
                                    setSelected({
                                      match: m,
                                      key: `${m.id}_away`,
                                      marketTitle: 'ম্যাচ বিজয়ী',
                                      label: m.awayTeam,
                                      multiplier: m.awayMultiplier,
                                    })
                                  }
                                  className={`flex items-center justify-between rounded-xl border px-2.5 py-2 text-xs font-bold transition-all disabled:opacity-50 ${
                                    selected?.key === `${m.id}_away`
                                      ? 'border-[#10B981] bg-[#10B981] text-white'
                                      : 'border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100'
                                  }`}
                                >
                                  <span className="truncate">{m.awayTeam}</span>
                                  <span className="ml-1 font-mono font-black">{m.awayMultiplier.toFixed(2)}</span>
                                </button>
                              </div>

                              {/* Custom Markets */}
                              {m.customMarkets.length > 0 && (
                                <div className="space-y-1.5 pt-1">
                                  <button
                                    type="button"
                                    onClick={() => setExpandedMap((p) => ({ ...p, [m.id]: !isExp }))}
                                    className="flex w-full items-center justify-between text-[11px] font-bold text-emerald-700"
                                  >
                                    <span>সব মার্কেট ({m.customMarkets.length})</span>
                                    {isExp ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                                  </button>
                                  {isExp &&
                                    m.customMarkets.map((mk) => (
                                      <div
                                        key={mk.id}
                                        className="rounded-xl border border-slate-200 bg-slate-50 p-2"
                                      >
                                        <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-slate-700">
                                          <span>{mk.title}</span>
                                          {mk.locked && <Lock className="h-3 w-3 text-slate-400" />}
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5">
                                          {mk.options.map((op) => {
                                            const pk = `${m.id}_${mk.id}_${op.id}`;
                                            const isSel = selected?.key === pk;
                                            return (
                                              <button
                                                key={op.id}
                                                type="button"
                                                disabled={locked || Boolean(mk.locked)}
                                                onClick={() =>
                                                  setSelected({
                                                    match: m,
                                                    key: pk,
                                                    marketTitle: mk.title,
                                                    label: op.label,
                                                    multiplier: op.odds,
                                                  })
                                                }
                                                className={`flex items-center justify-between rounded-lg border px-2 py-1.5 text-[11px] font-bold disabled:opacity-45 ${
                                                  isSel
                                                    ? 'border-[#10B981] bg-[#10B981] text-white'
                                                    : 'border-slate-200 bg-white text-slate-800'
                                                }`}
                                              >
                                                <span className="truncate">{op.label}</span>
                                                <span className="ml-1 font-mono font-black">
                                                  {op.odds.toFixed(2)}
                                                </span>
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    ))}
                                </div>
                              )}

                              {m.sport === 'cricket' && onOpenCricketMarkets && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onOpenCricketMarkets({
                                      id: m.id,
                                      league: m.league,
                                      homeTeam: m.homeTeam,
                                      awayTeam: m.awayTeam,
                                      homeMultiplier: m.homeMultiplier,
                                      awayMultiplier: m.awayMultiplier,
                                      liveScore: m.liveScore,
                                    })
                                  }
                                  className="flex w-full items-center justify-between rounded-xl bg-emerald-50 px-3 py-1.5 text-[11px] font-bold text-emerald-800 border border-emerald-200"
                                >
                                  <span>ক্রিকেট ওভার / বল বাই বল</span>
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </article>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })
            )}
          </>
        )}
      </div>

      {/* Floating Bet Slip */}
      {selected && (
        <div className="fixed bottom-[64px] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 px-2.5">
          <div className="space-y-2.5 rounded-2xl border-2 border-[#10B981] bg-[#1E242E] p-3.5 text-white shadow-2xl">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold text-emerald-300">{selected.marketTitle}</div>
                <div className="text-sm font-black">
                  {selected.label} <span className="text-[#FDE047]">@{selected.multiplier.toFixed(2)}</span>
                </div>
                <div className="text-[10px] text-slate-300">
                  {selected.match.homeTeam} vs {selected.match.awayTeam}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold"
              >
                বন্ধ
              </button>
            </div>

            <ChipSelector stake={stake} onChange={setStake} />

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-300">সম্ভাব্য রিটার্ন</span>
              <span className="font-mono text-sm font-black text-emerald-300">
                {formatBdt(Math.round(stake * selected.multiplier), false)}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmitPick()}
              className="flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-[#10B981] text-sm font-black text-white shadow-lg active:scale-95 disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" />
              বেট নিশ্চিত করুন ({formatBdt(stake, false)})
            </button>
          </div>
        </div>
      )}

      {/* BTi Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-1/2 z-20 flex w-full max-w-[480px] -translate-x-1/2 items-center justify-around border-t border-slate-200 bg-white py-1.5 text-[10px] font-bold text-slate-500 shadow-[0_-4px_12px_rgba(0,0,0,0.06)]">
        <button
          type="button"
          onClick={() => {
            setPhaseFilter('all');
            setBottomTab('sports');
          }}
          className={`flex flex-col items-center gap-0.5 ${bottomTab === 'sports' && phaseFilter !== 'live' ? 'text-[#10B981]' : ''}`}
        >
          <List className="h-4 w-4" />
          Sports
        </button>
        <button
          type="button"
          onClick={() => {
            setPhaseFilter('live');
            setBottomTab('live');
          }}
          className={`flex flex-col items-center gap-0.5 ${phaseFilter === 'live' ? 'text-[#10B981]' : ''}`}
        >
          <Radio className="h-4 w-4" />
          Live
        </button>
        <button
          type="button"
          onClick={() => setBottomTab('betslip')}
          className={`relative flex flex-col items-center gap-0.5 ${selected ? 'text-[#10B981]' : ''}`}
        >
          <ReceiptText className="h-4 w-4" />
          Bet Slip
          {selected && (
            <span className="absolute -right-1.5 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-600 text-[9px] font-black text-white">
              1
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setBottomTab('mybets')}
          className={`flex flex-col items-center gap-0.5 ${bottomTab === 'mybets' ? 'text-[#10B981]' : ''}`}
        >
          <ScrollText className="h-4 w-4" />
          My Bets
        </button>
        <button
          type="button"
          onClick={onOpenWallet}
          className="flex flex-col items-center gap-0.5"
        >
          <UserCircle2 className="h-4 w-4" />
          My Account
        </button>
      </nav>
    </div>
  );
}
