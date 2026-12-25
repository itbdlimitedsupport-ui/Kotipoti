import { BASE_DETAILS, BASE_MATCHES, BASE_STANDINGS } from '../../data/fixtures';
import type { FeedEnvelope, LeagueStandings, Match, MatchDetail } from '../../types/sports';
import type { SportFilter, SportsDataProvider } from '../provider';

/**
 * Deterministic local fixture adapter that advances live match clocks gently
 * on each poll tick while clearly labeling provenance as Simulated / Delayed Feed.
 */
export class FixtureAdapter implements SportsDataProvider {
  public readonly name = 'FixtureAdapter';
  public readonly description = 'Offline deterministic JSON fixtures with simulated clock progression.';

  async fetchMatches(sport: SportFilter, tickOffset: number): Promise<FeedEnvelope<Match[]>> {
    const start = performance.now();
    const list = BASE_MATCHES.filter((m) => (sport === 'all' ? true : m.sport === sport)).map((match) => {
      if (match.status !== 'live') return { ...match };

      if (match.id === 'fb-ars-liv') {
        const min = Math.min(89, 64 + tickOffset);
        return {
          ...match,
          clockLabel: `${min}'`,
          home: { ...match.home },
          away: { ...match.away },
        };
      }
      if (match.id === 'fb-rma-bar') {
        const min = Math.min(45, 38 + Math.floor(tickOffset / 2));
        return {
          ...match,
          clockLabel: `${min}'`,
          home: { ...match.home },
          away: { ...match.away },
        };
      }
      if (match.id === 'cr-ban-ind') {
        const extraBalls = tickOffset;
        const baseBalls = 38 * 6 + 4;
        const nextBalls = Math.min(49 * 6 + 5, baseBalls + extraBalls);
        const overs = `${Math.floor(nextBalls / 6)}.${nextBalls % 6}`;
        const runs = Math.min(282, 224 + extraBalls * 2);
        const remaining = 287 - runs;
        const ballsLeft = 300 - nextBalls;
        return {
          ...match,
          clockLabel: `${overs} ov`,
          home: {
            ...match.home,
            score: `${runs}/4`,
            numericScore: runs,
            subScore: `${overs} ov · Target 287`,
          },
          summaryLine: `Bangladesh need ${remaining} runs from ${ballsLeft} balls with six wickets remaining.`,
        };
      }
      if (match.id === 'cr-aus-eng') {
        const extraBalls = tickOffset;
        const baseBalls = 14 * 6 + 2;
        const nextBalls = Math.min(19 * 6 + 4, baseBalls + extraBalls);
        const overs = `${Math.floor(nextBalls / 6)}.${nextBalls % 6}`;
        const runs = Math.min(165, 128 + extraBalls * 2);
        return {
          ...match,
          clockLabel: `${overs} ov`,
          home: {
            ...match.home,
            score: `${runs}/3`,
            numericScore: runs,
            subScore: `${overs} ov · Target 170`,
          },
          summaryLine: `Australia need ${170 - runs} runs from ${120 - nextBalls} balls; middle-order partnership building.`,
        };
      }
      return { ...match };
    });

    const latencyMs = Math.max(1, Math.round(performance.now() - start));
    return {
      data: list,
      provenance: {
        sourceLabel: 'Simulated / Delayed Feed',
        adapterName: this.name,
        endpoint: 'local://fixtures/matches.json',
        fetchedAtIso: new Date().toISOString(),
        latencyMs,
        cacheHit: false,
        fallbackUsed: false,
        schemaValid: true,
      },
    };
  }

  async fetchStandings(leagueId: string): Promise<FeedEnvelope<LeagueStandings>> {
    const start = performance.now();
    const standings = BASE_STANDINGS[leagueId] ?? BASE_STANDINGS.epl;
    return {
      data: standings,
      provenance: {
        sourceLabel: 'Simulated / Delayed Feed',
        adapterName: this.name,
        endpoint: `local://fixtures/standings/${standings.leagueId}.json`,
        fetchedAtIso: new Date().toISOString(),
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        cacheHit: false,
        fallbackUsed: false,
        schemaValid: true,
      },
    };
  }

  async fetchMatchDetail(matchId: string, _tickOffset: number): Promise<FeedEnvelope<MatchDetail>> {
    const start = performance.now();
    const existing = BASE_DETAILS[matchId];
    const match = BASE_MATCHES.find((m) => m.id === matchId);
    const detail: MatchDetail =
      existing ?? {
        matchId,
        officials: 'Assigned closer to kickoff',
        conditions: match ? `${match.city} · Forecast pending` : 'TBD',
        narrativeSummary: match
          ? `${match.home.name} host ${match.away.name} at ${match.venue}. Full box score updates once play begins.`
          : 'Box score detail is currently unavailable for this fixture.',
      };

    return {
      data: detail,
      provenance: {
        sourceLabel: 'Simulated / Delayed Feed',
        adapterName: this.name,
        endpoint: `local://fixtures/details/${matchId}.json`,
        fetchedAtIso: new Date().toISOString(),
        latencyMs: Math.max(1, Math.round(performance.now() - start)),
        cacheHit: false,
        fallbackUsed: false,
        schemaValid: true,
      },
    };
  }
}
