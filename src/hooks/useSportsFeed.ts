import { useCallback, useEffect, useState } from 'react';
import type { SportFilter } from '../services/provider';
import { sportsService } from '../services/sportsService';
import type {
  AdapterDiagnostic,
  CacheEntryMeta,
  FeedMode,
  FeedProvenance,
  LeagueStandings,
  Match,
} from '../types/sports';

const POLL_INTERVAL_MS = 30_000;

export interface SportsFeedState {
  matches: Match[];
  standings: LeagueStandings | null;
  provenance: FeedProvenance | null;
  standingsProvenance: FeedProvenance | null;
  loading: boolean;
  error: string | null;
  feedMode: FeedMode;
  pollingEnabled: boolean;
  tickOffset: number;
  lastRefreshIso: string | null;
  cacheEntries: CacheEntryMeta[];
  diagnostics: AdapterDiagnostic;
  setFeedMode: (mode: FeedMode) => void;
  setPollingEnabled: (enabled: boolean) => void;
  refreshNow: (force?: boolean) => Promise<void>;
  clearCache: () => void;
}

export function useSportsFeed(sport: SportFilter, leagueId: string): SportsFeedState {
  const [matches, setMatches] = useState<Match[]>([]);
  const [standings, setStandings] = useState<LeagueStandings | null>(null);
  const [provenance, setProvenance] = useState<FeedProvenance | null>(null);
  const [standingsProvenance, setStandingsProvenance] = useState<FeedProvenance | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [feedMode, setFeedModeState] = useState<FeedMode>(sportsService.getMode());
  const [pollingEnabled, setPollingEnabled] = useState<boolean>(true);
  const [tickOffset, setTickOffset] = useState<number>(0);
  const [lastRefreshIso, setLastRefreshIso] = useState<string | null>(null);
  const [cacheEntries, setCacheEntries] = useState<CacheEntryMeta[]>([]);
  const [diagnostics, setDiagnostics] = useState<AdapterDiagnostic>({ ...sportsService.diagnostics });

  const syncMeta = useCallback(() => {
    setCacheEntries(sportsService.listCacheEntries());
    setDiagnostics({ ...sportsService.diagnostics });
  }, []);

  const loadData = useCallback(
    async (force = false, tick = tickOffset) => {
      setLoading(true);
      setError(null);
      try {
        const [matchEnv, standingEnv] = await Promise.all([
          sportsService.getMatches(sport, tick, { force }),
          sportsService.getStandings(leagueId, { force }),
        ]);
        setMatches(matchEnv.data);
        setProvenance(matchEnv.provenance);
        setStandings(standingEnv.data);
        setStandingsProvenance(standingEnv.provenance);
        setLastRefreshIso(new Date().toISOString());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unable to load sports feed.');
      } finally {
        setLoading(false);
        syncMeta();
      }
    },
    [sport, leagueId, tickOffset, syncMeta],
  );

  useEffect(() => {
    void loadData(false, tickOffset);
  }, [sport, leagueId, feedMode, tickOffset, loadData]);

  useEffect(() => {
    if (!pollingEnabled) return;
    const id = window.setInterval(() => {
      setTickOffset((prev) => prev + 1);
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [pollingEnabled]);

  const setFeedMode = useCallback((mode: FeedMode) => {
    sportsService.setMode(mode);
    setFeedModeState(mode);
  }, []);

  const refreshNow = useCallback(
    async (force = true) => {
      const nextTick = tickOffset + 1;
      setTickOffset(nextTick);
      await loadData(force, nextTick);
    },
    [tickOffset, loadData],
  );

  const clearCache = useCallback(() => {
    sportsService.clearCache();
    syncMeta();
  }, [syncMeta]);

  return {
    matches,
    standings,
    provenance,
    standingsProvenance,
    loading,
    error,
    feedMode,
    pollingEnabled,
    tickOffset,
    lastRefreshIso,
    cacheEntries,
    diagnostics,
    setFeedMode,
    setPollingEnabled,
    refreshNow,
    clearCache,
  };
}
