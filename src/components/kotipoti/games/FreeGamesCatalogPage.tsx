import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ExternalLink, Gamepad2, Globe2, RefreshCw, Search } from 'lucide-react';
import { fetchFreePcGames, type FreeGamesResult, type FreeToGameItem } from '../../../services/freeToGameService';

interface FreeGamesCatalogPageProps {
  onBackHome: () => void;
}

export function FreeGamesCatalogPage({ onBackHome }: FreeGamesCatalogPageProps) {
  const [data, setData] = useState<FreeGamesResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [genre, setGenre] = useState('All');
  const [query, setQuery] = useState('');

  async function load(force = false) {
    setLoading(true);
    const result = await fetchFreePcGames(force);
    setData(result);
    setLoading(false);
  }

  useEffect(() => {
    void load(false);
  }, []);

  const genres = useMemo(() => {
    const list = new Set<string>(['All']);
    (data?.games ?? []).forEach((g) => list.add(g.genre));
    return Array.from(list).slice(0, 10);
  }, [data]);

  const filtered = useMemo<FreeToGameItem[]>(() => {
    const q = query.trim().toLowerCase();
    return (data?.games ?? []).filter((g) => {
      const genreOk = genre === 'All' || g.genre === genre;
      const queryOk =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.genre.toLowerCase().includes(q) ||
        g.publisher.toLowerCase().includes(q);
      return genreOk && queryOk;
    });
  }, [data, genre, query]);

  const sourceLabel =
    data?.source === 'live-api'
      ? `FreeToGame Live API · ${data.fetchedAt}`
      : data?.source === 'cached'
        ? `FreeToGame Cached · ${data.fetchedAt}`
        : 'Offline Fallback';

  return (
    <div className="space-y-4 pb-8">
      {/* Header Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#12334F] via-[#172145] to-[#0D0F21] p-4 shadow-xl">
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="হোমে ফিরুন"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 text-xs font-bold text-white"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            ফিরুন
          </button>

          <button
            type="button"
            onClick={() => void load(true)}
            disabled={loading}
            aria-label="API রিফ্রেশ করুন"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#22D3EE]/40 bg-[#22D3EE]/15 px-3 text-xs font-bold text-[#22D3EE] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            রিফ্রেশ
          </button>
        </div>

        <div className="mt-4 space-y-1">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-black/35 px-2.5 py-0.5 text-[10px] font-bold text-[#22D3EE]">
            <Globe2 className="h-3 w-3" aria-hidden="true" />
            {sourceLabel}
          </p>
          <h1 className="text-xl font-extrabold text-white">ফ্রি PC গেমস ক্যাটালগ (Open API)</h1>
          <p className="text-xs leading-relaxed text-slate-300">
            FreeToGame পাবলিক API থেকে সরাসরি লোড করা রিয়েল ফ্রি-টু-প্লে পিসি গেমসের তালিকা।
          </p>
        </div>
      </section>

      {/* Search */}
      <label className="flex items-center gap-2 rounded-2xl border border-white/15 bg-white/5 px-3 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="গেমের নাম, জঁরা বা পাবলিশার খুঁজুন..."
          className="w-full bg-transparent text-xs text-white placeholder:text-slate-400 focus:outline-none"
        />
      </label>

      {/* Genre Pills */}
      <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
        {genres.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-xs font-bold transition-colors ${
              genre === g
                ? 'border-[#22D3EE] bg-[#22D3EE]/20 text-[#22D3EE]'
                : 'border-white/10 bg-white/5 text-slate-300'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-2 gap-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="h-52 animate-pulse rounded-2xl bg-white/10" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="kotipoti-glass rounded-2xl p-8 text-center text-xs text-slate-300">
          এই সার্চে কোনো গেম পাওয়া যায়নি।
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {filtered.map((game) => (
            <article
              key={game.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#121026]/95 transition-transform hover:-translate-y-0.5 hover:border-[#22D3EE]/45"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/50">
                <img
                  src={game.thumbnail}
                  alt={game.title}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-1.5 top-1.5 rounded-full bg-black/75 px-2 py-0.5 text-[9px] font-bold text-[#FDE68A]">
                  {game.genre}
                </span>
              </div>
              <div className="flex flex-1 flex-col justify-between gap-2 p-2.5">
                <div className="space-y-1">
                  <h2 className="line-clamp-1 text-xs font-extrabold text-white">{game.title}</h2>
                  <p className="line-clamp-2 text-[10px] leading-relaxed text-slate-400">
                    {game.short_description}
                  </p>
                </div>
                <div className="space-y-1.5 pt-1">
                  <p className="truncate text-[9px] text-slate-500">
                    <Gamepad2 className="mr-1 inline h-3 w-3 text-[#22D3EE]" aria-hidden="true" />
                    {game.platform}
                  </p>
                  <a
                    href={game.game_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[32px] w-full items-center justify-center gap-1 rounded-xl bg-gradient-to-r from-[#22D3EE] to-[#0EA5E9] px-2 text-[10px] font-extrabold text-[#06121F]"
                  >
                    গেম পেজ খুলুন
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
