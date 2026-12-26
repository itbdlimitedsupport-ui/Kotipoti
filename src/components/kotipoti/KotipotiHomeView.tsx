import { useEffect, useMemo, useState } from 'react';
import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Cherry,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Crown,
  Dices,
  Fish,
  Flame,
  Gamepad2,
  Heart,
  Megaphone,
  Plane,
  Spade,
  Ticket,
} from 'lucide-react';
import {
  CATEGORIES,
  KOTIPOTI_ASSETS,
  MODULE_ITEMS,
  type BannerActionType,
  type KotipotiCategory,
  type KotipotiModuleItem,
  type PlayableGameId,
} from '../../data/kotipotiData';
import { useKotipoti } from '../../context/KotipotiContext';
import type { Match } from '../../types/sports';
import { GameCardArt } from './GameCardArt';
import { LatestWinnersFeed } from './LatestWinnersFeed';

interface KotipotiHomeViewProps {
  matches: Match[];
  onSelectItem: (item: KotipotiModuleItem) => void;
  onOpenGame: (gameId: PlayableGameId) => void;
  onOpenSportsHub: (tab?: 'matches' | 'predictor') => void;
  onOpenDrawStudio: () => void;
  onOpenWallet: () => void;
  onOpenWithdraw?: () => void;
  onOpenRewards: () => void;
  onOpenMyRewards?: () => void;
  onOpenPromotions: () => void;
}

const STUDIO_FILTERS = [
  { id: 'all', label: 'সব' },
  { id: 'jili', label: 'JILI' },
  { id: 'pg', label: 'PG' },
  { id: 'fc', label: 'FC' },
  { id: 'bng', label: 'BNG' },
] as const;

type StudioFilterId = (typeof STUDIO_FILTERS)[number]['id'];

function CategoryRailIcon({ id, active }: { id: KotipotiCategory; active: boolean }) {
  const cls = `h-5 w-5 ${active ? 'text-white drop-shadow' : 'text-amber-300'}`;
  switch (id) {
    case 'hot':
      return <Flame className={cls} />;
    case 'slots':
      return <Cherry className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-rose-400'} />;
    case 'fishing':
      return <Fish className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-cyan-300'} />;
    case 'live':
      return <Dices className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-sky-300'} />;
    case 'sports':
      return <Crown className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-amber-300'} />;
    case 'poker':
      return <Spade className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-rose-300'} />;
    case 'crash':
      return <Plane className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-sky-300'} />;
    case 'lottery':
      return <Ticket className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-emerald-300'} />;
    default:
      return <Gamepad2 className={active ? 'h-5 w-5 text-white' : 'h-5 w-5 text-violet-300'} />;
  }
}

export function KotipotiHomeView({
  onSelectItem,
  onOpenGame,
  onOpenSportsHub,
  onOpenWallet,
  onOpenWithdraw,
  onOpenRewards,
  onOpenMyRewards,
  onOpenPromotions,
}: KotipotiHomeViewProps) {
  const { favorites, toggleFavorite, profile, appSettings, banners, sportsMatches } = useKotipoti();
  const [activeSlide, setActiveSlide] = useState(0);
  const [activeCategory, setActiveCategory] = useState<KotipotiCategory>('hot');
  const [studioFilter, setStudioFilter] = useState<StudioFilterId>('all');
  const [visibleCount, setVisibleCount] = useState<number>(12);
  const [brokenImgs, setBrokenImgs] = useState<Record<string, boolean>>({});

  const activeBanners = useMemo(
    () => banners.filter((b) => b.active && Boolean(b.imageUrl)).sort((a, b) => a.sortOrder - b.sortOrder),
    [banners],
  );

  useEffect(() => {
    if (activeBanners.length <= 1) return;
    const id = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % activeBanners.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [activeBanners.length]);

  const safeSlide = activeBanners.length > 0 ? activeSlide % activeBanners.length : 0;
  const currentBanner = activeBanners[safeSlide];

  function handleBannerClick(action: BannerActionType) {
    if (action === 'deposit') onOpenWallet();
    else if (action === 'rewards') (onOpenMyRewards ?? onOpenRewards)();
    else if (action === 'sports') onOpenSportsHub('matches');
    else if (action === 'promotions') onOpenPromotions();
    else onOpenGame('wild-bounty');
  }

  const filteredItems = useMemo(() => {
    const byCat =
      activeCategory === 'hot'
        ? MODULE_ITEMS
        : MODULE_ITEMS.filter((item) => item.category === activeCategory);
    const byStudio =
      studioFilter === 'all'
        ? byCat
        : byCat.filter((item) => {
            const hay = `${item.provider} ${item.titleEn} ${item.titleBn} ${item.id}`.toLowerCase();
            return hay.includes(studioFilter);
          });
    return byStudio.filter((i) => !i.gameId || !appSettings.disabledGames.includes(i.gameId));
  }, [activeCategory, studioFilter, appSettings.disabledGames]);

  // Only show real Admin-created open matches — zero demo Arsenal/Liverpool/Bangladesh fixtures
  const liveSportsTeaser = useMemo(
    () => sportsMatches.filter((m) => m.status === 'open').slice(0, 2),
    [sportsMatches],
  );

  const isEn = profile?.language === 'en';

  return (
    <div className="-mx-3 -mt-4 space-y-3 bg-gradient-to-b from-[#0A4F36] via-[#063A27] to-[#042419] px-2.5 pt-2.5 pb-6 sm:-mx-5 sm:px-4">
      {/* Admin-editable sliding marquee announcement strip */}
      {appSettings.announcement && (
        <div className="flex items-center gap-2 rounded-xl border border-[#FDE68A]/25 bg-[#04281B]/90 px-3 py-1.5 text-[11px] text-amber-100">
          <Megaphone className="h-3.5 w-3.5 shrink-0 text-[#FDE68A]" aria-hidden="true" />
          <div className="marquee-wrapper min-w-0 flex-1 overflow-hidden">
            <div className="animate-kotipoti-marquee flex w-max items-center whitespace-nowrap">
              <span className="pr-12 leading-snug">{appSettings.announcement}</span>
              <span className="pr-12 leading-snug" aria-hidden="true">{appSettings.announcement}</span>
            </div>
          </div>
        </div>
      )}

      {/* Full-width 3:1 Kotipoti Bengali Banner Carousel */}
      {currentBanner && (
        <section aria-label="প্রমো ব্যানার" className="space-y-1.5">
          <button
            type="button"
            onClick={() => handleBannerClick(currentBanner.action)}
            className="group relative block aspect-[3/1] w-full overflow-hidden rounded-2xl border border-[#FDE68A]/35 bg-[#04281B] shadow-[0_10px_28px_rgba(0,0,0,0.45)] focus:outline-none focus:ring-2 focus:ring-[#FDE68A]"
          >
            <img
              src={currentBanner.imageUrl}
              alt={currentBanner.title}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          </button>

          {activeBanners.length > 1 && (
            <div className="flex items-center justify-center gap-1.5">
              {activeBanners.map((b, idx) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={`ব্যানার ${idx + 1}: ${b.title}`}
                  onClick={() => setActiveSlide(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === safeSlide ? 'w-6 bg-[#FDE68A]' : 'w-1.5 bg-white/30 hover:bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}
        </section>
      )}

      {/* Side-by-side red Deposit & Withdraw buttons matching emerald reference */}
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenWallet}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#FCA5A5]/45 bg-gradient-to-b from-[#FF5E47] via-[#E53928] to-[#B91C1C] text-sm font-black text-white shadow-[0_6px_16px_rgba(185,28,28,0.42),inset_0_1px_0_rgba(255,255,255,0.4)] transition-transform active:scale-[0.98]"
        >
          <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
          {isEn ? 'Deposit' : 'ডিপোজিট'}
        </button>
        <button
          type="button"
          onClick={onOpenWithdraw ?? onOpenWallet}
          className="flex h-11 items-center justify-center gap-2 rounded-full border border-[#FCA5A5]/45 bg-gradient-to-b from-[#FF5E47] via-[#E53928] to-[#B91C1C] text-sm font-black text-white shadow-[0_6px_16px_rgba(185,28,28,0.42),inset_0_1px_0_rgba(255,255,255,0.4)] transition-transform active:scale-[0.98]"
        >
          <ArrowUpFromLine className="h-4 w-4" aria-hidden="true" />
          {isEn ? 'Withdraw' : 'উত্তোলন'}
        </button>
      </div>

      {/* Main Emerald Lobby Split: Left Vertical Category Rail + Right Studio Bar & 3-Col Grid */}
      <div className="flex items-start gap-2">
        {/* Left Vertical Category Rail */}
        <aside
          aria-label="ক্যাটাগরি মেনু"
          className="sticky top-[62px] flex w-[68px] shrink-0 flex-col gap-1.5 rounded-2xl border border-emerald-400/15 bg-[#032318]/90 p-1.5 shadow-inner"
        >
          {CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setActiveCategory(cat.id);
                  setStudioFilter('all');
                  setVisibleCount(12);
                }}
                className={`relative flex flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-[10px] font-bold transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#BE123C] text-white shadow-[0_6px_14px_rgba(225,29,72,0.45)]'
                    : 'bg-[#083B29]/75 text-emerald-100/85 hover:bg-[#0D4F37] hover:text-white'
                }`}
              >
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                    active ? 'bg-white/20' : 'bg-[#042318]'
                  }`}
                >
                  <CategoryRailIcon id={cat.id} active={active} />
                </span>
                <span className="max-w-full truncate leading-tight">
                  {isEn ? cat.labelEn : cat.labelBn}
                </span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-[7px] top-1/2 h-0 w-0 -translate-y-1/2 border-y-[6px] border-l-[7px] border-y-transparent border-l-[#FDE047]"
                  />
                )}
              </button>
            );
          })}
        </aside>

        {/* Right Pane: Studio Strip + Live Sports Teaser + 3-Col Illustrated Grid */}
        <div className="min-w-0 flex-1 space-y-2.5">
          {/* Studio Filter Strip */}
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto rounded-xl border border-emerald-400/20 bg-[#04281B]/95 p-1">
            {STUDIO_FILTERS.map((st) => {
              const active = studioFilter === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => {
                    setStudioFilter(st.id);
                    setVisibleCount(12);
                  }}
                  className={`min-h-[34px] shrink-0 rounded-lg px-3 text-xs font-black tracking-wide transition-all ${
                    active
                      ? 'bg-gradient-to-b from-[#FF5E47] to-[#DC2626] text-white shadow'
                      : 'text-emerald-100/80 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {st.label}
                </button>
              );
            })}
          </div>

          {/* Compact Live Cricket / Football Strip */}
          {liveSportsTeaser.length > 0 && (activeCategory === 'hot' || activeCategory === 'sports') && (
            <section className="space-y-1.5">
              <div className="flex items-center justify-between px-0.5">
                <h2 className="text-xs font-bold text-[#FDE68A]">লাইভ ক্রিকেট ও ফুটবল</h2>
                <button
                  type="button"
                  onClick={() => onOpenSportsHub('matches')}
                  className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-200 hover:underline"
                >
                  সব ম্যাচ
                  <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {liveSportsTeaser.map((match) => (
                  <button
                    key={match.id}
                    type="button"
                    onClick={() => onOpenSportsHub('matches')}
                    className="relative overflow-hidden rounded-xl border border-emerald-300/20 bg-[#042318] p-2.5 text-left transition-colors hover:border-[#FDE047]/60"
                  >
                    <img
                      src={match.sport === 'cricket' ? KOTIPOTI_ASSETS.cricketHero : KOTIPOTI_ASSETS.footballHero}
                      alt=""
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20"
                    />
                    <div className="relative space-y-0.5">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="font-bold text-rose-300">{match.kickoffText || 'লাইভ'}</span>
                        <span className="truncate text-emerald-200/80">{match.league}</span>
                      </div>
                      <div className="flex items-baseline justify-between text-xs font-bold text-white">
                        <span className="truncate">{match.homeTeam} vs {match.awayTeam}</span>
                        {match.liveScore && (
                          <span className="font-mono-num shrink-0 text-[#FDE68A]">{match.liveScore}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[10px] font-bold text-emerald-200">
                        <span>{match.homeMultiplier.toFixed(2)}×</span>
                        {match.drawMultiplier > 0 && <span>ড্র {match.drawMultiplier.toFixed(2)}×</span>}
                        <span>{match.awayMultiplier.toFixed(2)}×</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* 3-Column Visual Game Grid */}
          <section aria-label="সব গেমস">
            {filteredItems.length === 0 ? (
              <div className="rounded-2xl border border-emerald-400/20 bg-[#04281B]/70 p-6 text-center text-xs text-emerald-100/80">
                এই ফিল্টারে কোনো গেম পাওয়া যায়নি।
              </div>
            ) : (
              <>
                <div className="grid grid-cols-3 gap-2">
                  {filteredItems.slice(0, visibleCount).map((item) => {
                  const isFav = favorites.includes(item.id);
                  const hasPhoto = Boolean(item.image && !brokenImgs[item.id]);
                  const pLow = item.provider.toLowerCase();
                  const studioTag = pLow.includes('jili')
                    ? 'JILI'
                    : pLow.includes('pg ')
                      ? 'PG'
                      : pLow.includes('fc ')
                        ? 'FC'
                        : pLow.includes('bng')
                          ? 'BNG'
                          : pLow.includes('poker')
                            ? 'PKR'
                            : pLow.includes('royal')
                              ? 'VIP'
                              : pLow.includes('lottery')
                                ? 'LTO'
                                : pLow.includes('api')
                                  ? 'API'
                                  : '';

                  return (
                    <article key={item.id} className="group flex flex-col">
                      <div className="relative overflow-hidden rounded-xl border border-emerald-300/25 bg-[#042318] shadow-[0_6px_14px_rgba(0,0,0,0.35)] transition-transform group-hover:-translate-y-0.5 group-hover:border-[#FDE047]/70">
                        <button
                          type="button"
                          onClick={() => onSelectItem(item)}
                          className="relative block aspect-square w-full overflow-hidden text-left"
                        >
                          {hasPhoto ? (
                            <img
                              src={item.image}
                              alt={item.titleBn}
                              onError={() =>
                                setBrokenImgs((prev) => ({ ...prev, [item.id]: true }))
                              }
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <GameCardArt item={item} />
                          )}

                          {/* Corner studio badge */}
                          {studioTag && (
                            <span className="absolute right-1 top-1 rounded bg-black/70 px-1 py-[1px] text-[8px] font-black tracking-tight text-[#FDE047]">
                              {studioTag}
                            </span>
                          )}

                          {item.badge && (
                            <span className="absolute left-1 top-1 rounded bg-[#DC2626]/95 px-1.5 py-[1px] text-[7.5px] font-extrabold text-white shadow">
                              {item.badge}
                            </span>
                          )}
                        </button>

                        {/* Heart Favorite Button on bottom-right matching screenshot */}
                        <button
                          type="button"
                          onClick={() => void toggleFavorite(item)}
                          aria-label={`${item.titleBn} পছন্দ টগল`}
                          className="absolute bottom-1 right-1 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-black/45 backdrop-blur-[2px]"
                        >
                          <Heart
                            className={`h-3.5 w-3.5 ${
                              isFav
                                ? 'fill-rose-500 text-rose-500'
                                : 'fill-white/90 text-white'
                            }`}
                          />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onSelectItem(item)}
                        className="mt-1 truncate px-0.5 text-center text-[10.5px] font-bold leading-snug text-emerald-50 hover:text-[#FDE047]"
                      >
                        {isEn ? item.titleEn : item.titleBn}
                      </button>
                    </article>
                  );
                })}
                </div>

                {filteredItems.length > 12 && (
                  <div className="mt-3 flex items-center justify-center">
                    {visibleCount < filteredItems.length ? (
                      <button
                        type="button"
                        onClick={() => setVisibleCount((prev) => Math.min(filteredItems.length, prev + 12))}
                        className="inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full border border-[#FDE047]/45 bg-gradient-to-r from-[#0B4F37] via-[#0F6B4A] to-[#0B4F37] px-5 text-xs font-extrabold text-[#FEF08A] shadow-md transition-transform hover:brightness-110 active:scale-95"
                      >
                        <ChevronDown className="h-4 w-4" />
                        {isEn
                          ? `More Games (+${filteredItems.length - visibleCount})`
                          : `আরো গেম দেখুন (+${filteredItems.length - visibleCount}টি)`}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setVisibleCount(12)}
                        className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-emerald-400/35 bg-[#04281B] px-5 text-xs font-bold text-emerald-100 transition-colors hover:border-[#FDE047]/50"
                      >
                        <ChevronUp className="h-4 w-4" />
                        {isEn ? 'Show Less' : 'কম দেখুন'}
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </div>

      {/* Latest Winners Feed */}
      <LatestWinnersFeed />
    </div>
  );
}
