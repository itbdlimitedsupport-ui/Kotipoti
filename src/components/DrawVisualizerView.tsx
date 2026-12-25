import { useEffect, useState } from 'react';
import { Download, Play, Trash2 } from 'lucide-react';
import { HERO_MEDIA } from '../data/fixtures';
import {
  computeCommitmentHash,
  drawNumbersFromRange,
  drawRaffleWinners,
  parseParticipantList,
  runUniformitySimulation,
  type DrawAlgorithm,
  type DrawFormat,
  type DrawRecord,
  type UniformityBin,
} from '../utils/drawEngine';

const HISTORY_KEY = 'touchline_draw_history_v1';

const DEFAULT_PARTICIPANTS = [
  'Nadia Rahman',
  'Tariq Hossain',
  'Mehedi Hasan',
  'Farhana Akter',
  'Arif Chowdhury',
  'Sadia Islam',
  'Rohan Kapoor',
  'Maya Patel',
  'David Lin',
  'Claire Bennett',
  'Omar Siddiqui',
  'Elena Novak',
].join('\n');

function loadHistory(): DrawRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as DrawRecord[];
  } catch {
    return [];
  }
}

export function DrawVisualizerView() {
  const [format, setFormat] = useState<DrawFormat>('lotto-6-49');
  const [algorithm, setAlgorithm] = useState<DrawAlgorithm>('csprng');
  const [seed, setSeed] = useState('matchday-2026');
  const [includeBonus, setIncludeBonus] = useState(true);
  const [participantsText, setParticipantsText] = useState(DEFAULT_PARTICIPANTS);
  const [winnerCount, setWinnerCount] = useState(3);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [activeDraw, setActiveDraw] = useState<DrawRecord | null>(null);
  const [history, setHistory] = useState<DrawRecord[]>(loadHistory);
  const [simResult, setSimResult] = useState<{
    bins: UniformityBin[];
    chiSquare: number;
    maxDeviationPct: number;
  } | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
    } catch {
      // ignore
    }
  }, [history]);

  async function handleRunDraw() {
    setErrorMsg(null);
    setIsDrawing(true);

    try {
      const timestampIso = new Date().toISOString();
      let results: string[] = [];
      let bonus: string | undefined;
      let poolSize = 0;
      let rejectionRetries = 0;
      let formatLabel = '6 / 49 Open Draw';

      if (format === 'lotto-6-49') {
        poolSize = 49;
        formatLabel = '6 / 49 Open Draw';
        const res = drawNumbersFromRange({
          min: 1,
          max: 49,
          count: 6,
          includeBonus,
          algorithm,
          seed,
        });
        results = res.values.map((n) => String(n).padStart(2, '0'));
        bonus = res.bonus !== undefined ? String(res.bonus).padStart(2, '0') : undefined;
        rejectionRetries = res.rejectionRetries;
      } else if (format === 'quick-5-35') {
        poolSize = 35;
        formatLabel = '5 / 35 Quick Draw';
        const res = drawNumbersFromRange({
          min: 1,
          max: 35,
          count: 5,
          includeBonus: false,
          algorithm,
          seed,
        });
        results = res.values.map((n) => String(n).padStart(2, '0'));
        rejectionRetries = res.rejectionRetries;
      } else {
        formatLabel = 'Event Raffle';
        const list = parseParticipantList(participantsText);
        if (list.length === 0) {
          throw new Error('Enter at least one participant name before running a raffle draw.');
        }
        poolSize = list.length;
        const res = drawRaffleWinners({
          participants: list,
          winnerCount,
          algorithm,
          seed,
        });
        results = res.winners;
        rejectionRetries = res.rejectionRetries;
      }

      const payload = JSON.stringify({
        format,
        algorithm,
        seed: algorithm === 'seeded-prng' ? seed : 'web-crypto-csprng',
        timestampIso,
        results,
        bonus,
      });
      const commitmentHash = await computeCommitmentHash(payload);

      const record: DrawRecord = {
        id: `draw-${Date.now()}`,
        format,
        formatLabel,
        algorithm,
        seed: algorithm === 'seeded-prng' ? seed : undefined,
        results,
        bonus,
        poolSize,
        timestampIso,
        commitmentHash,
        rejectionRetries,
      };

      // Brief crisp visual settle for reveal animation
      await new Promise((resolve) => window.setTimeout(resolve, 160));
      setActiveDraw(record);
      setHistory((prev) => [record, ...prev].slice(0, 20));
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to execute draw.');
    } finally {
      setIsDrawing(false);
    }
  }

  function handleRunUniformityTest() {
    const res = runUniformitySimulation(1000, 10, algorithm, seed);
    setSimResult(res);
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(history, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `touchline-draw-log-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxBinCount = simResult ? Math.max(...simResult.bins.map((b) => b.count), 120) : 120;

  return (
    <div className="space-y-8">
      {/* Header Banner with editorial ceramic/steel sphere photography */}
      <section className="grid grid-cols-1 items-stretch overflow-hidden border border-[#DFE3E8] bg-white lg:grid-cols-12">
        <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-7">
          <div>
            <p className="text-xs text-[#687584]">
              Educational & Event Utility · Client-Side CSPRNG / PRNG · Zero Monetary Value
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold tracking-tight text-[#11161C] sm:text-4xl">
              Open Raffle & Draw Visualizer
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#4E5B69]">
              Run verifiable number draws and participant raffles directly in your browser using
              Web Crypto rejection sampling (no modulo bias) or a reproducible Mulberry32 seed. No
              ticket sales, wagers, or payouts.
            </p>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'lotto-6-49', label: '6 / 49 Numbers' },
                { id: 'quick-5-35', label: '5 / 35 Quick' },
                { id: 'raffle', label: 'Event Raffle' },
              ] as { id: DrawFormat; label: string }[]
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setFormat(opt.id);
                  setErrorMsg(null);
                }}
                className={`whitespace-nowrap border px-4 py-2 text-xs font-semibold transition-colors ${
                  format === opt.id
                    ? 'border-[#11161C] bg-[#11161C] text-white'
                    : 'border-[#DFE3E8] bg-[#FAFBFB] text-[#4E5B69] hover:border-[#11161C] hover:text-[#11161C]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative min-h-[200px] border-t border-[#DFE3E8] lg:col-span-5 lg:border-l lg:border-t-0">
          <img
            src={HERO_MEDIA.drawStudio}
            alt="Minimalist matte ceramic and steel numbered draw spheres in a geometric tray"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        </div>
      </section>

      {/* Main Workspace */}
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Controls & Reveal Stage */}
        <section className="space-y-6 lg:col-span-8">
          <div className="border border-[#DFE3E8] bg-white p-6">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#11161C]">
                  Randomness Source
                </label>
                <div className="flex gap-1 bg-[#E9ECEF] p-1">
                  <button
                    type="button"
                    onClick={() => setAlgorithm('csprng')}
                    className={`flex-1 whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition-colors ${
                      algorithm === 'csprng'
                        ? 'bg-white text-[#11161C]'
                        : 'text-[#4E5B69] hover:text-[#11161C]'
                    }`}
                  >
                    CSPRNG (Crypto)
                  </button>
                  <button
                    type="button"
                    onClick={() => setAlgorithm('seeded-prng')}
                    className={`flex-1 whitespace-nowrap px-3 py-1.5 text-xs font-semibold transition-colors ${
                      algorithm === 'seeded-prng'
                        ? 'bg-white text-[#11161C]'
                        : 'text-[#4E5B69] hover:text-[#11161C]'
                    }`}
                  >
                    Seeded PRNG
                  </button>
                </div>
              </div>

              {algorithm === 'seeded-prng' ? (
                <div className="space-y-2">
                  <label htmlFor="draw-seed" className="block text-xs font-semibold text-[#11161C]">
                    Deterministic Seed
                  </label>
                  <input
                    id="draw-seed"
                    type="text"
                    value={seed}
                    onChange={(e) => setSeed(e.target.value)}
                    placeholder="e.g. event-2026-round-1"
                    className="h-9 w-full border border-[#DFE3E8] bg-white px-3 font-mono-num text-xs text-[#11161C] focus:border-[#0F6B46] focus:outline-none"
                  />
                </div>
              ) : (
                <div className="flex items-end pb-1.5 text-xs text-[#4E5B69]">
                  Uses <code className="mx-1 font-mono text-[#11161C]">crypto.getRandomValues</code>
                  with rejection sampling.
                </div>
              )}
            </div>

            {format === 'lotto-6-49' && (
              <label className="mt-4 inline-flex items-center gap-2 text-xs text-[#4E5B69]">
                <input
                  type="checkbox"
                  checked={includeBonus}
                  onChange={(e) => setIncludeBonus(e.target.checked)}
                  className="h-4 w-4 accent-[#0F6B46]"
                />
                Include bonus ball (unique from main 6)
              </label>
            )}

            {format === 'raffle' && (
              <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#EDF0F2] pt-5 sm:grid-cols-4">
                <div className="sm:col-span-3">
                  <label
                    htmlFor="raffle-participants"
                    className="block text-xs font-semibold text-[#11161C]"
                  >
                    Participant List (comma or newline separated, auto-deduplicated)
                  </label>
                  <textarea
                    id="raffle-participants"
                    rows={4}
                    value={participantsText}
                    onChange={(e) => setParticipantsText(e.target.value)}
                    className="mt-1.5 w-full border border-[#DFE3E8] bg-white p-3 text-xs text-[#11161C] focus:border-[#0F6B46] focus:outline-none"
                  />
                  <p className="mt-1 text-[11px] text-[#687584]">
                    {parseParticipantList(participantsText).length} unique entries detected.
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="raffle-winners"
                    className="block text-xs font-semibold text-[#11161C]"
                  >
                    Winner Count
                  </label>
                  <input
                    id="raffle-winners"
                    type="number"
                    min={1}
                    max={25}
                    value={winnerCount}
                    onChange={(e) => setWinnerCount(Number.parseInt(e.target.value, 10) || 1)}
                    className="mt-1.5 h-10 w-full border border-[#DFE3E8] bg-white px-3 font-mono-num text-sm text-[#11161C] focus:border-[#0F6B46] focus:outline-none"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="mt-4 text-xs font-medium text-[#B42318]">
                {errorMsg}
              </p>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#EDF0F2] pt-5">
              <button
                type="button"
                disabled={isDrawing}
                onClick={handleRunDraw}
                className="inline-flex min-h-[42px] items-center gap-2 whitespace-nowrap bg-[#0F6B46] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B5638] disabled:opacity-60"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                {isDrawing ? 'Drawing...' : 'Run Draw'}
              </button>
              <button
                type="button"
                onClick={handleRunUniformityTest}
                className="inline-flex min-h-[42px] items-center whitespace-nowrap border border-[#DFE3E8] bg-white px-4 py-2 text-xs font-semibold text-[#11161C] transition-colors hover:border-[#11161C]"
              >
                Run 1,000 Sample Test
              </button>
            </div>
          </div>

          {/* Draw Reveal Output */}
          <div className="border border-[#DFE3E8] bg-white p-6" aria-live="polite">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EDF0F2] pb-3">
              <h2 className="font-display text-xl font-bold text-[#11161C]">Latest Draw Output</h2>
              {activeDraw && (
                <span className="text-xs text-[#687584]">
                  {activeDraw.formatLabel} · Pool {activeDraw.poolSize} ·{' '}
                  {activeDraw.algorithm === 'csprng' ? 'CSPRNG' : `Seed "${activeDraw.seed}"`}
                </span>
              )}
            </div>

            {!activeDraw ? (
              <div className="py-10 text-center">
                <p className="text-sm text-[#4E5B69]">
                  Select a draw format and press <strong>Run Draw</strong> to generate unbiased
                  results with a SHA-256 verification digest.
                </p>
              </div>
            ) : (
              <div className="space-y-5 pt-5">
                {activeDraw.format === 'raffle' ? (
                  <ol className="divide-y divide-[#EDF0F2] border-y border-[#DFE3E8]">
                    {activeDraw.results.map((winner, idx) => (
                      <li
                        key={`${winner}-${idx}`}
                        className="animate-ball-reveal flex items-center justify-between py-3 text-sm"
                        style={{ animationDelay: `${idx * 45}ms` }}
                      >
                        <span className="font-medium text-[#11161C]">{winner}</span>
                        <span className="font-mono-num text-xs text-[#0F6B46]">
                          Winner #{idx + 1}
                        </span>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className="flex flex-wrap items-center gap-3">
                    {activeDraw.results.map((num, idx) => (
                      <div
                        key={`${activeDraw.id}-${num}`}
                        className="animate-ball-reveal flex h-14 w-14 items-center justify-center rounded-full border border-[#11161C] bg-[#11161C] font-mono-num text-lg font-semibold text-white"
                        style={{ animationDelay: `${idx * 55}ms` }}
                      >
                        {num}
                      </div>
                    ))}
                    {activeDraw.bonus && (
                      <>
                        <span className="px-1 text-xs text-[#687584]" aria-hidden="true">
                          +
                        </span>
                        <div
                          className="animate-ball-reveal flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-[#0F6B46] bg-[#EAF4EF] font-mono-num text-lg font-semibold text-[#0F6B46]"
                          style={{ animationDelay: `${activeDraw.results.length * 55}ms` }}
                          title="Bonus ball"
                        >
                          {activeDraw.bonus}
                        </div>
                      </>
                    )}
                  </div>
                )}

                <dl className="grid grid-cols-1 gap-3 border-t border-[#EDF0F2] pt-4 text-xs sm:grid-cols-2">
                  <div>
                    <dt className="text-[#687584]">SHA-256 Verification Digest</dt>
                    <dd className="mt-1 break-all font-mono-num text-[11px] text-[#11161C]">
                      {activeDraw.commitmentHash}
                    </dd>
                  </div>
                  <div className="sm:text-right">
                    <dt className="text-[#687584]">Rejection Sampling Retries</dt>
                    <dd className="mt-1 font-mono-num text-[#11161C]">
                      {activeDraw.rejectionRetries} discarded (modulo bias prevented)
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>

          {/* Uniformity Histogram */}
          {simResult && (
            <div className="border border-[#DFE3E8] bg-white p-6">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-[#11161C]">
                    Distribution Uniformity Check (1,000 Samples)
                  </h2>
                  <p className="text-xs text-[#687584]">
                    Expected count per bucket: 100.0 · χ² ={' '}
                    <span className="font-mono-num text-[#11161C]">{simResult.chiSquare}</span> ·
                    Max deviation{' '}
                    <span className="font-mono-num text-[#11161C]">
                      {simResult.maxDeviationPct}%
                    </span>
                  </p>
                </div>
              </div>

              <svg
                viewBox="0 0 560 170"
                className="h-44 w-full"
                role="img"
                aria-label="Bar chart of 1000 sampled values across 10 buckets"
              >
                {/* Expected line at 100 */}
                {(() => {
                  const expectedY = 140 - (100 / maxBinCount) * 120;
                  return (
                    <line
                      x1={24}
                      x2={550}
                      y1={expectedY}
                      y2={expectedY}
                      stroke="#0F6B46"
                      strokeDasharray="4 4"
                      strokeWidth="1.5"
                    />
                  );
                })()}
                {simResult.bins.map((bin, idx) => {
                  const h = Math.max(4, (bin.count / maxBinCount) * 120);
                  const x = 32 + idx * 51;
                  const y = 140 - h;
                  return (
                    <g key={bin.bucket}>
                      <rect x={x} y={y} width={34} height={h} fill="#11161C" opacity={0.86} />
                      <text
                        x={x + 17}
                        y={y - 5}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#4E5B69"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        {bin.count}
                      </text>
                      <text
                        x={x + 17}
                        y={156}
                        textAnchor="middle"
                        fontSize="10"
                        fill="#687584"
                        fontFamily="IBM Plex Mono, monospace"
                      >
                        B{bin.bucket}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          )}
        </section>

        {/* History Log & Educational Note */}
        <aside className="space-y-6 lg:col-span-4">
          <div className="border border-[#DFE3E8] bg-white">
            <div className="flex items-center justify-between gap-2 border-b border-[#DFE3E8] px-5 py-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#11161C]">Draw Log</h2>
                <p className="text-xs text-[#687584]">{history.length} saved locally</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={handleExportJson}
                  aria-label="Export draw history as JSON"
                  className="flex h-8 w-8 items-center justify-center border border-[#DFE3E8] text-[#11161C] hover:border-[#11161C] disabled:opacity-40"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={history.length === 0}
                  onClick={() => setHistory([])}
                  aria-label="Clear draw history"
                  className="flex h-8 w-8 items-center justify-center border border-[#DFE3E8] text-[#11161C] hover:border-[#B42318] hover:text-[#B42318] disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {history.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-[#687584]">
                Completed draws appear here with their SHA-256 verification digest.
              </p>
            ) : (
              <ul className="max-h-[420px] divide-y divide-[#EDF0F2] overflow-y-auto">
                {history.map((item) => (
                  <li key={item.id} className="space-y-1 px-5 py-3.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-[#11161C]">{item.formatLabel}</span>
                      <span className="font-mono-num text-[11px] text-[#687584]">
                        {new Date(item.timestampIso).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                          second: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="font-mono-num text-[#11161C]">
                      {item.results.join(', ')}
                      {item.bonus ? ` + ${item.bonus}` : ''}
                    </p>
                    <p className="truncate font-mono-num text-[10px] text-[#687584]">
                      SHA-256: {item.commitmentHash}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="border border-[#DFE3E8] bg-white p-5">
            <h3 className="font-display text-lg font-semibold text-[#11161C]">
              Why Rejection Sampling?
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#4E5B69]">
              A naive <code>rand % N</code> introduces slight modulo bias whenever 2³² is not evenly
              divisible by <em>N</em>. Touchline discards candidates above the largest multiple of{' '}
              <em>N</em> inside 2³² so every outcome has strictly equal probability.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
