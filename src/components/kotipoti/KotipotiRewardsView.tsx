import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Check, Copy, Download, Gift, Share2, Sparkles, TrendingUp, Users } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { formatBdt } from '../../utils/kotipotiFormat';

export function KotipotiRewardsView() {
  const { profile, transactions, appSettings, showToast } = useKotipoti();
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const isEn = profile?.language === 'en';
  const refCode = profile?.referralCode ?? 'ktp0000';
  const origin =
    typeof window !== 'undefined' && window.location.origin
      ? window.location.origin
      : 'https://kotipoti.app';
  const inviteUrl = `${origin}/?r=${refCode}`;
  const bonusAmount = Number(appSettings.referralBonus ?? 0);

  // Real data computed strictly from transactions & profile
  const referralTxs = transactions.filter(
    (tx) =>
      tx.method.includes('রেফারেল') ||
      (tx.note ?? '').includes('আমন্ত্রণ') ||
      (tx.note ?? '').includes('রেফারেল'),
  );
  const totalRefBonusEarned = referralTxs.reduce((acc, tx) => acc + Number(tx.amount ?? 0), 0);
  const invitedCount = profile?.memberCount ?? 0;
  const eligibleCount = profile?.eligibleReferrals ?? 0;
  const nextMilestone = invitedCount < 5 ? 5 : invitedCount < 10 ? 10 : invitedCount < 25 ? 25 : 50;
  const milestonePct = Math.min(100, Math.round((invitedCount / nextMilestone) * 100));

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(inviteUrl, {
      width: 200,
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
      showToast(isEn ? 'Invite link copied!' : 'রেফারেল লিংক কপি হয়েছে!');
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

  return (
    <div className="space-y-4 pb-6">
      {/* Warm Gold Hero Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[#FDE047]/45 bg-gradient-to-br from-[#F59E0B] via-[#EA580C] to-[#7C2D12] p-5 text-white shadow-2xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[10px] font-bold text-[#FEF08A]">
              <Sparkles className="h-3 w-3" /> {isEn ? 'Real-Time Referral Data' : 'রিয়েল রেফারেল ড্যাশবোর্ড'}
            </span>
            <h1 className="text-xl font-black tracking-tight">
              {isEn ? 'Invite Friends & Earn' : 'বন্ধুদের আমন্ত্রণ জানান'}
            </h1>
            <p className="text-xs text-amber-50/95">
              প্রতি সফল আমন্ত্রণে <strong className="text-[#FEF08A]">{formatBdt(bonusAmount, false)}</strong> ভার্চুয়াল বোনাস!
            </p>
          </div>
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/20 shadow-inner backdrop-blur">
            <Gift className="h-7 w-7 text-[#FEF08A]" aria-hidden="true" />
          </div>
        </div>

        {/* Total Bonus Earned Highlight */}
        <div className="relative mt-4 grid grid-cols-2 gap-2.5 rounded-2xl bg-black/25 p-3 backdrop-blur-sm">
          <div>
            <p className="text-[10px] font-semibold text-amber-100">মোট রেফারেল আয়</p>
            <p className="font-mono-num text-xl font-black text-[#FEF08A]">
              {formatBdt(totalRefBonusEarned, false)}
            </p>
          </div>
          <div className="border-l border-white/20 pl-3">
            <p className="text-[10px] font-semibold text-amber-100">আপনার কোড</p>
            <p className="font-mono-num text-xl font-black text-white">{refCode}</p>
          </div>
        </div>
      </section>

      {/* Real 4-KPI Grid */}
      <section className="grid grid-cols-2 gap-2.5">
        <div className="rounded-2xl border border-[#22D3EE]/30 bg-gradient-to-br from-[#0F2A3F] to-[#0B1224] p-3.5 shadow-md">
          <div className="flex items-center justify-between text-cyan-200">
            <p className="text-[11px] font-semibold">আজকের আয়</p>
            <TrendingUp className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono-num mt-1 text-lg font-black text-white">
            {formatBdt(profile?.todayEarnings ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#A855F7]/30 bg-gradient-to-br from-[#2B174D] to-[#110D24] p-3.5 shadow-md">
          <p className="text-[11px] font-semibold text-purple-200">গতকালের আয়</p>
          <p className="font-mono-num mt-1 text-lg font-black text-white">
            {formatBdt(profile?.yesterdayEarnings ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-emerald-400/30 bg-gradient-to-br from-[#064E3B] to-[#091916] p-3.5 shadow-md">
          <div className="flex items-center justify-between text-emerald-200">
            <p className="text-[11px] font-semibold">মোট বন্ধু</p>
            <Users className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono-num mt-1 text-xl font-black text-white">{invitedCount}</p>
        </div>

        <div className="rounded-2xl border border-amber-400/30 bg-gradient-to-br from-[#451A03] to-[#1A1008] p-3.5 shadow-md">
          <div className="flex items-center justify-between text-amber-200">
            <p className="text-[11px] font-semibold">যোগ্য রেফারেল</p>
            <Award className="h-3.5 w-3.5" />
          </div>
          <p className="font-mono-num mt-1 text-xl font-black text-[#FEF08A]">{eligibleCount}</p>
        </div>
      </section>

      {/* Milestone Progress Card */}
      <section className="kotipoti-glass space-y-2 rounded-2xl p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#FDE68A]">আমন্ত্রণ মাইলফলক</span>
          <span className="font-mono-num font-bold text-[#22D3EE]">
            {invitedCount} / {nextMilestone} জন
          </span>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-black/45">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#FDE047] via-[#F59E0B] to-[#10B981] transition-all"
            style={{ width: `${milestonePct}%` }}
          />
        </div>
        <p className="text-[10px] text-slate-300">
          সকল সংখ্যা আপনার রিয়েল ক্লাউড প্রোফাইল ও অ্যাডমিন অনুমোদিত রেফারেল থেকে হিসাব করা হয়েছে।
        </p>
      </section>

      {/* How It Works (3 crisp steps) */}
      <section className="grid grid-cols-3 gap-2 text-center">
        {[
          { step: '১', title: 'লিংক শেয়ার', desc: 'বন্ধুকে পাঠান' },
          { step: '২', title: 'রেজিস্ট্রেশন', desc: 'কোড ব্যবহার করবে' },
          { step: '৩', title: 'বোনাস পান', desc: `${formatBdt(bonusAmount, false)} অ্যাডমিন অ্যাপ্রুভে` },
        ].map((item) => (
          <div key={item.step} className="kotipoti-glass rounded-2xl p-3">
            <span className="mx-auto flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#FDE047] to-[#D97706] text-xs font-black text-[#090B16]">
              {item.step}
            </span>
            <p className="mt-1.5 text-[11px] font-bold text-white">{item.title}</p>
            <p className="mt-0.5 text-[9px] leading-tight text-slate-300">{item.desc}</p>
          </div>
        ))}
      </section>

      {/* Referral QR & Share Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-black text-slate-900">শেয়ার কার্ড ও QR কোড</h2>
          <span className="font-mono-num rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-black text-amber-800">
            {refCode}
          </span>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="flex w-[124px] shrink-0 flex-col items-center gap-1.5 self-center rounded-2xl border border-slate-200 bg-slate-50 p-2 shadow-sm">
            {qrDataUrl ? (
              <img src={qrDataUrl} alt="Referral QR Code" className="h-[104px] w-[104px] object-contain" />
            ) : (
              <div className="flex h-[104px] w-[104px] items-center justify-center bg-slate-100 text-[10px] text-slate-500">
                QR…
              </div>
            )}
            <button
              type="button"
              onClick={handleSaveQr}
              className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-[#0F172A] py-1.5 text-[10px] font-bold text-white"
            >
              <Download className="h-3 w-3" /> QR সেভ
            </button>
          </div>

          <div className="min-w-0 flex-1 space-y-2.5">
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1.5 pl-3">
              <span className="font-mono-num min-w-0 flex-1 truncate text-xs font-bold text-slate-700">
                {inviteUrl}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                aria-label="লিংক কপি করুন"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F59E0B] text-white"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="min-h-[42px] w-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-xs font-extrabold text-white shadow"
            >
              {copied ? 'কপি সম্পন্ন হয়েছে!' : 'আমন্ত্রণ লিংক কপি করুন'}
            </button>
            <div className="flex flex-wrap gap-1.5">
              {['WhatsApp', 'Telegram', 'Facebook', 'IMO'].map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(inviteUrl);
                    showToast(`${name}-এ শেয়ারের জন্য লিংক কপি হয়েছে!`);
                  }}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-[10px] font-bold text-slate-700"
                >
                  <Share2 className="h-3 w-3 text-[#EA580C]" /> {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Real Referral Bonus History */}
      <section className="kotipoti-glass space-y-2.5 rounded-2xl p-4">
        <h2 className="text-sm font-bold text-white">রেফারেল ও বোনাস রেকর্ড ({referralTxs.length})</h2>
        {referralTxs.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">
            এখনো কোনো রেফারেল বোনাস যুক্ত হয়নি। বন্ধুদের আমন্ত্রণ জানিয়ে আয় শুরু করুন!
          </p>
        ) : (
          <div className="divide-y divide-white/10">
            {referralTxs.slice(0, 10).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between py-2.5 text-xs">
                <div className="min-w-0 pr-2">
                  <p className="truncate font-semibold text-white">{tx.note || tx.method}</p>
                  <p className="text-[10px] text-slate-400">
                    {new Date(tx.createdAtIso).toLocaleString()}
                  </p>
                </div>
                <span className="font-mono-num shrink-0 font-bold text-emerald-300">
                  +{formatBdt(tx.amount, false)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
