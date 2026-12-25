import { useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';
import type {
  AdapterDiagnostic,
  CacheEntryMeta,
  FeedMode,
  FeedProvenance,
  ValidationIssue,
} from '../types/sports';
import { validateMatch } from '../utils/schemas';

interface ArchitectureViewProps {
  feedMode: FeedMode;
  onFeedModeChange: (mode: FeedMode) => void;
  provenance: FeedProvenance | null;
  cacheEntries: CacheEntryMeta[];
  diagnostics: AdapterDiagnostic;
  onClearCache: () => void;
  onRefreshFeed: () => void;
}

const ADAPTER_SNIPPET = `export interface SportsDataProvider {
  readonly name: string;
  fetchMatches(sport: SportFilter, tick: number): Promise<FeedEnvelope<Match[]>>;
  fetchStandings(leagueId: string): Promise<FeedEnvelope<LeagueStandings>>;
  fetchMatchDetail(matchId: string, tick: number): Promise<FeedEnvelope<MatchDetail>>;
}

// Swap providers without touching any React view:
export class CustomLeagueAdapter implements SportsDataProvider {
  readonly name = 'CustomLeagueAdapter';
  async fetchMatches(sport: SportFilter) {
    const res = await fetch(\`/api/sports?sport=\${sport}\`);
    const raw = await res.json();
    return { data: normalize(raw), provenance: buildMeta('Open API (Delayed)') };
  }
}`;

export function ArchitectureView({
  feedMode,
  onFeedModeChange,
  provenance,
  cacheEntries,
  diagnostics,
  onClearCache,
  onRefreshFeed,
}: ArchitectureViewProps) {
  const [copied, setCopied] = useState(false);
  const [testIssues, setTestIssues] = useState<ValidationIssue[] | null>(null);

  function handleRunInvalidPayloadTest() {
    const malformed = {
      id: '',
      sport: 'blackjack',
      leagueId: 'invalid',
      competition: '',
      status: 'unknown',
      clockLabel: '—',
      startTimeIso: 'not-a-valid-date',
      venue: '',
      home: { id: 'h', name: 'Home', shortName: 'H', code: 'HM', score: '-1', numericScore: -1 },
      away: null,
    };
    const result = validateMatch(malformed, 'payload');
    setTestIssues(result.issues);
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(ADAPTER_SNIPPET);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-[#DFE3E8] pb-5">
        <p className="text-xs text-[#687584]">
          Service Adapters · Runtime Schema Validation · TTL Caching
        </p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#11161C] sm:text-4xl">
          Architecture & API Layer
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#4E5B69]">
          UI views never call external endpoints directly. Every request flows through a typed{' '}
          <code className="font-mono text-xs text-[#11161C]">SportsDataProvider</code> adapter,
          runtime schema validation, and a TTL cache backed by <code>localStorage</code>.
        </p>
      </div>

      {/* Interactive Provider Switcher */}
      <section className="border border-[#DFE3E8] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-xl font-bold text-[#11161C]">
              Active Data Provider
            </h2>
            <p className="mt-1 text-xs text-[#4E5B69]">
              Switch live between offline fixtures and the public TheSportsDB adapter with automatic
              fallback.
            </p>
          </div>
          <button
            type="button"
            onClick={onRefreshFeed}
            className="whitespace-nowrap border border-[#DFE3E8] bg-white px-4 py-2 text-xs font-semibold text-[#11161C] hover:border-[#11161C]"
          >
            Force Re-fetch
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onFeedModeChange('fixture')}
            className={`border p-4 text-left transition-colors ${
              feedMode === 'fixture'
                ? 'border-[#0F6B46] bg-[#EAF4EF]/60'
                : 'border-[#DFE3E8] bg-white hover:border-[#11161C]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#11161C]">FixtureAdapter</span>
              <span className="text-xs font-medium text-[#0F6B46]">
                {feedMode === 'fixture' ? 'Active' : 'Select'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#4E5B69]">
              Deterministic football & cricket JSON fixtures with simulated minute/over progression.
              Zero external dependencies.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onFeedModeChange('open-api')}
            className={`border p-4 text-left transition-colors ${
              feedMode === 'open-api'
                ? 'border-[#0F6B46] bg-[#EAF4EF]/60'
                : 'border-[#DFE3E8] bg-white hover:border-[#11161C]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-sm text-[#11161C]">OpenSportsAdapter</span>
              <span className="text-xs font-medium text-[#0F6B46]">
                {feedMode === 'open-api' ? 'Active' : 'Select'}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#4E5B69]">
              Queries public no-key TheSportsDB EPL endpoints (3.2s timeout) and falls back cleanly
              to local fixtures when offline or rate-limited.
            </p>
          </button>
        </div>

        {provenance && (
          <div className="mt-4 border-t border-[#EDF0F2] pt-4 text-xs text-[#4E5B69]">
            <span className="font-semibold text-[#11161C]">Last Feed Provenance:</span>{' '}
            {provenance.sourceLabel} · Adapter{' '}
            <span className="font-mono-num text-[#11161C]">{provenance.adapterName}</span> ·{' '}
            <span className="font-mono-num">{provenance.latencyMs} ms</span>
            {provenance.fallbackReason && (
              <span className="ml-2 text-[#A15C07]">({provenance.fallbackReason})</span>
            )}
          </div>
        )}
      </section>

      {/* Architecture Flow Diagram */}
      <section className="border border-[#DFE3E8] bg-white p-6">
        <h2 className="mb-4 font-display text-xl font-bold text-[#11161C]">
          Adapter Pipeline Diagram
        </h2>
        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 880 150"
            className="h-36 w-full min-w-[680px]"
            role="img"
            aria-label="Architecture diagram showing UI views calling useSportsFeed, CachedSportsService, Schema Validator, and pluggable SportsDataProvider adapters"
          >
            <defs>
              <marker
                id="arr"
                viewBox="0 0 10 10"
                refX="9"
                refY="5"
                markerWidth="6"
                markerHeight="6"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#687584" />
              </marker>
            </defs>

            {[
              { x: 10, w: 150, title: 'React Views', sub: 'Match Center · Predictor' },
              { x: 195, w: 150, title: 'useSportsFeed', sub: 'Polling · Abort · State' },
              { x: 380, w: 165, title: 'CachedSportsService', sub: 'Memory + localStorage TTL' },
              { x: 580, w: 130, title: 'Schema Check', sub: 'Runtime TS Guards' },
            ].map((box, idx) => (
              <g key={box.title}>
                <rect x={box.x} y={40} width={box.w} height={68} fill="#FAFBFB" stroke="#C8CFD7" />
                <text
                  x={box.x + box.w / 2}
                  y={69}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight="600"
                  fill="#11161C"
                  fontFamily="DM Sans, sans-serif"
                >
                  {box.title}
                </text>
                <text
                  x={box.x + box.w / 2}
                  y={89}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#687584"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {box.sub}
                </text>
                {idx < 3 && (
                  <line
                    x1={box.x + box.w}
                    y1={74}
                    x2={box.x + box.w + 33}
                    y2={74}
                    stroke="#687584"
                    strokeWidth="1.25"
                    markerEnd="url(#arr)"
                  />
                )}
              </g>
            ))}

            {/* Two provider adapters */}
            <line x1={710} y1={74} x2={738} y2={42} stroke="#687584" strokeWidth="1.25" markerEnd="url(#arr)" />
            <line x1={710} y1={74} x2={738} y2={106} stroke="#687584" strokeWidth="1.25" markerEnd="url(#arr)" />

            <rect x={742} y={14} width={128} height={50} fill="#EAF4EF" stroke="#0F6B46" />
            <text x={806} y={37} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#0F6B46" fontFamily="DM Sans, sans-serif">
              OpenSportsAdapter
            </text>
            <text x={806} y={53} textAnchor="middle" fontSize="9.5" fill="#0F6B46" fontFamily="IBM Plex Mono, monospace">
              TheSportsDB JSON
            </text>

            <rect x={742} y={82} width={128} height={50} fill="#FAFBFB" stroke="#C8CFD7" />
            <text x={806} y={105} textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#11161C" fontFamily="DM Sans, sans-serif">
              FixtureAdapter
            </text>
            <text x={806} y={121} textAnchor="middle" fontSize="9.5" fill="#687584" fontFamily="IBM Plex Mono, monospace">
              Local JSON Fallback
            </text>
          </svg>
        </div>
      </section>

      {/* Diagnostics + Schema Validator Tester + Cache Table */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <div className="grid grid-cols-2 divide-x divide-y divide-[#DFE3E8] border border-[#DFE3E8] bg-white sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <p className="text-[11px] text-[#687584]">Total Fetches</p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-[#11161C]">
                {diagnostics.totalFetches}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#687584]">Cache Hits</p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-[#11161C]">
                {diagnostics.cacheHits}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#687584]">Schema Passes</p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-[#0F6B46]">
                {diagnostics.validationPasses}
              </p>
            </div>
            <div className="p-4">
              <p className="text-[11px] text-[#687584]">Fallbacks</p>
              <p className="mt-1 font-mono-num text-xl font-semibold text-[#11161C]">
                {diagnostics.fallbackCount}
              </p>
            </div>
          </div>

          {/* Cache Entries Table */}
          <div className="border border-[#DFE3E8] bg-white">
            <div className="flex items-center justify-between gap-3 border-b border-[#DFE3E8] px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#11161C]">
                  Client Cache Inspector
                </h2>
                <p className="text-xs text-[#687584]">
                  {cacheEntries.length} active entries in memory / localStorage
                </p>
              </div>
              <button
                type="button"
                onClick={onClearCache}
                className="inline-flex items-center gap-1.5 whitespace-nowrap border border-[#DFE3E8] px-3 py-1.5 text-xs font-medium text-[#11161C] hover:border-[#B42318] hover:text-[#B42318]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Cache
              </button>
            </div>

            {cacheEntries.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[#687584]">
                Cache is empty. Switch views or refresh the feed to populate TTL entries.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#EDF0F2] text-[#687584]">
                      <th className="py-2.5 pl-5 pr-2 font-medium">Cache Key</th>
                      <th className="px-2 py-2.5 text-right font-medium">Size</th>
                      <th className="py-2.5 pl-2 pr-5 text-right font-medium">TTL Left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDF0F2] tabular-nums">
                    {cacheEntries.map((entry) => (
                      <tr key={entry.key}>
                        <td className="py-2.5 pl-5 pr-2 font-mono-num text-[11px] text-[#11161C]">
                          {entry.key}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono-num text-[#4E5B69]">
                          {(entry.sizeBytes / 1024).toFixed(1)} KB
                        </td>
                        <td className="py-2.5 pl-2 pr-5 text-right font-mono-num text-[#11161C]">
                          {entry.ttlRemainingSec}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Schema Validator Probe & Adapter Code */}
        <div className="space-y-6 lg:col-span-5">
          <div className="border border-[#DFE3E8] bg-white p-5">
            <h2 className="font-display text-xl font-bold text-[#11161C]">
              Schema Validation Probe
            </h2>
            <p className="mt-1 text-xs text-[#4E5B69]">
              Run the real runtime TypeScript validator against a malformed payload to confirm
              invalid sports, negative scores, and bad dates are rejected before rendering.
            </p>
            <button
              type="button"
              onClick={handleRunInvalidPayloadTest}
              className="mt-4 bg-[#11161C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#25303C]"
            >
              Test Invalid Payload
            </button>

            {testIssues && (
              <ul className="mt-4 space-y-1.5 border-t border-[#EDF0F2] pt-3 font-mono-num text-[11px] text-[#B42318]">
                {testIssues.map((issue, idx) => (
                  <li key={`${issue.path}-${idx}`}>
                    <strong>{issue.path}:</strong> {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#DFE3E8] bg-white">
            <div className="flex items-center justify-between border-b border-[#DFE3E8] px-5 py-3">
              <span className="text-xs font-semibold text-[#11161C]">
                Provider Adapter Contract
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#4E5B69] hover:text-[#11161C]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#0F6B46]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <pre className="overflow-x-auto bg-[#0E151B] p-4 font-mono text-[11px] leading-relaxed text-[#E6EDF3]">
              <code>{ADAPTER_SNIPPET}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
