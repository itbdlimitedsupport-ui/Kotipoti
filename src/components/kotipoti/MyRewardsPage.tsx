import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Coins,
  Copy,
  Crown,
  Gift,
  Info,
  MessageCircle,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../data/kotipotiData';
import { computeVipProgress, formatBdt } from '../../utils/kotipotiFormat';
import {
  ACTIVITY_REWARD_TIERS,
  computeActivityScaledRewardAmount,
  formatRewardCountdown,
  getRewardDayStatuses,
  getVisibleRewardDays,
  type RewardDayState,
} from '../../utils/sportsAdminMarkets';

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
  const { profile, playHistory, claimedRewards, refreshBalance, claimMonthlyRewardDay, showToast } =
    useKotipoti();
  const [viewMode, setViewMode] = useState<'hub' | 'claim'>('hub');
  const [showRescuePanel, setShowRescuePanel] = useState(false);
  const [showClaimHistory, setShowClaimHistory] = useState(false);
  const [infoModalItem, setInfoModalItem] = useState<(RewardDayState & { scaledMultiplier?: number; tierLabelBn?: string; nextTierMin?: number | null }) | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Tick every second for the live countdown timers inside the Claim Rewards page
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const vip = computeVipProgress(profile?.totalWagered ?? 0);
  const netLoss = Math.max(0, (profile?.totalWagered ?? 0) - (profile?.totalWon ?? 0));
  const rescueEstimate = netLoss >= 500 ? Math.min(2000, Math.round(netLoss * 0.05)) : 0;

  // Compute user's real gameplay volume for the current calendar month (YYYY-MM)
  const monthlyWagered = useMemo(() => {
    const now = new Date(nowMs);
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    let total = 0;
    for (const p of playHistory) {
      if (typeof p.createdAtIso === 'string' && p.createdAtIso.startsWith(monthPrefix)) {
        total += Math.max(0, Number(p.stake) || 0);
      }
    }
    return Math.round(total);
  }, [playHistory, nowMs]);

  const rewardDays = useMemo(() => {
    const raw = getRewardDayStatuses(
      claimedRewards.map((r) => r.rewardId),
      new Date(nowMs),
    );
    return raw.map((item) => {
      const scaled = computeActivityScaledRewardAmount(item.amount, monthlyWagered);
      return {
        ...item,
        baseAmount: item.amount,
        amount: scaled.amount,
        scaledMultiplier: scaled.multiplier,
        tierLabelBn: scaled.tierLabelBn,
        nextTierMin: scaled.nextTierMin,
      };
    });
  }, [claimedRewards, nowMs, monthlyWagered]);

  // Show ONLY the active reward for today's date (8/18/28), or the single next upcoming date card
  const visibleRewardDays = useMemo(() => getVisibleRewardDays(rewardDays), [rewardDays]);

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
    if (busyId) return;
    if (dayState.status === 'claimed') {
      showToast('এই তারিখের পুরস্কার আগেই নেওয়া হয়েছে।');
      return;
    }
    if (dayState.status !== 'claimable') {
      showToast(`এই পুরস্কার ${dayState.targetDateDisplay} তারিখে দাবি করা যাবে।`);
      return;
    }
    setBusyId(dayState.rewardId);
    await claimMonthlyRewardDay(dayState);
    setBusyId(null);
  }

  /* ───────────── Full-Screen "দাবি করা" Page (matching attached sky-blue voucher screenshot) ───────────── */
  if (viewMode === 'claim') {
    return (
      <div className="fixed inset-0 z-50 mx-auto flex w-full max-w-[480px] flex-col overflow-y-auto bg-[#F1F5F9] text-slate-900">
        {/* Crimson Top Bar */}
        <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between bg-[#D62828] px-3 text-white shadow">
          <button
            type="button"
            onClick={() => setViewMode('hub')}
            aria-label="পিছনে যান"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
          >
            <ChevronLeft className="h-6 w-6 text-[#FDE047]" />
          </button>

          <h1 className="text-[17px] font-bold tracking-wide">দাবি করা</h1>

          <button
            type="button"
            onClick={() => setShowClaimHistory((prev) => !prev)}
            aria-label="দাবির ইতিহাস"
            className="flex h-9 w-9 items-center justify-center rounded-full hover:bg-white/15"
          >
            <CalendarClock className="h-5 w-5" />
          </button>
        </header>

        {/* Sky-Blue Wavy Hero Banner */}
        <section className="relative shrink-0 overflow-hidden bg-gradient-to-br from-[#02A8F4] via-[#1FC3FF] to-[#0096E0] px-5 pb-12 pt-5 text-white">
          {/* Decorative bubbles */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-6 h-12 w-12 rounded-full bg-white/15"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-40 top-3 h-7 w-7 rounded-full bg-white/20"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-28 bottom-8 h-5 w-5 rounded-full bg-white/15"
          />

          <div className="relative z-10 flex items-center gap-4">
            <img
              src={KOTIPOTI_ASSETS.logo}
              alt={profile?.displayName ?? 'সদস্য'}
              className="h-20 w-20 shrink-0 rounded-full border-4 border-sky-200/80 bg-white object-cover shadow-lg"
            />
            <div className="min-w-0">
              <p className="truncate text-base font-extrabold drop-shadow-sm">
                {profile?.displayName || profile?.referralCode || 'সদস্য'}
              </p>
              <p className="font-mono-num mt-1 text-2xl font-black tracking-tight drop-shadow-sm">
                ৳ {(profile?.demoBalance ?? 0).toFixed(2)}
              </p>
            </div>
          </div>

          {/* Smooth bottom wave */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 h-10 w-full fill-[#F1F5F9]"
          >
            <path d="M0,64 C240,120 480,0 720,64 C960,128 1200,16 1440,72 L1440,120 L0,120 Z" />
          </svg>
        </section>

        {/* Ticket Cards List */}
        <div className="flex-1 space-y-3.5 px-3 py-4 pb-24">
          {showClaimHistory ? (
            <section className="space-y-2.5 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-black text-slate-900">দাবির ইতিহাস</h2>
                <button
                  type="button"
                  onClick={() => setShowClaimHistory(false)}
                  className="text-xs font-bold text-[#0284C7]"
                >
                  বোনাস দেখুন
                </button>
              </div>
              {claimedRewards.length === 0 ? (
                <p className="py-6 text-center text-xs font-medium text-slate-500">
                  এখনো কোনো পুরস্কার দাবি করা হয়নি।
                </p>
              ) : (
                claimedRewards.map((entry) => (
                  <div
                    key={entry.rewardId}
                    className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-900">{entry.title}</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(entry.createdAtIso).toLocaleDateString('bn-BD')}
                      </p>
                    </div>
                    <span className="font-mono-num text-xs font-black text-emerald-600">
                      +৳ {Number(entry.amount).toFixed(2)}
                    </span>
                  </div>
                ))
              )}
            </section>
          ) : (
            visibleRewardDays.map((item) => {
              const countdown = formatRewardCountdown(item.msRemaining);
              const isClaimable = item.status === 'claimable';
              const isClaimed = item.status === 'claimed';

              return (
                <div key={item.rewardId} className="space-y-2.5">
                  <article
                    className="relative flex overflow-hidden rounded-2xl border border-sky-100 bg-gradient-to-r from-[#EBF8FF] via-[#F2FAFF] to-white shadow-[0_6px_18px_rgba(2,132,199,0.08)]"
                  >
                  {/* Decorative light bubbles inside ticket */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-[46%] top-0 h-14 w-14 -translate-y-1/2 rounded-full border-[5px] border-sky-200/60"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1 right-[28%] h-5 w-5 rounded-full bg-sky-200/50"
                  />

                  {/* Left content area (blue date badge + title/prize/description) */}
                  <div className="relative z-10 flex flex-1 items-center gap-3 p-3.5">
                    <div className="flex h-[84px] w-[96px] shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-[#06B6F4] to-[#0099EC] px-2 text-center text-white shadow-sm">
                      <span className="text-[12px] font-bold">বোনাস</span>
                      <span className="font-mono-num mt-1 text-[11px] font-semibold tracking-tight opacity-95">
                        {item.targetDateDisplay}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="text-[14px] font-bold leading-snug text-slate-700">
                        {item.labelBn}
                      </h3>
                      <p className="font-mono-num text-[13px] font-bold text-sky-700">
                        পুরস্কার : ৳ {item.amount.toFixed(2)}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInfoModalItem(item)}
                          className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-500 shadow-sm hover:border-sky-300 hover:text-sky-600"
                        >
                          বর্ণনা
                          <Info className="h-3.5 w-3.5 fill-slate-400 text-white" />
                        </button>
                        <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-bold text-sky-800">
                          {item.tierLabelBn} ({item.scaledMultiplier}×)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Right Divider + Countdown + Green "দাবি" Button */}
                  <div className="relative z-10 flex w-[108px] shrink-0 flex-col items-center justify-between border-l border-dashed border-sky-200 bg-white/95 px-2 py-3 text-center">
                    <span className="text-[11px] font-semibold text-slate-400">নির্ধারিত তারিখ</span>

                    {isClaimed ? (
                      <div className="my-1.5 flex flex-col items-center text-emerald-600">
                        <CheckCircle2 className="h-6 w-6" />
                        <span className="mt-0.5 text-[11px] font-bold">সম্পন্ন</span>
                      </div>
                    ) : isClaimable ? (
                      <div className="my-1 text-emerald-600">
                        <p className="text-sm font-black">আজ প্রস্তুত!</p>
                        <p className="font-mono-num text-[11px] font-bold">00:00:00</p>
                      </div>
                    ) : (
                      <div className="my-0.5">
                        <p className="text-slate-600">
                          <span className="font-mono-num text-xl font-extrabold text-slate-700">
                            {countdown.days}
                          </span>
                          <span className="ml-0.5 text-[11px] font-bold text-slate-500">দিন</span>
                        </p>
                        <p className="font-mono-num text-[12px] font-bold text-slate-600">
                          {countdown.hhMmSs}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={busyId === item.rewardId || isClaimed}
                      onClick={() => void handleClaimDay(item)}
                      className={`min-h-[34px] w-full rounded-full px-3 text-xs font-extrabold text-white shadow transition-transform active:scale-95 ${
                        isClaimed
                          ? 'bg-slate-300 text-slate-600 shadow-none'
                          : isClaimable
                            ? 'bg-gradient-to-b from-[#34D300] to-[#16A300] ring-2 ring-lime-300'
                            : 'bg-gradient-to-b from-[#34D300] to-[#1DA800]'
                      }`}
                    >
                      {busyId === item.rewardId
                        ? 'অপেক্ষা...'
                        : isClaimed
                          ? 'নেওয়া হয়েছে'
                          : 'দাবি'}
                    </button>
                  </div>
                </article>
                  <div className="rounded-xl border border-sky-100 bg-white px-3.5 py-2.5 text-[11px] text-slate-600 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                      <span>এই মাসের মোট খেলা:</span>
                      <span className="font-mono-num font-extrabold text-slate-900">
                        ৳ {monthlyWagered.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <p className="mt-1 text-[10px] text-slate-500">
                      {item.nextTierMin
                        ? `আরও ৳ ${Math.max(0, item.nextTierMin - monthlyWagered).toLocaleString('en-IN')} খেললে পরবর্তী বোনাস লেভেলে উন্নীত হবেন!`
                        : 'আপনি সর্বোচ্চ লেজেন্ড (6×) বোনাস লেভেলে আছেন!'}
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Floating Live Chat Button matching Screenshot */}
        <button
          type="button"
          onClick={onOpenSupport}
          aria-label="লাইভ সাপোর্ট"
          className="fixed bottom-6 right-5 z-40 flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-[#2580E8] text-white shadow-xl transition-transform active:scale-95"
        >
          <MessageCircle className="h-6 w-6 fill-white text-[#2580E8]" />
        </button>

        {/* Description Modal ("বর্ণনা ℹ") */}
        {infoModalItem && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setInfoModalItem(null)}
          >
            <div
              className="w-full max-w-[340px] space-y-3 rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-[#0284C7]">
                    তারিখ: {infoModalItem.targetDateDisplay}
                  </p>
                  <h3 className="text-base font-black text-slate-900">{infoModalItem.labelBn}</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setInfoModalItem(null)}
                  className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="rounded-xl bg-sky-50 px-3 py-2 text-xs font-bold text-sky-900">
                আপনার বর্তমান পুরস্কার: ৳ {infoModalItem.amount.toFixed(2)} ({infoModalItem.tierLabelBn} · {infoModalItem.scaledMultiplier}×)
              </p>
              <p className="text-xs leading-relaxed text-slate-600">
                {infoModalItem.descriptionBn}
              </p>
              <div className="space-y-1 rounded-xl border border-slate-100 bg-slate-50 p-2.5 text-[11px]">
                <p className="font-bold text-slate-800">মাসের খেলা অনুযায়ী বোনাস রেট:</p>
                {ACTIVITY_REWARD_TIERS.map((t) => (
                  <div key={t.labelBn} className="flex items-center justify-between text-slate-600">
                    <span>{t.labelBn} (৳{t.minWager.toLocaleString('en-IN')}+)</span>
                    <span className="font-mono-num font-bold text-sky-700">{t.multiplier}×</span>
                  </div>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setInfoModalItem(null)}
                className="w-full rounded-full bg-[#0284C7] py-2.5 text-xs font-bold text-white"
              >
                ঠিক আছে
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  /* ───────────── Main "আমার পুরস্কার" Hub ───────────── */
  return (
    <div className="-mx-3 -mt-4 min-h-[86vh] bg-[#F4F5F7] pb-10 text-slate-900 sm:-mx-5">
      {/* Coral-Orange Gradient Header */}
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

      {/* Member Summary Card */}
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

        {/* 4 Vibrant Gradient Action Tiles */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => setViewMode('claim')}
            className="relative flex min-h-[124px] flex-col items-center justify-center gap-2 overflow-hidden rounded-2xl bg-gradient-to-br from-[#34D399] via-[#10B981] to-[#059669] p-4 text-white shadow-lg transition-transform active:scale-[0.98]"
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
            onClick={() => setShowRescuePanel((prev) => !prev)}
            className={`flex min-h-[124px] flex-col items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-[#FBBF24] via-[#F59E0B] to-[#EA580C] p-4 text-white shadow-lg transition-transform active:scale-[0.98] ${
              showRescuePanel ? 'ring-2 ring-amber-700 ring-offset-2' : ''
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

        {/* Optional Rescue Fund Panel */}
        {showRescuePanel && (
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
