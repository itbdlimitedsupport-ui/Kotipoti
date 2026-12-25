import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Crown, Lock, Sparkles, Star } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { computeVipProgress, formatBdt, VIP_TIERS } from '../../utils/kotipotiFormat';

export function VipLevelPage({ onBack }: { onBack: () => void }) {
  const { profile, claimedRewards, claimVipLevelReward } = useKotipoti();
  const [selectedLevel, setSelectedLevel] = useState<number>(() =>
    computeVipProgress(profile?.totalWagered ?? 0).current.level,
  );
  const [busyLevel, setBusyLevel] = useState<number | null>(null);

  const vip = computeVipProgress(profile?.totalWagered ?? 0);
  const viewingTier = VIP_TIERS.find((t) => t.level === selectedLevel) ?? vip.current;
  const isUnlocked = vip.exp >= viewingTier.expRequired;
  const isClaimed = claimedRewards.some((r) => r.rewardId === `vip_lvl_${viewingTier.level}`);

  async function handleClaim(level: number) {
    setBusyLevel(level);
    await claimVipLevelReward(level);
    setBusyLevel(null);
  }

  return (
    <div className="min-h-[80vh] space-y-4 overflow-hidden rounded-3xl bg-[#F4F5F7] pb-6 text-slate-900 shadow-2xl">
      {/* Warm Gold Header matching reference screenshot */}
      <header className="relative bg-gradient-to-b from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] px-4 pb-6 pt-3.5 text-white shadow">
        <div className="relative flex items-center justify-center">
          <button
            type="button"
            onClick={onBack}
            aria-label="পিছনে"
            className="absolute left-0 flex h-8 w-8 items-center justify-center rounded-full bg-white/25 text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <h1 className="text-base font-extrabold tracking-wide">VIP লেভেল</h1>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 border-white bg-gradient-to-br from-amber-700 to-amber-900 text-white shadow-lg">
            <Crown className="h-7 w-7 text-[#FDE047]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <p className="truncate text-sm font-black">{profile?.displayName ?? 'সদস্য'}</p>
              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-black text-amber-700 shadow">
                {vip.current.name}
              </span>
            </div>
            <p className="mt-0.5 text-[11px] font-semibold text-amber-50">
              বর্তমান EXP: {vip.exp.toLocaleString('en-IN')}
              {vip.next ? ` / ${vip.next.expRequired.toLocaleString('en-IN')}` : ' (সর্বোচ্চ লেভেল!)'}
            </p>
          </div>
        </div>

        {/* Stat Strip */}
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white/95 p-3 text-center text-slate-900 shadow">
            <p className="font-mono-num text-sm font-black text-[#EA580C]">
              {vip.exp.toLocaleString('en-IN')} EXP
            </p>
            <p className="mt-0.5 text-[10px] font-bold text-slate-500">মোট খেলা (EXP)</p>
          </div>
          <div className="rounded-2xl bg-white/95 p-3 text-center text-slate-900 shadow">
            <p className="font-mono-num text-sm font-black text-emerald-600">
              {vip.current.rebatePct}%
            </p>
            <p className="mt-0.5 text-[10px] font-bold text-slate-500">বর্তমান রিবেট রেট</p>
          </div>
        </div>
      </header>

      {/* Horizontal VIP0-VIP10 Carousel */}
      <div className="no-scrollbar flex gap-2.5 overflow-x-auto px-4 pb-1">
        {VIP_TIERS.map((tier) => {
          const active = tier.level === viewingTier.level;
          const unlocked = vip.exp >= tier.expRequired;
          const pct =
            tier.expRequired === 0
              ? 100
              : Math.min(100, Math.round((vip.exp / tier.expRequired) * 100));
          return (
            <button
              key={tier.level}
              type="button"
              onClick={() => setSelectedLevel(tier.level)}
              className={`min-w-[230px] shrink-0 rounded-3xl bg-gradient-to-br p-4 text-left text-white shadow-lg transition-transform ${tier.gradient} ${
                active ? 'scale-[1.02] ring-2 ring-[#F59E0B] ring-offset-2' : 'opacity-85'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <Crown className="h-5 w-5 text-[#FDE047]" />
                  <span className="text-lg font-black">{tier.name}</span>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2 py-0.5 text-[10px] font-bold">
                  {unlocked ? <CheckCircle2 className="h-3 w-3 text-emerald-300" /> : <Lock className="h-3 w-3" />}
                  {unlocked ? 'আনলকড' : 'লকড'}
                </span>
              </div>
              <p className="mt-2 text-[11px] font-semibold text-white/90">
                প্রয়োজনীয় EXP: {tier.expRequired.toLocaleString('en-IN')}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/25">
                <div className="h-full rounded-full bg-white" style={{ width: `${pct}%` }} />
              </div>
              <p className="mt-1.5 text-[10px] font-bold text-white/90">
                লেভেল আপ বোনাস: {formatBdt(tier.levelUpBonus, false)}
              </p>
            </button>
          );
        })}
      </div>

      {/* Benefits Card for Selected Level */}
      <section className="mx-4 space-y-3 rounded-3xl bg-white p-5 shadow-md">
        <h2 className="flex items-center gap-2 text-sm font-black text-slate-800">
          <Sparkles className="h-4 w-4 text-[#F59E0B]" />
          {viewingTier.name} সুবিধাসমূহ
        </h2>

        <div className="divide-y divide-slate-100 text-xs">
          <div className="flex items-center justify-between py-2.5">
            <span className="flex items-center gap-2 font-semibold text-slate-600">
              <Star className="h-4 w-4 text-amber-500" /> লেভেল আপ পুরস্কার
            </span>
            <span className="font-mono-num font-black text-[#EA580C]">
              {formatBdt(viewingTier.levelUpBonus, false)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="flex items-center gap-2 font-semibold text-slate-600">
              <Crown className="h-4 w-4 text-emerald-500" /> মাসিক পুরস্কার
            </span>
            <span className="font-mono-num font-black text-emerald-600">
              {formatBdt(viewingTier.monthlyReward, false)}
            </span>
          </div>
          <div className="flex items-center justify-between py-2.5">
            <span className="font-semibold text-slate-600">রিবেট রেট</span>
            <span className="font-mono-num font-black text-sky-600">{viewingTier.rebatePct}%</span>
          </div>
        </div>

        {viewingTier.levelUpBonus > 0 && (
          <button
            type="button"
            disabled={!isUnlocked || isClaimed || busyLevel === viewingTier.level}
            onClick={() => void handleClaim(viewingTier.level)}
            className="min-h-[46px] w-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-sm font-extrabold text-white shadow-lg disabled:opacity-50"
          >
            {isClaimed
              ? 'পুরস্কার ইতিমধ্যে নেওয়া হয়েছে'
              : !isUnlocked
                ? `আরও ${(viewingTier.expRequired - vip.exp).toLocaleString('en-IN')} EXP প্রয়োজন`
                : busyLevel === viewingTier.level
                  ? 'যুক্ত হচ্ছে...'
                  : `${viewingTier.name} পুরস্কার দাবি করুন (${formatBdt(viewingTier.levelUpBonus, false)})`}
          </button>
        )}

        <p className="rounded-xl bg-amber-50 p-2.5 text-[10px] leading-relaxed text-amber-800">
          আপনি প্রতিটি গেমে যত বেশি খেলবেন, আপনার VIP EXP তত বাড়বে। প্রতিটি লেভেলের বোনাস একবারই দাবি করা যাবে।
        </p>
      </section>
    </div>
  );
}
