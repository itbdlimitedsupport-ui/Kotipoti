import { ShieldCheck, Ticket, Trophy } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import type { BannerActionType, PlayableGameId } from '../../data/kotipotiData';

interface KotipotiPromotionsViewProps {
  onOpenGame: (gameId: PlayableGameId) => void;
  onOpenSports: () => void;
  onOpenWallet: () => void;
  onOpenRewards: () => void;
}

export function KotipotiPromotionsView({
  onOpenGame,
  onOpenSports,
  onOpenWallet,
  onOpenRewards,
}: KotipotiPromotionsViewProps) {
  const { appSettings, banners } = useKotipoti();
  const activeBanners = banners
    .filter((b) => b.active && Boolean(b.imageUrl))
    .sort((a, b) => a.sortOrder - b.sortOrder);

  function handleAction(action: BannerActionType) {
    if (action === 'deposit') onOpenWallet();
    else if (action === 'rewards') onOpenRewards();
    else if (action === 'sports') onOpenSports();
    else onOpenGame('caishen-fortune');
  }

  return (
    <div className="space-y-4 pb-4">
      <div>
        <h1 className="kotipoti-gold-text text-2xl font-bold">ইভেন্ট ও প্রমোশন</h1>
        <p className="mt-1 text-xs text-slate-300">
          প্রথম ডিপোজিটে ঐচ্ছিক {appSettings.firstDepositBonusPercent}% বোনাস ({appSettings.turnoverMultiplier}× টার্নওভার) — না চাইলে বোনাস ছাড়া সাধারণ ডিপোজিট করুন।
        </p>
      </div>

      {/* Live Admin announcement */}
      <article className="kotipoti-glass space-y-2 rounded-2xl border-[#F59E0B]/35 p-4">
        <div className="flex items-center gap-2 text-[#FDE68A]">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <h2 className="text-sm font-bold">অ্যাডমিন বিজ্ঞপ্তি</h2>
        </div>
        <p className="text-xs leading-relaxed text-slate-200">{appSettings.announcement}</p>
      </article>

      {/* Full-width Kotipoti Promo Banners */}
      <section className="space-y-3" aria-label="প্রমো ব্যানার তালিকা">
        {activeBanners.map((banner) => (
          <button
            key={banner.id}
            type="button"
            onClick={() => handleAction(banner.action)}
            className="group block w-full overflow-hidden rounded-2xl border border-[#F59E0B]/30 bg-[#0C2618] text-left shadow-lg transition-transform hover:-translate-y-0.5"
          >
            <div className="aspect-[3/1] w-full overflow-hidden">
              <img
                src={banner.imageUrl}
                alt={banner.title}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
              />
            </div>
            <div className="flex items-center justify-between gap-2 bg-[#121026]/95 px-3.5 py-2.5">
              <p className="truncate text-xs font-bold text-[#FDE68A]">{banner.title}</p>
              <span className="shrink-0 rounded-full bg-[#F59E0B]/20 px-2.5 py-0.5 text-[10px] font-bold text-[#FDE68A]">
                দেখুন
              </span>
            </div>
          </button>
        ))}
      </section>

      <article className="kotipoti-glass flex items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-300">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">WinGo, 5D ও K3 লাইভ ড্র</h3>
            <p className="text-[11px] text-slate-300">নিজের ভার্চুয়াল ব্যালেন্স দিয়ে খেলুন</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onOpenGame('wingo')}
          className="kotipoti-gold-btn shrink-0 rounded-full px-4 py-2 text-xs font-bold"
        >
          খুলুন
        </button>
      </article>

      <article className="kotipoti-glass flex items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-300">
            <Trophy className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">লাইভ ক্রিকেট ও ফুটবল হাব</h3>
            <p className="text-[11px] text-slate-300">ওপেন API স্কোরকার্ড ও প্রেডিক্টর</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenSports}
          className="kotipoti-gold-btn shrink-0 rounded-full px-4 py-2 text-xs font-bold"
        >
          দেখুন
        </button>
      </article>
    </div>
  );
}

