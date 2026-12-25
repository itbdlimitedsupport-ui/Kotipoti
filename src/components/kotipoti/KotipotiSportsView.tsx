import { useState } from 'react';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { ArchitectureView } from '../ArchitectureView';
import { BoxScoreDrawer } from '../BoxScoreDrawer';
import { DrawVisualizerView } from '../DrawVisualizerView';
import { ErrorBoundary } from '../ErrorBoundary';
import { MatchCenterView } from '../MatchCenterView';
import { PredictorView } from '../PredictorView';
import type { SportsFeedState } from '../../hooks/useSportsFeed';
import type { SportFilter } from '../../services/provider';
import type { Match } from '../../types/sports';

export type SportsSubTab = 'matches' | 'predictor' | 'draw' | 'architecture';

interface KotipotiSportsViewProps {
  feed: SportsFeedState;
  sportFilter: SportFilter;
  onSportFilterChange: (sport: SportFilter) => void;
  selectedLeagueId: string;
  onLeagueChange: (leagueId: string) => void;
  initialTab: SportsSubTab;
  onBackHome: () => void;
}

const SUB_TABS: { id: SportsSubTab; labelBn: string }[] = [
  { id: 'matches', labelBn: 'ম্যাচ সেন্টার' },
  { id: 'predictor', labelBn: 'প্রেডিক্টর' },
  { id: 'draw', labelBn: 'ওপেন ড্র' },
  { id: 'architecture', labelBn: 'API স্ট্যাটাস' },
];

export function KotipotiSportsView({
  feed,
  sportFilter,
  onSportFilterChange,
  selectedLeagueId,
  onLeagueChange,
  initialTab,
  onBackHome,
}: KotipotiSportsViewProps) {
  const [tab, setTab] = useState<SportsSubTab>(initialTab);
  const [drawerMatch, setDrawerMatch] = useState<Match | null>(null);
  const [highlightedMatchId, setHighlightedMatchId] = useState<string | null>(null);

  function handleGoToPredictor(matchId: string) {
    setHighlightedMatchId(matchId);
    setTab('predictor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="space-y-4 pb-6">
      {/* Dark Kotipoti Sub-Header */}
      <div className="kotipoti-glass flex flex-col gap-3 rounded-2xl p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 text-xs font-semibold text-white hover:bg-white/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            হোম
          </button>
          <div className="min-w-0">
            <h1 className="kotipoti-gold-text truncate text-base font-bold sm:text-lg">
              {tab === 'draw'
                ? 'ওপেন র‍্যাফেল ও ড্র স্টুডিও'
                : tab === 'architecture'
                  ? 'ওপেন API ও সার্ভার স্ট্যাটাস'
                  : 'লাইভ ক্রিকেট ও ফুটবল হাব'}
            </h1>
            <p className="text-[11px] text-slate-300">
              Free-to-Play · Simulated / Delayed Feed · কোনো রিয়েল বাজি নয়
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void feed.refreshNow(true)}
          className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3.5 text-xs font-semibold text-[#22D3EE] hover:bg-[#22D3EE]/20"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${feed.loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          রিফ্রেশ ফিড
        </button>
      </div>

      {/* Sub-navigation tabs */}
      <div className="grid grid-cols-4 gap-1.5 rounded-2xl border border-white/10 bg-[#121026]/80 p-1.5">
        {SUB_TABS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[38px] whitespace-nowrap rounded-xl px-1.5 py-2 text-[11px] font-bold transition-all sm:text-xs ${
                active
                  ? 'kotipoti-gold-btn shadow-md'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              {item.labelBn}
            </button>
          );
        })}
      </div>

      {/* Framed Light Editorial Surface preserving verified WCAG contrast for Turn 1 modules */}
      <div className="overflow-hidden rounded-2xl border border-white/15 bg-[#F5F6F7] p-3 text-[#11161C] shadow-[0_20px_50px_rgba(0,0,0,0.55)] sm:p-5">
        {tab === 'matches' && (
          <ErrorBoundary title="Match Center encountered an error">
            <MatchCenterView
              matches={feed.matches}
              standings={feed.standings}
              provenance={feed.provenance}
              loading={feed.loading}
              error={feed.error}
              sportFilter={sportFilter}
              onSportFilterChange={onSportFilterChange}
              selectedLeagueId={selectedLeagueId}
              onLeagueChange={onLeagueChange}
              pollingEnabled={feed.pollingEnabled}
              onTogglePolling={() => feed.setPollingEnabled(!feed.pollingEnabled)}
              onSelectMatch={setDrawerMatch}
              onGoToPredictor={handleGoToPredictor}
              onRetry={() => void feed.refreshNow(true)}
            />
          </ErrorBoundary>
        )}

        {tab === 'predictor' && (
          <ErrorBoundary title="Predictor encountered an error">
            <PredictorView
              matches={feed.matches}
              highlightedMatchId={highlightedMatchId}
            />
          </ErrorBoundary>
        )}

        {tab === 'draw' && (
          <ErrorBoundary title="Draw Visualizer encountered an error">
            <DrawVisualizerView />
          </ErrorBoundary>
        )}

        {tab === 'architecture' && (
          <ErrorBoundary title="Architecture view encountered an error">
            <ArchitectureView
              feedMode={feed.feedMode}
              onFeedModeChange={feed.setFeedMode}
              provenance={feed.provenance}
              cacheEntries={feed.cacheEntries}
              diagnostics={feed.diagnostics}
              onClearCache={feed.clearCache}
              onRefreshFeed={() => void feed.refreshNow(true)}
            />
          </ErrorBoundary>
        )}
      </div>

      {/* Slide-over Box Score Drawer */}
      <BoxScoreDrawer
        match={drawerMatch}
        tickOffset={feed.tickOffset}
        onClose={() => setDrawerMatch(null)}
        onPredict={handleGoToPredictor}
      />
    </div>
  );
}
