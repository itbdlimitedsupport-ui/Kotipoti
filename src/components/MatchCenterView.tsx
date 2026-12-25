import { useMemo, useState } from 'react';
import { ArrowUpRight, Pause, Play, Search } from 'lucide-react';
import { HERO_MEDIA } from '../data/fixtures';
import type { SportFilter } from '../services/provider';
import type { FeedProvenance, LeagueStandings, Match, MatchStatus } from '../types/sports';

interface MatchCenterViewProps {
  matches: Match[];
  standings: LeagueStandings | null;
  provenance: FeedProvenance | null;
  loading: boolean;
  error: string | null;
  sportFilter: SportFilter;
  onSportFilterChange: (sport: SportFilter) => void;
  selectedLeagueId: string;
  onLeagueChange: (leagueId: string) => void;
  pollingEnabled: boolean;
  onTogglePolling: () => void;
  onSelectMatch: (match: Match) => void;
  onGoToPredictor: (matchId: string) => void;
  onRetry: () => void;
}

type StatusFilter = 'all' | MatchStatus;

function formatTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
}

function getStatusLabel(status: MatchStatus): string {
  if (status === 'live') return 'Live';
  if (status === 'upcoming') return 'Upcoming';
  return 'Final';
}

export function MatchCenterView({
  matches,
  standings,
  provenance,
  loading,
  error,
  sportFilter,
  onSportFilterChange,
  selectedLeagueId,
  onLeagueChange,
  pollingEnabled,
  onTogglePolling,
  onSelectMatch,
  onGoToPredictor,
  onRetry,
}: MatchCenterViewProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [heroSport, setHeroSport] = useState<'football' | 'cricket'>('football');

  const featuredFootball = useMemo(
    () => matches.find((m) => m.id === 'fb-ars-liv') ?? matches.find((m) => m.sport === 'football'),
    [matches],
  );
  const featuredCricket = useMemo(
    () => matches.find((m) => m.id === 'cr-ban-ind') ?? matches.find((m) => m.sport === 'cricket'),
    [matches],
  );

  const heroMatch =
    sportFilter === 'cricket'
      ? featuredCricket ?? featuredFootball
      : sportFilter === 'football'
        ? featuredFootball ?? featuredCricket
        : heroSport === 'cricket'
          ? featuredCricket ?? featuredFootball
          : featuredFootball ?? featuredCricket;

  const filteredMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return matches.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (!q) return true;
      return (
        m.home.name.toLowerCase().includes(q) ||
        m.away.name.toLowerCase().includes(q) ||
        m.competition.toLowerCase().includes(q) ||
        m.venue.toLowerCase().includes(q) ||
        m.city.toLowerCase().includes(q)
      );
    });
  }, [matches, statusFilter, query]);

  const liveCount = useMemo(() => matches.filter((m) => m.status === 'live').length, [matches]);
  const upcomingCount = useMemo(() => matches.filter((m) => m.status === 'upcoming').length, [matches]);
  const heroBg = heroMatch?.sport === 'cricket' ? HERO_MEDIA.cricket : HERO_MEDIA.football;

  return (
    <div className="space-y-8">
      {/* Editorial Hero Feature Band */}
      {heroMatch && (
        <section
          aria-label="Featured match"
          className="relative overflow-hidden border border-[#DFE3E8] bg-[#101820]"
        >
          <div className="relative flex min-h-[340px] w-full flex-col lg:aspect-[24/9] lg:min-h-[360px]">
            <img
              src={heroBg}
              alt={`${heroMatch.venue} pitch backdrop`}
              referrerPolicy="no-referrer"
              className="absolute inset-0 h-full w-full object-cover opacity-80"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0B1117]/95 via-[#0B1117]/65 to-[#0B1117]/25"
              aria-hidden="true"
            />

            <div className="relative z-10 flex flex-1 flex-col justify-between p-5 text-white sm:p-8 lg:p-10">
              {/* Top line: quiet unboxed provenance & hero switcher */}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                  <span className="font-medium text-white">
                    {provenance?.sourceLabel ?? 'Simulated / Delayed Feed'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">
                    Sync {formatTime(provenance?.fetchedAtIso)}
                  </span>
                  {provenance?.cacheHit && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Cached</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span>Free-to-Play Telemetry</span>
                </div>

                {sportFilter === 'all' && featuredFootball && featuredCricket && (
                  <div className="flex items-center gap-1 border border-white/20 bg-black/35 p-0.5 backdrop-blur-sm">
                    <button
                      type="button"
                      onClick={() => setHeroSport('football')}
                      className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                        heroSport === 'football'
                          ? 'bg-white text-[#11161C]'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      Football Spotlight
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroSport('cricket')}
                      className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium transition-colors ${
                        heroSport === 'cricket'
                          ? 'bg-white text-[#11161C]'
                          : 'text-white/80 hover:text-white'
                      }`}
                    >
                      Cricket Spotlight
                    </button>
                  </div>
                )}
              </div>

              {/* Scoreboard anchor */}
              <div className="mt-8 grid grid-cols-1 items-end gap-6 lg:grid-cols-12">
                <div className="lg:col-span-8">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-white/80">
                    <span className="font-semibold text-[#F87171]">
                      {getStatusLabel(heroMatch.status)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num text-white">{heroMatch.clockLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroMatch.competition}</span>
                    <span aria-hidden="true">·</span>
                    <span>{heroMatch.round}</span>
                  </div>

                  <div className="mt-3">
                    <h1 className="flex flex-wrap items-baseline gap-x-4 gap-y-1 font-display text-3xl font-bold tracking-tight text-white sm:text-4xl lg:text-[46px] lg:leading-none">
                      <span className="whitespace-nowrap">
                        {heroMatch.home.shortName}{' '}
                        <span className="font-mono-num text-white/95">{heroMatch.home.score}</span>
                      </span>
                      <span
                        className="font-sans text-xl font-normal text-white/45 sm:text-2xl"
                        aria-hidden="true"
                      >
                        —
                      </span>
                      <span className="whitespace-nowrap">
                        <span className="font-mono-num text-white/95">{heroMatch.away.score}</span>{' '}
                        {heroMatch.away.shortName}
                      </span>
                    </h1>
                  </div>

                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/85">
                    {heroMatch.summaryLine} {heroMatch.venue}, {heroMatch.city}.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
                  <button
                    type="button"
                    onClick={() => onSelectMatch(heroMatch)}
                    className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap bg-white px-5 py-2.5 text-sm font-semibold text-[#11161C] transition-colors hover:bg-[#EDF0F2]"
                  >
                    Open Box Score
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Slim Broadcast Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-[#0E151B] px-6 py-3 text-xs text-white/75 sm:px-8">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
              <span>
                <strong className="font-semibold text-white">{liveCount}</strong> Live Now
              </span>
              <span>
                <strong className="font-semibold text-white">{upcomingCount}</strong> Upcoming
              </span>
              <span>
                <strong className="font-semibold text-white">{matches.length}</strong> Tracked Fixtures
              </span>
              {provenance?.fallbackUsed && (
                <span className="text-[#FCD34D]">Fallback active: local fixture feed</span>
              )}
            </div>

            <button
              type="button"
              onClick={onTogglePolling}
              className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium text-white/85 transition-colors hover:text-white"
            >
              {pollingEnabled ? (
                <>
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  Pause Auto-Poll (30s)
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  Resume Auto-Poll
                </>
              )}
            </button>
          </div>
        </section>
      )}

      {/* Main Content Split: Fixtures (left) + Standings (right) */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Match Schedule & Live Board */}
        <section className="space-y-5 lg:col-span-8" aria-label="Match schedule">
          <div className="flex flex-col justify-between gap-4 border-b border-[#DFE3E8] pb-4 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display text-2xl font-bold tracking-tight text-[#11161C] sm:text-3xl">
                Match Center
              </h2>
              <p className="mt-1 text-sm text-[#4E5B69]">
                Live scores, scheduled fixtures, and box-score breakdowns.
              </p>
            </div>

            <div className="flex items-center gap-1 bg-[#E9ECEF] p-1">
              {(['all', 'football', 'cricket'] as SportFilter[]).map((sport) => (
                <button
                  key={sport}
                  type="button"
                  onClick={() => onSportFilterChange(sport)}
                  className={`whitespace-nowrap px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                    sportFilter === sport
                      ? 'bg-white text-[#11161C]'
                      : 'text-[#4E5B69] hover:text-[#11161C]'
                  }`}
                >
                  {sport === 'all' ? 'All Sports' : sport === 'football' ? 'Football' : 'Cricket'}
                </button>
              ))}
            </div>
          </div>

          {/* Search & Status Filter Toolbar */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 sm:max-w-sm">
              <label htmlFor="match-search" className="sr-only">
                Search teams, competitions, or venues
              </label>
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#687584]"
                aria-hidden="true"
              />
              <input
                id="match-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search teams, leagues, venues..."
                className="h-10 w-full border border-[#DFE3E8] bg-white pl-9 pr-3 text-sm text-[#11161C] placeholder:text-[#687584] focus:border-[#0F6B46] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1 border border-[#DFE3E8] bg-white p-0.5">
              {(['all', 'live', 'upcoming', 'final'] as StatusFilter[]).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`whitespace-nowrap px-3 py-1.5 text-xs font-medium capitalize transition-colors ${
                    statusFilter === status
                      ? 'bg-[#11161C] text-white'
                      : 'text-[#4E5B69] hover:text-[#11161C]'
                  }`}
                >
                  {status === 'all' ? 'All' : status === 'live' ? 'Live' : status === 'upcoming' ? 'Upcoming' : 'Final'}
                </button>
              ))}
            </div>
          </div>

          {/* Error state */}
          {error && (
            <div role="alert" className="border border-[#F5C2C0] bg-[#FDECEB] p-5 text-sm text-[#8A1C13]">
              <p className="font-semibold">Unable to load sports feed</p>
              <p className="mt-1">{error}</p>
              <button
                type="button"
                onClick={onRetry}
                className="mt-3 border border-[#8A1C13] px-3 py-1.5 text-xs font-medium text-[#8A1C13] hover:bg-white"
              >
                Retry Feed
              </button>
            </div>
          )}

          {/* Loading skeleton */}
          {loading && matches.length === 0 && (
            <div className="space-y-3" aria-busy="true" aria-label="Loading fixtures">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[104px] animate-pulse border border-[#DFE3E8] bg-white p-5" />
              ))}
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && filteredMatches.length === 0 && (
            <div className="border border-[#DFE3E8] bg-white px-6 py-12 text-center">
              <p className="font-display text-xl font-semibold text-[#11161C]">
                No matches match your filters
              </p>
              <p className="mt-1 text-sm text-[#4E5B69]">
                Try clearing the search query or switching sport and status filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                  onSportFilterChange('all');
                }}
                className="mt-4 bg-[#11161C] px-4 py-2 text-xs font-medium text-white hover:bg-[#242F3B]"
              >
                Reset Filters
              </button>
            </div>
          )}

          {/* Match List */}
          <div className="divide-y divide-[#DFE3E8] border border-[#DFE3E8] bg-white">
            {filteredMatches.map((match) => (
              <article
                key={match.id}
                className="group transition-colors hover:bg-[#FAFBFB]"
              >
                <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => onSelectMatch(match)}
                    className="min-w-0 flex-1 text-left"
                    aria-label={`Open box score for ${match.home.name} vs ${match.away.name}`}
                  >
                    {/* Quiet unboxed metadata line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#687584]">
                      <span
                        className={`font-semibold ${
                          match.status === 'live'
                            ? 'text-[#B42318]'
                            : match.status === 'upcoming'
                              ? 'text-[#0F6B46]'
                              : 'text-[#4E5B69]'
                        }`}
                      >
                        {getStatusLabel(match.status)}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-[#11161C]">{match.clockLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize">{match.sport}</span>
                      <span aria-hidden="true">·</span>
                      <span>{match.competition}</span>
                      <span className="hidden sm:inline">
                        <span className="mr-2" aria-hidden="true">·</span>
                        {match.venue}
                      </span>
                    </div>

                    {/* Score rows */}
                    <div className="mt-3 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-4">
                        <div className="flex min-w-0 items-baseline gap-2.5">
                          <span className="w-9 shrink-0 font-mono-num text-xs font-medium text-[#687584]">
                            {match.home.code}
                          </span>
                          <span className="truncate text-[15px] font-semibold text-[#11161C]">
                            {match.home.name}
                          </span>
                          {match.home.subScore && (
                            <span className="hidden text-xs text-[#687584] sm:inline">
                              {match.home.subScore}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono-num text-lg font-semibold text-[#11161C]">
                          {match.home.score}
                        </span>
                      </div>

                      <div className="flex items-baseline justify-between gap-4">
                        <div className="flex min-w-0 items-baseline gap-2.5">
                          <span className="w-9 shrink-0 font-mono-num text-xs font-medium text-[#687584]">
                            {match.away.code}
                          </span>
                          <span className="truncate text-[15px] font-semibold text-[#11161C]">
                            {match.away.name}
                          </span>
                          {match.away.subScore && (
                            <span className="hidden text-xs text-[#687584] sm:inline">
                              {match.away.subScore}
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 font-mono-num text-lg font-semibold text-[#11161C]">
                          {match.away.score}
                        </span>
                      </div>
                    </div>

                    <p className="mt-2.5 line-clamp-1 text-xs text-[#4E5B69]">
                      {match.summaryLine}
                    </p>
                  </button>

                  <div className="flex shrink-0 items-center gap-2 border-t border-[#EDF0F2] pt-3 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => onSelectMatch(match)}
                      className="inline-flex min-h-[38px] items-center gap-1 whitespace-nowrap border border-[#DFE3E8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#11161C] transition-colors hover:border-[#11161C]"
                    >
                      Box Score
                    </button>
                    {match.predictorOpen && (
                      <button
                        type="button"
                        onClick={() => onGoToPredictor(match.id)}
                        className="whitespace-nowrap px-2 py-1 text-xs font-medium text-[#0F6B46] underline-offset-4 hover:underline"
                      >
                        Predict (Free)
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Right: Standings Table & Data Provenance Note */}
        <aside className="space-y-6 lg:col-span-4" aria-label="League standings">
          <div className="border border-[#DFE3E8] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-[#DFE3E8] px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#11161C]">Standings</h2>
                <p className="text-xs text-[#687584]">
                  {standings?.name ?? 'Loading'} · {standings?.season ?? '—'}
                </p>
              </div>
              <div className="flex items-center gap-0.5 bg-[#E9ECEF] p-0.5">
                <button
                  type="button"
                  onClick={() => onLeagueChange('epl')}
                  className={`whitespace-nowrap px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectedLeagueId === 'epl'
                      ? 'bg-white text-[#11161C]'
                      : 'text-[#4E5B69] hover:text-[#11161C]'
                  }`}
                >
                  EPL
                </button>
                <button
                  type="button"
                  onClick={() => onLeagueChange('icc-odi')}
                  className={`whitespace-nowrap px-2.5 py-1 text-xs font-medium transition-colors ${
                    selectedLeagueId === 'icc-odi'
                      ? 'bg-white text-[#11161C]'
                      : 'text-[#4E5B69] hover:text-[#11161C]'
                  }`}
                >
                  ODI
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EDF0F2] text-[#687584]">
                    <th className="py-2.5 pl-5 pr-2 font-medium">#</th>
                    <th className="px-2 py-2.5 font-medium">Team</th>
                    <th className="px-2 py-2.5 text-right font-medium">P</th>
                    <th className="px-2 py-2.5 text-right font-medium">W</th>
                    <th className="px-2 py-2.5 text-right font-medium">
                      {standings?.metricALabel ?? 'GD'}
                    </th>
                    <th className="py-2.5 pl-2 pr-5 text-right font-medium">Pts</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF0F2] tabular-nums">
                  {standings?.rows.map((row) => (
                    <tr key={row.teamId} className="transition-colors hover:bg-[#FAFBFB]">
                      <td className="py-2.5 pl-5 pr-2 font-mono-num text-[#687584]">
                        {row.position}
                      </td>
                      <td className="px-2 py-2.5 font-medium text-[#11161C]">
                        {row.teamName}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                        {row.played}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                        {row.won}
                      </td>
                      <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                        {row.metricA}
                      </td>
                      <td className="py-2.5 pl-2 pr-5 text-right font-mono-num font-semibold text-[#11161C]">
                        {row.points}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-[#EDF0F2] px-5 py-3 text-[11px] text-[#687584]">
              Source: {provenance?.sourceLabel ?? 'Simulated / Delayed Feed'} · Form & tiebreakers illustrative.
            </div>
          </div>

          {/* Editorial Provenance & Fair-Play Notice */}
          <div className="border border-[#DFE3E8] bg-white p-5">
            <h3 className="font-display text-lg font-semibold text-[#11161C]">
              Data Provenance & Scope
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#4E5B69]">
              Touchline fetches open sports endpoints through a pluggable adapter layer and falls
              back to verified local fixtures when offline or rate-limited. All community picks and
              draws carry zero monetary value—no wagering, casino games, or payment processing.
            </p>
            <dl className="mt-4 space-y-2 border-t border-[#EDF0F2] pt-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#687584]">Active Adapter</dt>
                <dd className="font-mono-num text-[#11161C]">
                  {provenance?.adapterName ?? 'FixtureAdapter'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#687584]">Schema Validation</dt>
                <dd className="font-medium text-[#0F6B46]">
                  {provenance?.schemaValid ? 'Passed' : 'Pending'}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-[#687584]">Last Response</dt>
                <dd className="font-mono-num text-[#11161C]">
                  {provenance ? `${provenance.latencyMs} ms` : '—'}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
