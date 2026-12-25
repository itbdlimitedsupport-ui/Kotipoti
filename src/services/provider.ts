import type { FeedEnvelope, LeagueStandings, Match, MatchDetail, SportType } from '../types/sports';

export type SportFilter = 'all' | SportType;

export interface SportsDataProvider {
  readonly name: string;
  readonly description: string;
  fetchMatches(sport: SportFilter, tickOffset: number): Promise<FeedEnvelope<Match[]>>;
  fetchStandings(leagueId: string): Promise<FeedEnvelope<LeagueStandings>>;
  fetchMatchDetail(matchId: string, tickOffset: number): Promise<FeedEnvelope<MatchDetail>>;
}
