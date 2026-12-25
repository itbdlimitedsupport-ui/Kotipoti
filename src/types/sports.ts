export type SportType = 'football' | 'cricket';
export type MatchStatus = 'live' | 'upcoming' | 'final';
export type FeedMode = 'fixture' | 'open-api';

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  code: string;
  score: string;
  numericScore: number;
  subScore?: string; // e.g., cricket overs "(18.4 ov)" or HT score
  form?: string[]; // last 5 results: 'W' | 'D' | 'L'
}

export interface FootballEvent {
  id: string;
  minute: string;
  team: 'home' | 'away';
  type: 'goal' | 'yellow' | 'red' | 'sub';
  player: string;
  detail?: string;
}

export interface FootballStatRow {
  label: string;
  home: string;
  away: string;
  homeValue: number;
  awayValue: number;
}

export interface CricketBattingRow {
  player: string;
  dismissal: string;
  runs: number;
  balls: number;
  fours: number;
  sixes: number;
  strikeRate: number;
}

export interface CricketBowlingRow {
  player: string;
  overs: string;
  maidens: number;
  runs: number;
  wickets: number;
  economy: number;
}

export interface CricketInnings {
  teamName: string;
  total: string;
  overs: string;
  runRate: number;
  batting: CricketBattingRow[];
  bowling: CricketBowlingRow[];
  fallOfWickets: string[];
  overTotals: number[]; // runs per over for progression chart
}

export interface Match {
  id: string;
  sport: SportType;
  leagueId: string;
  competition: string;
  round: string;
  status: MatchStatus;
  clockLabel: string; // "64'", "18.4 ov", "Today 20:00 UTC", "FT"
  startTimeIso: string;
  venue: string;
  city: string;
  home: TeamInfo;
  away: TeamInfo;
  summaryLine: string;
  broadcastNote?: string;
  featured?: boolean;
  predictorOpen?: boolean;
  communityPoll?: {
    homePct: number;
    drawPct?: number;
    awayPct: number;
    totalPicks: number;
  };
}

export interface MatchDetail {
  matchId: string;
  officials: string;
  attendance?: string;
  conditions?: string;
  footballEvents?: FootballEvent[];
  footballStats?: FootballStatRow[];
  cricketInnings?: CricketInnings[];
  narrativeSummary: string;
}

export interface StandingRow {
  position: number;
  teamId: string;
  teamName: string;
  code: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  metricA: string; // GD for football, NRR for cricket
  points: number;
  form: string[];
}

export interface LeagueStandings {
  leagueId: string;
  sport: SportType;
  name: string;
  season: string;
  metricALabel: string;
  rows: StandingRow[];
}

export interface FeedProvenance {
  sourceLabel: 'Open API (Delayed)' | 'Simulated / Delayed Feed';
  adapterName: string;
  endpoint?: string;
  fetchedAtIso: string;
  latencyMs: number;
  cacheHit: boolean;
  fallbackUsed: boolean;
  fallbackReason?: string;
  schemaValid: boolean;
}

export interface FeedEnvelope<T> {
  data: T;
  provenance: FeedProvenance;
}

export interface CacheEntryMeta {
  key: string;
  sizeBytes: number;
  storedAtIso: string;
  expiresAtIso: string;
  ttlRemainingSec: number;
  sourceLabel: string;
}

export interface AdapterDiagnostic {
  totalFetches: number;
  cacheHits: number;
  validationPasses: number;
  validationFailures: number;
  fallbackCount: number;
  lastError: string | null;
}

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  data?: T;
  issues: ValidationIssue[];
}
