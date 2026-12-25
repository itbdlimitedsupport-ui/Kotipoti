import type {
  AdapterDiagnostic,
  CacheEntryMeta,
  FeedEnvelope,
  FeedMode,
  LeagueStandings,
  Match,
  MatchDetail,
  ValidationResult,
} from '../types/sports';
import { validateLeagueStandings, validateMatchDetail, validateMatches } from '../utils/schemas';
import { FixtureAdapter } from './adapters/fixtureAdapter';
import { OpenSportsAdapter } from './adapters/openSportsAdapter';
import type { SportFilter, SportsDataProvider } from './provider';

interface StoredCacheItem<T> {
  envelope: FeedEnvelope<T>;
  storedAtMs: number;
  expiresAtMs: number;
}

const CACHE_PREFIX = 'touchline_cache_v1:';
const MATCHES_TTL_MS = 45_000;
const STANDINGS_TTL_MS = 300_000;
const DETAIL_TTL_MS = 120_000;

export class CachedSportsService {
  private readonly memory = new Map<string, StoredCacheItem<unknown>>();
  private readonly providers: Record<FeedMode, SportsDataProvider>;
  private mode: FeedMode = 'fixture';

  public diagnostics: AdapterDiagnostic = {
    totalFetches: 0,
    cacheHits: 0,
    validationPasses: 0,
    validationFailures: 0,
    fallbackCount: 0,
    lastError: null,
  };

  constructor() {
    this.providers = {
      fixture: new FixtureAdapter(),
      'open-api': new OpenSportsAdapter(),
    };
  }

  getMode(): FeedMode {
    return this.mode;
  }

  setMode(mode: FeedMode): void {
    this.mode = mode;
  }

  getActiveProvider(): SportsDataProvider {
    return this.providers[this.mode];
  }

  getProviders(): { mode: FeedMode; provider: SportsDataProvider }[] {
    return [
      { mode: 'fixture', provider: this.providers.fixture },
      { mode: 'open-api', provider: this.providers['open-api'] },
    ];
  }

  private readCache<T>(key: string): FeedEnvelope<T> | null {
    const now = Date.now();
    const memHit = this.memory.get(key) as StoredCacheItem<T> | undefined;
    if (memHit && memHit.expiresAtMs > now) {
      return {
        ...memHit.envelope,
        provenance: { ...memHit.envelope.provenance, cacheHit: true },
      };
    }

    try {
      const raw = localStorage.getItem(`${CACHE_PREFIX}${key}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredCacheItem<T>;
      if (parsed && parsed.expiresAtMs > now) {
        this.memory.set(key, parsed as StoredCacheItem<unknown>);
        return {
          ...parsed.envelope,
          provenance: { ...parsed.envelope.provenance, cacheHit: true },
        };
      }
      localStorage.removeItem(`${CACHE_PREFIX}${key}`);
    } catch {
      return null;
    }
    return null;
  }

  private writeCache<T>(key: string, envelope: FeedEnvelope<T>, ttlMs: number): void {
    const now = Date.now();
    const item: StoredCacheItem<T> = {
      envelope,
      storedAtMs: now,
      expiresAtMs: now + ttlMs,
    };
    this.memory.set(key, item as StoredCacheItem<unknown>);
    try {
      localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(item));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }

  clearCache(): void {
    this.memory.clear();
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith(CACHE_PREFIX)) keysToRemove.push(k);
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {
      // ignore
    }
  }

  listCacheEntries(): CacheEntryMeta[] {
    const now = Date.now();
    const rows: CacheEntryMeta[] = [];
    for (const [key, item] of this.memory.entries()) {
      const serialized = JSON.stringify(item.envelope.data);
      rows.push({
        key,
        sizeBytes: serialized.length,
        storedAtIso: new Date(item.storedAtMs).toISOString(),
        expiresAtIso: new Date(item.expiresAtMs).toISOString(),
        ttlRemainingSec: Math.max(0, Math.round((item.expiresAtMs - now) / 1000)),
        sourceLabel: item.envelope.provenance.sourceLabel,
      });
    }
    return rows.sort((a, b) => b.ttlRemainingSec - a.ttlRemainingSec);
  }

  private recordValidation<T>(result: ValidationResult<T>, context: string): T {
    if (result.ok && result.data) {
      this.diagnostics.validationPasses += 1;
      return result.data;
    }
    this.diagnostics.validationFailures += 1;
    const summary = result.issues.map((i) => `${i.path}: ${i.message}`).join('; ');
    this.diagnostics.lastError = `${context} schema failed (${summary})`;
    throw new Error(this.diagnostics.lastError);
  }

  async getMatches(
    sport: SportFilter,
    tickOffset: number,
    options?: { force?: boolean },
  ): Promise<FeedEnvelope<Match[]>> {
    const key = `matches:${this.mode}:${sport}:t${tickOffset}`;
    if (!options?.force) {
      const cached = this.readCache<Match[]>(key);
      if (cached) {
        this.diagnostics.cacheHits += 1;
        return cached;
      }
    }

    this.diagnostics.totalFetches += 1;
    const envelope = await this.getActiveProvider().fetchMatches(sport, tickOffset);
    if (envelope.provenance.fallbackUsed) this.diagnostics.fallbackCount += 1;

    const validData = this.recordValidation(validateMatches(envelope.data), 'matches');
    const validatedEnvelope: FeedEnvelope<Match[]> = {
      data: validData,
      provenance: { ...envelope.provenance, schemaValid: true },
    };
    this.writeCache(key, validatedEnvelope, MATCHES_TTL_MS);
    return validatedEnvelope;
  }

  async getStandings(leagueId: string, options?: { force?: boolean }): Promise<FeedEnvelope<LeagueStandings>> {
    const key = `standings:${this.mode}:${leagueId}`;
    if (!options?.force) {
      const cached = this.readCache<LeagueStandings>(key);
      if (cached) {
        this.diagnostics.cacheHits += 1;
        return cached;
      }
    }

    this.diagnostics.totalFetches += 1;
    const envelope = await this.getActiveProvider().fetchStandings(leagueId);
    if (envelope.provenance.fallbackUsed) this.diagnostics.fallbackCount += 1;

    const validData = this.recordValidation(validateLeagueStandings(envelope.data), 'standings');
    const validatedEnvelope: FeedEnvelope<LeagueStandings> = {
      data: validData,
      provenance: { ...envelope.provenance, schemaValid: true },
    };
    this.writeCache(key, validatedEnvelope, STANDINGS_TTL_MS);
    return validatedEnvelope;
  }

  async getMatchDetail(matchId: string, tickOffset: number): Promise<FeedEnvelope<MatchDetail>> {
    const key = `detail:${this.mode}:${matchId}`;
    const cached = this.readCache<MatchDetail>(key);
    if (cached) {
      this.diagnostics.cacheHits += 1;
      return cached;
    }

    this.diagnostics.totalFetches += 1;
    const envelope = await this.getActiveProvider().fetchMatchDetail(matchId, tickOffset);
    const validData = this.recordValidation(validateMatchDetail(envelope.data), 'matchDetail');
    const validatedEnvelope: FeedEnvelope<MatchDetail> = {
      data: validData,
      provenance: { ...envelope.provenance, schemaValid: true },
    };
    this.writeCache(key, validatedEnvelope, DETAIL_TTL_MS);
    return validatedEnvelope;
  }
}

export const sportsService = new CachedSportsService();
