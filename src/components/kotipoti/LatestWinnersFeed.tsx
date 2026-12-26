import { Sparkles, Trophy } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';

const THUMB_MAP: Record<string, string> = {
  'boxing king': '/assets/aistudio/images__15__7f922c8d.jpeg',
  'mega ace': '/assets/aistudio/images__16__f4c2fc10.jpeg',
  'wild bounty': '/assets/aistudio/images__11__261c46d4.jpeg',
  'ice fishing': '/assets/aistudio/Screenshot_20261226-200648_69978c8f.png',
};

function resolveThumb(title: string, explicit?: string): string | undefined {
  if (explicit && explicit.trim()) return explicit.trim();
  const lower = title.toLowerCase();
  for (const [k, url] of Object.entries(THUMB_MAP)) {
    if (lower.includes(k)) return url;
  }
  return undefined;
}

/**
 * Displays ONLY real winner entries added via the Admin Panel (`latestWinners`).
 * Zero demo data or fabricated entries.
 */
export function LatestWinnersFeed() {
  const { latestWinners } = useKotipoti();

  if (latestWinners.length === 0) return null;

  return (
    <section
      aria-label="সর্বশেষ বিজয়ী"
      className="overflow-hidden rounded-3xl border border-amber-400/35 bg-gradient-to-b from-[#2B090C] via-[#1C0608] to-[#120305] shadow-[0_14px_34px_rgba(0,0,0,0.45)]"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-amber-400/20 bg-gradient-to-r from-[#3B0A10] via-[#4D0F16] to-[#3B0A10] px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE047] to-[#D97706] shadow">
            <Trophy className="h-3.5 w-3.5 text-[#3B0A10]" />
          </span>
          <h3 className="font-display text-sm font-black tracking-wide text-[#FEF08A]">
            সর্বশেষ বিজয়ী
          </h3>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-2 py-0.5 text-[9.5px] font-bold text-emerald-300">
          <Sparkles className="h-2.5 w-2.5" /> ভেরিফায়েড
        </span>
      </div>

      {/* Admin-only Winner Rows */}
      <div className="space-y-2 p-2.5">
        {latestWinners.map((w, idx) => {
          const thumb = resolveThumb(w.gameTitle, w.imageUrl);
          return (
            <div
              key={w.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-amber-400/20 bg-gradient-to-r from-[#4C1116]/95 via-[#5E161C]/90 to-[#360A0E] px-3 py-2.5 shadow-inner"
            >
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[11px] font-black shadow ${
                    idx === 0
                      ? 'bg-gradient-to-b from-[#FEF08A] to-[#D97706] text-[#3B0A10]'
                      : idx === 1
                        ? 'bg-gradient-to-b from-slate-100 to-slate-400 text-slate-900'
                        : idx === 2
                          ? 'bg-gradient-to-b from-amber-300 to-amber-700 text-white'
                          : 'bg-white/10 text-amber-200'
                  }`}
                >
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-extrabold text-white">
                      {w.maskedName}
                    </span>
                    <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-[1px] text-[9px] font-bold text-amber-200">
                      জয়ী
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-rose-100/80">
                    {w.gameTitle}
                  </p>
                  <p className="font-mono-num mt-0.5 text-sm font-black tracking-tight text-[#FDE047]">
                    ৳ {w.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </p>
                </div>
              </div>

              {thumb ? (
                <img
                  src={thumb}
                  alt={w.gameTitle}
                  className="h-14 w-14 shrink-0 rounded-xl border border-amber-400/45 object-cover shadow-md"
                />
              ) : (
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-amber-400/35 bg-gradient-to-br from-amber-500/20 to-black/40">
                  <Trophy className="h-6 w-6 text-[#FDE047]" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
