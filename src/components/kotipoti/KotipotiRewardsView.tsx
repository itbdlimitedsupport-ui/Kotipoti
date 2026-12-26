import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  Check,
  ChevronLeft,
  Copy,
  Download,
  HelpCircle,
  MessageCircle,
  Share2,
  X,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { formatBdt } from '../../utils/kotipotiFormat';
import {
  evaluateReferralMilestones,
  type ReferralMilestone,
} from '../../utils/referralAndWallet';

type InviteTab = 'overview' | 'rewards' | 'income' | 'records';

interface KotipotiRewardsViewProps {
  onBack?: () => void;
  onOpenSupport?: () => void;
}

const MEDAL_STYLES: Record<
  ReferralMilestone['medalColor'],
  { ribbonL: string; ribbonR: string; rim: string; face: string; star: string }
> = {
  red: { ribbonL: '#EF4444', ribbonR: '#DC2626', rim: '#F59E0B', face: '#FDE047', star: '#D97706' },
  amber: { ribbonL: '#F59E0B', ribbonR: '#D97706', rim: '#FBBF24', face: '#FEF08A', star: '#B45309' },
  green: { ribbonL: '#22C55E', ribbonR: '#16A34A', rim: '#FB923C', face: '#FDE047', star: '#EA580C' },
  blue: { ribbonL: '#6366F1', ribbonR: '#4F46E5', rim: '#FBBF24', face: '#FDE047', star: '#D97706' },
  purple: { ribbonL: '#8B5CF6', ribbonR: '#6D28D9', rim: '#60A5FA', face: '#FDE047', star: '#D97706' },
  cyan: { ribbonL: '#06B6D4', ribbonR: '#0891B2', rim: '#FACC15', face: '#FEF08A', star: '#CA8A04' },
};

function MedalIcon({ color }: { color: ReferralMilestone['medalColor'] }) {
  const s = MEDAL_STYLES[color];
  return (
    <svg viewBox="0 0 64 64" className="h-14 w-14 shrink-0 drop-shadow-sm" aria-hidden="true">
      <polygon points="14,6 28,6 34,26 22,26" fill={s.ribbonL} />
      <polygon points="50,6 36,6 30,26 42,26" fill={s.ribbonR} />
      <rect x="20" y="23" width="24" height="5" rx="2" fill={s.rim} opacity="0.85" />
      <circle cx="32" cy="43" r="16" fill={s.rim} />
      <circle cx="32" cy="43" r="12.5" fill={s.face} />
      <polygon
        points="32,33.5 34.7,39.5 41.2,40.1 36.2,44.4 37.8,50.8 32,47.3 26.2,50.8 27.8,44.4 22.8,40.1 29.3,39.5"
        fill={s.star}
        opacity="0.45"
      />
    </svg>
  );
}

export function KotipotiRewardsView({ onBack, onOpenSupport }: KotipotiRewardsViewProps) {
  const {
    profile,
    transactions,
    claimedRewards,
    latestWinners,
    appSettings,
    claimReferralMilestone,
    showToast,
  } = useKotipoti();

  const [tab, setTab] = useState<InviteTab>('overview');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [rulesOpen, setRulesOpen] = useState(false);
  const [claimingId, setClaimingId] = useState<string | null>(null);

  const refCode = profile?.referralCode ?? 'ktp0000';
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://kotipoti.app';
  const inviteUrl = `${origin}/?r=${refCode}`;
  const bonusPerInvite = Number(appSettings.referralBonus ?? 0);

  const invitedCount = profile?.memberCount ?? 0;
  const eligibleCount = profile?.eligibleReferrals ?? 0;
  const todayIncome = profile?.todayEarnings ?? 0;
  const yesterdayIncome = profile?.yesterdayEarnings ?? 0;

  const referralTxs = useMemo(
    () =>
      transactions.filter(
        (tx) =>
          tx.method.includes('রেফারেল') ||
          (tx.note ?? '').includes('আমন্ত্রণ') ||
          (tx.note ?? '').includes('রেফারেল'),
      ),
    [transactions],
  );
  const totalCommissionEarned = useMemo(
    () => referralTxs.reduce((sum, tx) => sum + Number(tx.amount ?? 0), 0),
    [referralTxs],
  );

  const evaluatedMilestones = useMemo(
    () =>
      evaluateReferralMilestones(
        eligibleCount,
        claimedRewards.map((r) => r.rewardId),
      ),
    [eligibleCount, claimedRewards],
  );

  const realLeaderboardRows = useMemo(() => {
    const claimedRows = claimedRewards
      .filter((r) => r.rewardId.startsWith('ref_milestone_'))
      .map((r) => ({
        id: r.rewardId,
        name: profile?.displayName ? `${profile.displayName.slice(0, 2)}***${profile.displayName.slice(-1)}` : 'আপনি',
        status: 'গৃহীত',
        amount: r.amount,
      }));
    const adminRows = latestWinners.slice(0, 5).map((w) => ({
      id: `adm_${w.id}`,
      name: w.maskedName,
      status: 'গৃহীত',
      amount: w.amount,
    }));
    return [...claimedRows, ...adminRows].slice(0, 6);
  }, [claimedRewards, latestWinners, profile?.displayName]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(inviteUrl, {
      width: 220,
      margin: 1,
      color: { dark: '#0F172A', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [inviteUrl]);

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      showToast('রেফারেল লিংক কপি হয়েছে!');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast(inviteUrl);
    }
  }

  function handleSaveQr() {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `kotipoti-invite-${refCode}.png`;
    a.click();
  }

  async function handleClaimMilestone(m: ReferralMilestone) {
    setClaimingId(m.id);
    await claimReferralMilestone(m);
    setClaimingId(null);
  }

  const tabs: { id: InviteTab; label: string }[] = [
    { id: 'overview', label: 'সংক্ষিপ্ত বর্ণনা' },
    { id: 'rewards', label: 'পুরস্কার' },
    { id: 'income', label: 'আয়' },
    { id: 'records', label: 'রেকর্ডস' },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] pb-24 text-slate-900">
      {/* Red Header matching reference screenshot */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between bg-[#C81E1E] px-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে যান"
          className="flex h-9 w-9 items-center justify-center rounded-full active:bg-white/15"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE047]" />
        </button>
        <h1 className="text-base font-extrabold tracking-wide">বন্ধুদের আমন্ত্রণ জানান</h1>
        <div className="w-9" />
      </header>

      {/* Top Tab Bar */}
      <nav
        aria-label="আমন্ত্রণ ট্যাব"
        className="sticky top-14 z-20 flex items-center justify-around border-b border-slate-200 bg-white px-2 shadow-sm"
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`relative whitespace-nowrap px-2.5 py-3 text-xs font-extrabold transition-colors ${
                active ? 'text-[#2563EB]' : 'text-slate-800'
              }`}
            >
              {t.label}
              {active && (
                <span className="absolute bottom-0 left-1 right-1 h-[3px] rounded-full bg-[#2563EB]" />
              )}
            </button>
          );
        })}
      </nav>

      {/* Content */}
      <div className="mx-auto max-w-[480px] space-y-4 p-3.5">
        {tab === 'overview' && (
          <>
            {/* Blue-Indigo Hero Card */}
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#6D93F7] via-[#415EC8] to-[#1E3A8A] p-4 text-white shadow-md">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-extrabold">পুরস্কার জিততে বন্ধুদেরকে আমন্ত্রণ জানান</p>
                <button
                  type="button"
                  onClick={() => setRulesOpen(true)}
                  aria-label="কমিশন নিয়মাবলী"
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/20 hover:bg-white/30"
                >
                  <HelpCircle className="h-4 w-4 text-white" />
                </button>
              </div>
              <div className="mt-3 flex items-end justify-between">
                <div>
                  <p className="text-[11px] text-blue-100">প্রতি সফল রেফারেলে বোনাস</p>
                  <p className="font-mono-num text-2xl font-black text-[#FEF08A]">
                    {formatBdt(bonusPerInvite, false)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setTab('rewards')}
                  className="rounded-full bg-white px-4 py-1.5 text-xs font-extrabold text-[#1E3A8A] shadow transition-transform active:scale-95"
                >
                  কমিশন বোনাস দেখুন
                </button>
              </div>
            </section>

            {/* 2x2 Cyan & Purple Gradient KPI Grid matching screenshot */}
            <section className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-gradient-to-br from-[#7ED8FA] via-[#4CB8F5] to-[#279BF0] px-3 py-4 text-center text-white shadow-sm">
                <p className="text-[11px] font-bold text-white/95">আজকের আয়</p>
                <p className="font-mono-num mt-1 text-xl font-black">{formatBdt(todayIncome)}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#C49CF8] via-[#A178F1] to-[#8358EA] px-3 py-4 text-center text-white shadow-sm">
                <p className="text-[11px] font-bold text-white/95">গতকালের আয়</p>
                <p className="font-mono-num mt-1 text-xl font-black">{formatBdt(yesterdayIncome)}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#C49CF8] via-[#A178F1] to-[#8358EA] px-3 py-4 text-center text-white shadow-sm">
                <p className="text-[11px] font-bold text-white/95">সূচিপত্রধারী</p>
                <p className="font-mono-num mt-1 text-2xl font-black">{invitedCount}</p>
              </div>
              <div className="rounded-xl bg-gradient-to-br from-[#7ED8FA] via-[#4CB8F5] to-[#279BF0] px-3 py-4 text-center text-white shadow-sm">
                <p className="text-[11px] font-bold text-white/95">যোগ্য পরিচায়করা</p>
                <p className="font-mono-num mt-1 text-2xl font-black">{eligibleCount}</p>
              </div>
            </section>

            {/* Leaderboard Section matching screenshot (Real Data Only) */}
            <section className="pt-1">
              <h2 className="mb-3 text-center text-2xl font-black tracking-tight text-slate-900">
                লিডারবোর্ড
              </h2>

              <div className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#42B8F8] via-[#6B6CE8] to-[#8F4CE8] p-4 shadow-lg">
                <h3 className="mb-3 text-center text-xl font-black text-white drop-shadow-sm">
                  যে ব্যক্তি পুরস্কৃত হয়েছে
                </h3>

                {realLeaderboardRows.length === 0 ? (
                  <div className="rounded-2xl bg-white/90 px-4 py-5 text-center text-xs font-semibold text-slate-600">
                    এখনো কোনো পুরস্কার রেকর্ড যুক্ত হয়নি। বন্ধুদের আমন্ত্রণ জানিয়ে পুরস্কার দাবি করুন!
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {realLeaderboardRows.map((row) => (
                      <div
                        key={row.id}
                        className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-bold text-slate-700 shadow-sm"
                      >
                        <span className="font-mono-num truncate text-left text-slate-800">{row.name}</span>
                        <span className="text-center text-slate-500">{row.status}</span>
                        <span className="font-mono-num text-right font-black text-slate-900">
                          {formatBdt(row.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Share QR Card */}
            <section className="rounded-2xl border border-slate-200 bg-slate-50 p-4 shadow-sm">
              <h3 className="mb-3 text-sm font-black text-[#1E3A8A]">আপনার বন্ধুদের সাথে ভাগ করুন</h3>
              <div className="flex items-center gap-3">
                <div className="flex w-[112px] shrink-0 flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-2">
                  {qrDataUrl ? (
                    <img src={qrDataUrl} alt="Referral QR Code" className="h-24 w-24 object-contain" />
                  ) : (
                    <div className="flex h-24 w-24 items-center justify-center text-xs text-slate-400">
                      QR...
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleSaveQr}
                    className="inline-flex w-full items-center justify-center gap-1 rounded-md bg-slate-900 py-1 text-[10px] font-bold text-white"
                  >
                    <Download className="h-3 w-3" /> সেভ
                  </button>
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="rounded-xl border border-slate-200 bg-white px-3 py-2">
                    <p className="text-[10px] font-semibold text-slate-500">আমন্ত্রণ কোড</p>
                    <p className="font-mono-num text-base font-black text-[#1E3A8A]">{refCode}</p>
                  </div>
                  <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-1.5 pl-2.5">
                    <span className="font-mono-num min-w-0 flex-1 truncate text-[11px] text-slate-600">
                      {inviteUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyLink()}
                      aria-label="লিংক কপি করুন"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#2563EB] text-white"
                    >
                      {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyLink()}
                    className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-[#2563EB] to-[#7C3AED] text-xs font-extrabold text-white shadow"
                  >
                    <Share2 className="h-3.5 w-3.5" />
                    {copied ? 'কপি হয়েছে!' : 'আমন্ত্রণ লিংক শেয়ার করুন'}
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {tab === 'rewards' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-slate-600">
                যোগ্য আমন্ত্রণ: <strong className="text-[#2563EB]">{eligibleCount} জন</strong>
              </span>
              <span className="text-[11px] font-bold text-slate-500">মেয়াদ শেষ হয়নি</span>
            </div>

            {evaluatedMilestones.map((m) => {
              const isLocked = m.status === 'locked';
              const isClaimable = m.status === 'claimable';
              const isClaimed = m.status === 'claimed';

              return (
                <article
                  key={m.id}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-[#F1F5F9] px-3 py-3 shadow-sm"
                >
                  <MedalIcon color={m.medalColor} />

                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold text-slate-700">
                      মোট {m.required} টির বেশি বৈধ আমন্ত্রিত।
                    </p>
                    <p className="font-mono-num mt-1 text-sm font-black text-slate-600">
                      🪙 {m.amount.toFixed(2)}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="font-mono-num text-base font-black text-[#4F46E5]">
                      {Math.min(m.current, m.required)}
                      <span className="text-xs font-semibold text-slate-400"> / {m.required}</span>
                    </span>

                    <button
                      type="button"
                      disabled={isLocked || isClaimed || claimingId === m.id}
                      onClick={() => void handleClaimMilestone(m)}
                      className={`min-w-[82px] rounded-lg px-3 py-1.5 text-xs font-extrabold text-white shadow-sm transition-transform active:scale-95 ${
                        isClaimed
                          ? 'bg-emerald-500 opacity-95'
                          : isClaimable
                            ? 'bg-gradient-to-r from-[#2563EB] to-[#7C3AED] hover:brightness-110'
                            : 'bg-gradient-to-r from-[#7DD3FC] to-[#A78BFA] opacity-80'
                      }`}
                    >
                      {isClaimed
                        ? 'গৃহীত'
                        : claimingId === m.id
                          ? 'হচ্ছে...'
                          : isClaimable
                            ? 'দাবি করুন'
                            : 'উপলব্ধ'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {tab === 'income' && (
          <div className="space-y-3">
            <div className="rounded-2xl bg-gradient-to-br from-[#2563EB] to-[#7C3AED] p-5 text-white shadow-md">
              <p className="text-xs font-semibold text-blue-100">মোট অর্জিত কমিশন ও বোনাস</p>
              <p className="font-mono-num mt-1 text-3xl font-black text-[#FEF08A]">
                {formatBdt(totalCommissionEarned)}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">আজকের আয়</p>
                <p className="font-mono-num mt-1 text-lg font-black text-slate-900">
                  {formatBdt(todayIncome)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">গতকালের আয়</p>
                <p className="font-mono-num mt-1 text-lg font-black text-slate-900">
                  {formatBdt(yesterdayIncome)}
                </p>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-600">
              <p className="mb-1 font-extrabold text-slate-900">কমিশন ধাপসমূহ (বৈধ আমন্ত্রণ):</p>
              <ul className="space-y-1">
                {evaluatedMilestones.map((m) => (
                  <li key={m.id} className="flex justify-between">
                    <span>{m.required} জন বন্ধু আমন্ত্রণ</span>
                    <strong className="font-mono-num text-[#2563EB]">{formatBdt(m.amount, false)}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'records' && (
          <div className="space-y-2.5">
            <h2 className="text-sm font-black text-slate-900">
              রেফারেল ও কমিশন রেকর্ড ({referralTxs.length})
            </h2>
            {referralTxs.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 py-10 text-center text-xs font-semibold text-slate-500">
                এখনো কোনো রেফারেল বোনাস রেকর্ড নেই।
              </div>
            ) : (
              <div className="divide-y divide-slate-200 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                {referralTxs.map((tx) => (
                  <div key={tx.id} className="flex items-center justify-between px-4 py-3 text-xs">
                    <div className="min-w-0 pr-3">
                      <p className="truncate font-bold text-slate-900">{tx.note || tx.method}</p>
                      <p className="text-[10px] text-slate-500">
                        {new Date(tx.createdAtIso).toLocaleString()}
                      </p>
                    </div>
                    <span className="font-mono-num shrink-0 font-black text-emerald-600">
                      +{formatBdt(tx.amount)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Rules Modal */}
      {rulesOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setRulesOpen(false)}
        >
          <div
            className="w-full max-w-[360px] rounded-2xl bg-white p-5 text-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-base font-black text-[#1E3A8A]">কমিশন ও বোনাস নিয়মাবলী</h3>
              <button
                type="button"
                onClick={() => setRulesOpen(false)}
                className="rounded-full p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="space-y-2 text-xs leading-relaxed text-slate-600">
              <p>১. আপনার রেফারেল কোড বা লিংক দিয়ে নতুন বন্ধু রেজিস্ট্রেশন করলে অ্যাডমিন যাচাইয়ের পর যোগ্য আমন্ত্রণ সংখ্যা বাড়বে।</p>
              <p>২. ৩, ৫, ৭, ১২, ২০ এবং ৫০ জন যোগ্য আমন্ত্রণ পূরণ হলে <strong>পুরস্কার</strong> ট্যাব থেকে অতিরিক্ত নির্দিষ্ট কমিশন বোনাস দাবি করতে পারবেন।</p>
              <p>৩. প্রতিটি মাইলফলক বোনাস প্রতি অ্যাকাউন্টে একবারই দাবি করা যাবে এবং তা সরাসরি আপনার ব্যালেন্সে যুক্ত হবে।</p>
            </div>
            <button
              type="button"
              onClick={() => setRulesOpen(false)}
              className="mt-4 w-full rounded-full bg-[#C81E1E] py-2.5 text-xs font-extrabold text-white"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}

      {/* Floating Blue Live Chat FAB */}
      {onOpenSupport && (
        <button
          type="button"
          onClick={onOpenSupport}
          aria-label="Live Chat Support"
          className="fixed bottom-5 right-4 z-30 flex h-13 w-13 items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-white shadow-[0_8px_22px_rgba(37,99,235,0.45)] transition-transform active:scale-95"
        >
          <MessageCircle className="h-6 w-6" />
        </button>
      )}
    </div>
  );
}
