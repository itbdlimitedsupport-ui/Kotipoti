import { useMemo, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Lock,
  ShieldCheck,
  Trophy,
} from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import type { Match } from '../../../types/sports';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { parseCustomMarketsJson, type AdminCustomMarket } from '../../../utils/sportsAdminMarkets';
import type { CricketMatchSummary } from './CricketMarketsView';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

interface AdminMatchCard {
  id: string;
  sport: 'cricket' | 'football';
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
  initialSport?: 'all' | 'cricket' | 'football';
  apiMatches: Match[];
  apiSourceLabel: string;
  onBackHome: () => void;
  onOpenWallet: () => void;
  onOpenTelemetry: () => void;
  onOpenCricketMarkets?: (match: CricketMatchSummary) => void;
}

export function SportsPickPage({
  initialSport = 'all',
  onBackHome,
  onOpenWallet,
  onOpenTelemetry,
  onOpenCricketMarkets,
}: SportsPickPageProps) {
  const { sportsMatches, placeVirtualPlay, showToast } = useKotipoti();
  const [sportTab, setSportTab] = useState<'all' | 'cricket' | 'football'>(initialSport);
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [selected, setSelected] = useState<SelectedPick | null>(null);
  const [stake, setStake] = useState(50);
  const [submitting, setSubmitting] = useState(false);

  // 100% Admin-controlled matches only — demo fixtures removed!
  const adminMatchCards = useMemo<AdminMatchCard[]>(() => {
    const mapped: AdminMatchCard[] = sportsMatches.map((m) => ({
      id: m.id,
      sport: m.sport,
      league: m.league,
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
    }));
    if (sportTab === 'all') return mapped;
    return mapped.filter((m) => m.sport === sportTab);
  }, [sportsMatches, sportTab]);

  async function handleSubmitPick() {
    if (!selected || submitting) return;
    setSubmitting(true);
    const potential = Math.round(stake * selected.multiplier);
    const check = await placeVirtualPlay({
      gameId: 'sports-pick',
      gameTitle: `${selected.match.sport === 'cricket' ? 'ক্রিকেট' : 'ফুটবল'} পিক`,
      selection: `${selected.match.homeTeam} vs ${selected.match.awayTeam} · ${selected.marketTitle} (${selected.label} · ${selected.multiplier.toFixed(2)}x)`,
      outcome: `সম্ভাব্য রিটার্ন: ${formatBdt(potential, false)} (ফলাফল অপেক্ষমাণ)`,
      stake,
      payout: 0,
      status: 'pending',
    });
    setSubmitting(false);
    if (!check.ok) return;

    showToast(`পিক নিশ্চিত হয়েছে! সম্ভাব্য রিটার্ন ${formatBdt(potential, false)}`);
    setSelected(null);
  }

  return (
    <GamePageShell
      title="ক্রিকেট ও ফুটবল পিক"
      subtitle="অ্যাডমিন প্যানেল থেকে পরিচালিত রিয়েল ম্যাচ, লাইভ স্কোর ও কাস্টম মার্কেট।"
      engineBadge="100% Admin Controlled"
      accentGradient="from-[#0C3D2E] via-[#12264A] to-[#0E0F24]"
      artwork={sportTab === 'football' ? KOTIPOTI_ASSETS.footballHero : KOTIPOTI_ASSETS.cricketHero}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Sport Filter + Match Center link */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {[
            { id: 'all', label: 'সব খেলা' },
            { id: 'cricket', label: 'ক্রিকেট' },
            { id: 'football', label: 'ফুটবল' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSportTab(t.id as typeof sportTab)}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
                sportTab === t.id
                  ? 'border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]'
                  : 'border-white/10 bg-black/30 text-slate-300'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenTelemetry}
          className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1.5 text-[11px] font-bold text-[#22D3EE]"
        >
          <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
          স্কোর বোর্ড
        </button>
      </div>

      {/* Admin Matches List */}
      <div className="space-y-3">
        {adminMatchCards.length === 0 ? (
          <div className="kotipoti-glass space-y-2 rounded-2xl border border-dashed border-emerald-400/30 p-7 text-center">
            <Trophy className="mx-auto h-8 w-8 text-amber-300/70" aria-hidden="true" />
            <p className="text-sm font-bold text-white">
              এখনো কোনো ক্রিকেট বা ফুটবল ম্যাচ নেই
            </p>
            <p className="text-xs leading-relaxed text-slate-300">
              অ্যাডমিন প্যানেল থেকে নতুন ম্যাচ, স্কোর ও মার্কেট যুক্ত করুন।
            </p>
          </div>
        ) : (
          adminMatchCards.map((m) => {
            const locked = m.status !== 'open';
            const isExpanded = expandedMap[m.id] ?? m.customMarkets.length > 0;
            const winHome = m.status === 'settled' && m.winner === 'home';
            const winDraw = m.status === 'settled' && m.winner === 'draw';
            const winAway = m.status === 'settled' && m.winner === 'away';

            return (
              <article key={m.id} className="kotipoti-glass space-y-3 rounded-2xl p-3.5">
                <div className="flex items-start justify-between gap-2 text-[10px]">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#FDE68A]" />
                    <span className="font-semibold text-white">{m.league}</span>
                    <span>· {m.sport === 'cricket' ? 'ক্রিকেট' : 'ফুটবল'}</span>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold ${
                      m.status === 'settled'
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : m.status === 'closed'
                          ? 'bg-slate-600/30 text-slate-300'
                          : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {m.status === 'settled'
                      ? `সমাপ্ত (${m.winner === 'home' ? m.homeTeam : m.winner === 'away' ? m.awayTeam : 'ড্র'})`
                      : m.status === 'closed'
                        ? 'বন্ধ'
                        : m.kickoffText}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-white">
                    {m.homeTeam} <span className="text-xs font-normal text-slate-400">vs</span> {m.awayTeam}
                  </p>
                  {m.liveScore && (
                    <span className="font-mono-num shrink-0 rounded-lg border border-amber-400/30 bg-black/45 px-2.5 py-0.5 text-[11px] font-bold text-[#FDE68A]">
                      {m.liveScore}
                    </span>
                  )}
                </div>

                {m.note && (
                  <p className="rounded-lg bg-white/5 px-2.5 py-1 text-[10.5px] text-emerald-200">
                    {m.note}
                  </p>
                )}

                {/* Main Match Winner Odds */}
                <div className={`grid gap-2 ${m.drawMultiplier > 0 ? 'grid-cols-3' : 'grid-cols-2'}`}>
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
                    className={`flex flex-col items-center rounded-xl border px-2 py-2 transition-all disabled:opacity-50 ${
                      selected?.key === `${m.id}_home`
                        ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#FDE68A]'
                        : winHome
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-black/35 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span className="max-w-full truncate text-[10px] text-slate-300">{m.homeTeam}</span>
                    <span className="font-mono-num text-xs font-extrabold">{m.homeMultiplier.toFixed(2)}x</span>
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
                          label: 'ড্র (Draw)',
                          multiplier: m.drawMultiplier,
                        })
                      }
                      className={`flex flex-col items-center rounded-xl border px-2 py-2 transition-all disabled:opacity-50 ${
                        selected?.key === `${m.id}_draw`
                          ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#FDE68A]'
                          : winDraw
                            ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                            : 'border-white/10 bg-black/35 text-slate-200 hover:border-white/25'
                      }`}
                    >
                      <span className="text-[10px] text-slate-300">ড্র</span>
                      <span className="font-mono-num text-xs font-extrabold">{m.drawMultiplier.toFixed(2)}x</span>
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
                    className={`flex flex-col items-center rounded-xl border px-2 py-2 transition-all disabled:opacity-50 ${
                      selected?.key === `${m.id}_away`
                        ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#FDE68A]'
                        : winAway
                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                          : 'border-white/10 bg-black/35 text-slate-200 hover:border-white/25'
                    }`}
                  >
                    <span className="max-w-full truncate text-[10px] text-slate-300">{m.awayTeam}</span>
                    <span className="font-mono-num text-xs font-extrabold">{m.awayMultiplier.toFixed(2)}x</span>
                  </button>
                </div>

                {/* Admin-configured Custom Markets */}
                {m.customMarkets.length > 0 && (
                  <div className="space-y-2 border-t border-white/10 pt-2.5">
                    <button
                      type="button"
                      onClick={() => setExpandedMap((prev) => ({ ...prev, [m.id]: !isExpanded }))}
                      className="flex w-full items-center justify-between text-[11px] font-bold text-[#FDE68A]"
                    >
                      <span>আরও মার্কেট ({m.customMarkets.length})</span>
                      {isExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                    </button>

                    {isExpanded &&
                      m.customMarkets.map((mk) => {
                        const mkLocked = locked || Boolean(mk.locked);
                        return (
                          <div key={mk.id} className="rounded-xl border border-white/10 bg-black/30 p-2.5">
                            <div className="mb-2 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold text-slate-100">{mk.title}</span>
                              {mk.locked && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-slate-700/70 px-1.5 py-0.5 text-[9px] text-slate-200">
                                  <Lock className="h-2.5 w-2.5" /> লক
                                </span>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              {mk.options.map((op) => {
                                const pickKey = `${m.id}_${mk.id}_${op.id}`;
                                const isSel = selected?.key === pickKey;
                                const isWin = Boolean(mk.winnerOptionId && mk.winnerOptionId === op.id);
                                return (
                                  <button
                                    key={op.id}
                                    type="button"
                                    disabled={mkLocked}
                                    onClick={() =>
                                      setSelected({
                                        match: m,
                                        key: pickKey,
                                        marketTitle: mk.title,
                                        label: op.label,
                                        multiplier: op.odds,
                                      })
                                    }
                                    className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] transition-all disabled:opacity-45 ${
                                      isSel
                                        ? 'border-[#F59E0B] bg-[#F59E0B]/25 text-[#FDE68A]'
                                        : isWin
                                          ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                                          : 'border-white/10 bg-white/5 text-slate-200 hover:border-white/25'
                                    }`}
                                  >
                                    <span className="truncate font-semibold">{op.label}</span>
                                    <span className="font-mono-num shrink-0 font-black text-amber-200">
                                      {op.odds.toFixed(2)}×
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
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
                    className="flex w-full items-center justify-between rounded-xl border border-emerald-500/35 bg-emerald-500/15 px-3 py-2 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/25"
                  >
                    <span>ওভার ও বল বাই বল ভিউ</span>
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Floating Pick Slip Sheet */}
      {selected && (
        <div className="fixed bottom-[76px] left-1/2 z-20 w-full max-w-[464px] -translate-x-1/2 px-2.5">
          <section className="space-y-3 rounded-3xl border-2 border-[#F59E0B]/70 bg-[#151030]/98 p-4 shadow-[0_-10px_40px_rgba(0,0,0,0.7)] backdrop-blur-lg">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-bold text-[#22D3EE]">
                  <Trophy className="h-3.5 w-3.5" /> {selected.marketTitle}
                </p>
                <p className="mt-0.5 text-sm font-extrabold text-white">
                  {selected.label}{' '}
                  <span className="font-mono-num text-[#FDE68A]">({selected.multiplier.toFixed(2)}x)</span>
                </p>
                <p className="text-[10px] text-slate-400">
                  {selected.match.homeTeam} vs {selected.match.awayTeam}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-bold text-slate-200"
              >
                বাতিল
              </button>
            </div>

            <ChipSelector stake={stake} onChange={setStake} />

            <div className="flex items-center justify-between rounded-xl bg-black/45 px-3 py-2 text-xs">
              <span className="text-slate-300">সম্ভাব্য ভার্চুয়াল রিটার্ন</span>
              <span className="font-mono-num text-sm font-extrabold text-emerald-300">
                {formatBdt(Math.round(stake * selected.multiplier), false)}
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => void handleSubmitPick()}
              className="kotipoti-gold-btn inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold disabled:opacity-60"
            >
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              পিক নিশ্চিত করুন ({formatBdt(stake, false)})
            </button>
          </section>
        </div>
      )}

      <div className={selected ? 'pb-60' : ''}>
        <GameHistoryList gameId="sports-pick" />
      </div>
    </GamePageShell>
  );
}
