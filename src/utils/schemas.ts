import type {
  LeagueStandings,
  Match,
  MatchDetail,
  MatchStatus,
  SportType,
  StandingRow,
  TeamInfo,
  ValidationIssue,
  ValidationResult,
} from '../types/sports';

const SPORTS: ReadonlySet<string> = new Set<SportType>(['football', 'cricket']);
const STATUSES: ReadonlySet<string> = new Set<MatchStatus>(['live', 'upcoming', 'final']);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function validateTeam(value: unknown, path: string, issues: ValidationIssue[]): value is TeamInfo {
  if (!isRecord(value)) {
    issues.push({ path, message: 'Expected team object.' });
    return false;
  }
  const before = issues.length;
  if (!isNonEmptyString(value.id)) issues.push({ path: `${path}.id`, message: 'Team id must be a non-empty string.' });
  if (!isNonEmptyString(value.name)) issues.push({ path: `${path}.name`, message: 'Team name must be a non-empty string.' });
  if (!isNonEmptyString(value.shortName)) issues.push({ path: `${path}.shortName`, message: 'Short name must be a non-empty string.' });
  if (!isNonEmptyString(value.code)) issues.push({ path: `${path}.code`, message: 'Team code must be a non-empty string.' });
  if (typeof value.score !== 'string') issues.push({ path: `${path}.score`, message: 'Score display must be a string.' });
  if (!isFiniteNonNegative(value.numericScore)) {
    issues.push({ path: `${path}.numericScore`, message: 'Numeric score must be a finite non-negative number.' });
  }
  return issues.length === before;
}

export function validateMatch(value: unknown, indexLabel = 'match'): ValidationResult<Match> {
  const issues: ValidationIssue[] = [];
  if (!isRecord(value)) {
    return { ok: false, issues: [{ path: indexLabel, message: 'Expected match object.' }] };
  }

  if (!isNonEmptyString(value.id)) issues.push({ path: `${indexLabel}.id`, message: 'Missing match id.' });
  if (typeof value.sport !== 'string' || !SPORTS.has(value.sport)) {
    issues.push({ path: `${indexLabel}.sport`, message: 'Sport must be "football" or "cricket".' });
  }
  if (!isNonEmptyString(value.leagueId)) issues.push({ path: `${indexLabel}.leagueId`, message: 'Missing leagueId.' });
  if (!isNonEmptyString(value.competition)) issues.push({ path: `${indexLabel}.competition`, message: 'Missing competition name.' });
  if (typeof value.status !== 'string' || !STATUSES.has(value.status)) {
    issues.push({ path: `${indexLabel}.status`, message: 'Status must be "live", "upcoming", or "final".' });
  }
  if (!isNonEmptyString(value.clockLabel)) issues.push({ path: `${indexLabel}.clockLabel`, message: 'Missing clockLabel.' });
  if (!isNonEmptyString(value.startTimeIso) || Number.isNaN(Date.parse(value.startTimeIso))) {
    issues.push({ path: `${indexLabel}.startTimeIso`, message: 'startTimeIso must be a valid ISO date string.' });
  }
  if (!isNonEmptyString(value.venue)) issues.push({ path: `${indexLabel}.venue`, message: 'Missing venue.' });
  validateTeam(value.home, `${indexLabel}.home`, issues);
  validateTeam(value.away, `${indexLabel}.away`, issues);

  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, data: value as unknown as Match, issues: [] };
}

export function validateMatches(value: unknown): ValidationResult<Match[]> {
  if (!Array.isArray(value)) {
    return { ok: false, issues: [{ path: 'matches', message: 'Expected an array of matches.' }] };
  }
  const issues: ValidationIssue[] = [];
  const valid: Match[] = [];
  for (let i = 0; i < value.length; i++) {
    const res = validateMatch(value[i], `matches[${i}]`);
    if (res.ok && res.data) {
      valid.push(res.data);
    } else {
      issues.push(...res.issues);
    }
  }
  if (issues.length > 0) {
    return { ok: false, issues };
  }
  return { ok: true, data: valid, issues: [] };
}

function validateStandingRow(value: unknown, path: string, issues: ValidationIssue[]): value is StandingRow {
  if (!isRecord(value)) {
    issues.push({ path, message: 'Expected standing row object.' });
    return false;
  }
  const before = issues.length;
  if (!isFiniteNonNegative(value.position) || value.position < 1) {
    issues.push({ path: `${path}.position`, message: 'Position must be >= 1.' });
  }
  if (!isNonEmptyString(value.teamName)) {
    issues.push({ path: `${path}.teamName`, message: 'Missing teamName.' });
  }
  if (!isFiniteNonNegative(value.played)) {
    issues.push({ path: `${path}.played`, message: 'Played must be non-negative.' });
  }
  if (!isFiniteNonNegative(value.points)) {
    issues.push({ path: `${path}.points`, message: 'Points must be non-negative.' });
  }
  return issues.length === before;
}

export function validateLeagueStandings(value: unknown): ValidationResult<LeagueStandings> {
  const issues: ValidationIssue[] = [];
  if (!isRecord(value)) {
    return { ok: false, issues: [{ path: 'standings', message: 'Expected standings object.' }] };
  }
  if (!isNonEmptyString(value.leagueId)) issues.push({ path: 'standings.leagueId', message: 'Missing leagueId.' });
  if (typeof value.sport !== 'string' || !SPORTS.has(value.sport)) {
    issues.push({ path: 'standings.sport', message: 'Sport must be "football" or "cricket".' });
  }
  if (!isNonEmptyString(value.name)) issues.push({ path: 'standings.name', message: 'Missing league name.' });
  if (!Array.isArray(value.rows)) {
    issues.push({ path: 'standings.rows', message: 'Expected rows array.' });
  } else {
    value.rows.forEach((row, idx) => validateStandingRow(row, `standings.rows[${idx}]`, issues));
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: value as unknown as LeagueStandings, issues: [] };
}

export function validateMatchDetail(value: unknown): ValidationResult<MatchDetail> {
  const issues: ValidationIssue[] = [];
  if (!isRecord(value)) {
    return { ok: false, issues: [{ path: 'detail', message: 'Expected match detail object.' }] };
  }
  if (!isNonEmptyString(value.matchId)) issues.push({ path: 'detail.matchId', message: 'Missing matchId.' });
  if (!isNonEmptyString(value.officials)) issues.push({ path: 'detail.officials', message: 'Missing officials.' });
  if (!isNonEmptyString(value.narrativeSummary)) {
    issues.push({ path: 'detail.narrativeSummary', message: 'Missing narrativeSummary.' });
  }
  if (issues.length > 0) return { ok: false, issues };
  return { ok: true, data: value as unknown as MatchDetail, issues: [] };
}
