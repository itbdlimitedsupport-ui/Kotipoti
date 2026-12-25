import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Copy,
  Crown,
  Gift,
  MessageCircle,
  RefreshCw,
  UserPlus,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../data/kotipotiData';
import { computeVipProgress, formatBdt } from '../../utils/kotipotiFormat';
import { getRewardDayStatuses, type RewardDayState } from '../../utils/sportsAdminMarkets';

interface MyRewardsPageProps {
  onBack: () => void;
  onOpenVip: () => void;
  onOpenInvite: () => void;
  onOpenGiftCode: () => void;
  onOpenSupport: () => void;
}

export function MyRewardsPage({
  onBack,
  onOpenVip,
  onOpenInvite,
  onOpenGiftCode,
  onOpenSupport,
}: MyRewardsPageProps) {
  const { profile, claimedRewards, refreshBalance, claimMonthlyRewardDay, showToast } = useKotipoti();
  const [activePanel, setActivePanel] = useState<'claim' | 'rescue'>('claim');
  const [busyId, setBusyId] = useState<string | null>(null);

  const vip = computeVipProgress(profile?.totalWagered ?? 0);
  const netLoss = Math.max(0, (profile?.totalWagered ?? 0) - (profile?.totalWon ?? 0));
  const rescueEstimate = netLoss >= 500 ? Math.min(2000, Math.round(netLoss * 0.05)) : 0;

  const rewardDays = useMemo<RewardDayState[]>(
    () => getRewardDayStatuses(claimedRewards.map((r) => r.rewardId)),
    [claimedRewards],
  );

  const claimableCount = rewardDays.filter((r) => r.status === 'claimable').length;

  async function handleCopyId() {
    if (!profile) return;
    try {
      await navigator.clipboard.writeText(profile.uid);
      showToast('ইউজার ID কপি হয়েছে!');
    } catch {
      showToast(`ID: ${profile.uid}`);
    }
  }

  async function handleClaimDay(dayState: RewardDayState) {
    if (busyId || dayState.status !== 'claimable') return;
    setBusyId(dayState.rewardId);
    await claimMonthlyRewardDay(dayState);
    setBusyId(null);
  }

  return (
    <div className="-mx-3 -mt-4 min-h-[86vh] bg-[#F4F5F7] pb-10 text-slate-900 sm:-mx-5">
      {/* Coral-Orange Gradient Header matching attached reference */}
      <div className="relative overflow-hidden bg-gradient-to-br from-[#F43F5E] via-[#FB7185] to-[#F97316] px-4 pb-20 pt-3 text-white">
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-8 -translate-x-1/2 text-5xl font-black tracking-widest text-white/15"
        >
          REWARD
        </span>
        <div className="relative z-10 flex items-center justify-between">
          <button
            type="button"
            onClick={onBack}
            aria-label="পিছনে"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <h1 className="text-base font-extrabold tracking-wide">আমার পুরস্কার</h1>
          <button
            type="button"
            onClick={onOpenSupport}
            aria-label="লাইভ চ্যাট সাপোর্ট"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2563EB] text-white shadow-lg"
          >
            <MessageCircle className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>

      {/* Frosted Member Summary Card overlapping header */}
      <div className="relative z-10 -mt-14 space-y-4 px-4">
        <section className="rounded-3xl border border-white/80 bg-gradient-to-br from-[#E2E8F0] via-[#F1F5F9] to-[#E2E8F0] p-4 shadow-[0_10px_30px_rgba(15,23,42,0.14)]">
          <div className="flex items-center gap-3">
            <img
              src={KOTIPOTI_ASSETS.logo}
              alt={profile?.displayName ?? 'সদস্য'}
              className="h-14 w-14 shrink-0 rounded-full border-2 border-[#F59E0B] object-cover shadow"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <p className="truncate text-sm font-black text-slate-900">
                  {profile?.referralCode || profile?.displayName}
                </p>
                <button
                  type="button"
                  onClick={() => void handleCopyId()}
                  aria-label="আইডি কপি করুন"
                  className="text-slate-600 hover:text-slate-900"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="truncate text-[11px] font-semibold text-slate-600">
                ডাকনাম: {profile?.displayName}
              </p>
              <div className="mt-1 flex items-center gap-1.5">
                <span className="font-mono-num text-base font-black text-slate-900">
                  {formatBdt(profile?.demoBalance ?? 0)}
                </span>
                <button
                  type="button"
                  onClick={() => void refreshBalance()}
                  aria-label="ব্যালেন্স রিফ্রেশ"
                  className="text-slate-600 hover:text-slate-900"
                >
                  <RefreshCw className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="mt-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span className="inline-flex items-center gap-1">
                <Crown className="h-4 w-4 text-amber-500" />
                VIP{vip.current.level}
              </span>
              <button
                type="button"
                onClick={onOpenVip}
                className="inline-flex items-center gap-0.5 text-slate-700 hover:text-amber-700"
              >
                সুবিধা <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-300/80">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#F97316] transition-all"
                  style={{ width: `${Math.max(4, vip.progressPct)}%` }}
                />
              </div>
              <span className="font-mono-num text-[10px] font-bold text-slate-600">
                {vip.progressPct}%
              </span>
            </div>
          </div>
        </section>

        {/* 3 Vibrant Gradient Tiles matching attached reference */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setActivePanel('claim')}
            className={`relative flex min-h-[124px] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-[#34D399] via-[#10B981] to-[#059669] p-4 text-white shadow-lg transition-transform active:scale-[0.98] ${
              activePanel === 'claim' ? 'ring-2 ring-emerald-700 ring-offset-2' : ''
            }`}
          >
            {claimableCount > 0 && (
              <span className="absolute right-2 top-2 rounded-full bg-rose-500 px-2 py-0.5 text-[9px] font-black text-white shadow">
                {claimableCount}টি প্রস্তুত!
              </span>
            )}
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-emerald-600 shadow">
              <Gift className="h-6 w-6" />
            </span>
            <span className="text-sm font-black">দাবি করা</span>
          </button>

          <button
            type="button"
            onClick={() => setActivePanel('rescue')}
            className={`flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#EA580C] p-4 text-white shadow-lg transition-transform active:scale-[0.98] ${
              activePanel === 'rescue' ? 'ring-2 ring-amber-700 ring-offset-2' : ''
            }`}
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-amber-500 shadow">
              <Coins className="h-6 w-6" />
            </span>
            <span className="text-sm font-black">উদ্ধার তহবিল</span>
          </button>

          <button
            type="button"
            onClick={onOpenInvite}
            className="flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#FB7185] via-[#F43F5E] to-[#E11D48] p-4 text-white shadow-lg transition-transform active:scale-[0.98]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-rose-500 shadow">
              <UserPlus className="h-6 w-6" />
            </span>
            <span className="text-center text-xs font-black leading-tight">
              বন্ধুদের আমন্ত্রণ
              <br />
              জানান
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenGiftCode}
            className="flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#38BDF8] via-[#0EA5E9] to-[#2563EB] p-4 text-white shadow-lg transition-transform active:scale-[0.98]"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-sky-600 shadow">
              <Gift className="h-6 w-6" />
            </span>
            <span className="text-center text-xs font-black leading-tight">
              গিফট কোড
              <br />
              রিডিম করুন
            </span>
          </button>
        </div>

        {/* 8 / 18 / 28 Reward Day Claim Panel */}
        {activePanel === 'claim' ? (
          <section className="space-y-3 rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Calendar className="h-4.5 w-4.5 text-emerald-600" />
                <h2 className="text-sm font-black text-slate-900">
                  মাসিক পুরস্কার দিবস (৮ / ১৮ / ২৮)
                </h2>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                প্রতি মাসে ৩ বার
              </span>
            </div>

            <p className="text-[11px] text-slate-600">
              প্রতি মাসের ৮, ১৮ এবং ২৮ তারিখে এখানে এসে আপনার বিশেষ ভার্চুয়াল বোনাস এক ক্লিকে দাবি করুন।
            </p>

            <div className="space-y-2.5">
              {rewardDays.map((item) => {
                const isReady = item.status === 'claimable';
                const isClaimed = item.status === 'claimed';
                return (
                  <div
                    key={item.rewardId}
                    className={`flex items-center justify-between gap-3 rounded-2xl border p-3 ${
                      isReady
                        ? 'border-emerald-400 bg-emerald-50'
                        : isClaimed
                          ? 'border-slate-200 bg-slate-50'
                          : 'border-amber-200 bg-amber-50/50'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-black text-slate-900">{item.labelBn}</p>
                      <p className="font-mono-num text-sm font-black text-emerald-700">
                        বোনাস: {formatBdt(item.amount, false)}
                      </p>
                    </div>
                    {isClaimed ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-3 py-1.5 text-[11px] font-bold text-slate-700">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        নেওয়া হয়েছে
                      </span>
                    ) : isReady ? (
                      <button
                        type="button"
                        disabled={busyId === item.rewardId}
                        onClick={() => void handleClaimDay(item)}
                        className="rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] px-4 py-2 text-xs font-black text-white shadow disabled:opacity-60"
                      >
                        {busyId === item.rewardId ? 'অপেক্ষা...' : 'দাবি করুন'}
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1.5 text-[10px] font-bold text-amber-800">
                        <Clock className="h-3.5 w-3.5" />
                        আর {item.daysLeft} দিন
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ) : (
          <section className="space-y-3 rounded-3xl border border-amber-200 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-2">
              <Coins className="h-4.5 w-4.5 text-amber-600" />
              <h2 className="text-sm font-black text-slate-900">উদ্ধার তহবিল (Emergency Fund)</h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-100 p-3">
                <p className="text-[10px] font-semibold text-slate-500">মোট নিট লস</p>
                <p className="font-mono-num mt-0.5 text-sm font-black text-rose-600">
                  {formatBdt(netLoss, false)}
                </p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-3">
                <p className="text-[10px] font-semibold text-amber-700">আনুমানিক রিফান্ড (5%)</p>
                <p className="font-mono-num mt-0.5 text-sm font-black text-amber-800">
                  {formatBdt(rescueEstimate, false)}
                </p>
              </div>
            </div>
            <p className="rounded-xl bg-amber-50 p-2.5 text-[11px] leading-relaxed text-amber-900">
              ন্যূনতম ৳৫০০ নিট লস থাকলে অ্যাডমিন সাপোর্টের মাধ্যমে ৫% উদ্ধার তহবিল (সর্বোচ্চ ৳২,০০০) আবেদন করতে পারবেন।
            </p>
            <button
              type="button"
              onClick={onOpenSupport}
              className="w-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] py-2.5 text-xs font-black text-white shadow"
            >
              সাপোর্টে আবেদন করুন
            </button>
          </section>
        )}
      </div>
    </div>
  );
}
