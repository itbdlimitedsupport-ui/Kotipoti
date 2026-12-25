import { useState } from 'react';
import { ArrowLeft, CheckCircle2, Gift, Sparkles } from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { formatBdt } from '../../utils/kotipotiFormat';

export function GiftCodePage({ onBack }: { onBack: () => void }) {
  const { claimGiftCode, claimedRewards } = useKotipoti();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const giftHistory = claimedRewards.filter((r) => r.rewardId.startsWith('gift_'));

  async function handleRedeem() {
    if (!code.trim()) {
      setFeedback({ ok: false, text: 'অনুগ্রহ করে গিফট কোড লিখুন।' });
      return;
    }
    setLoading(true);
    setFeedback(null);
    const res = await claimGiftCode(code);
    setLoading(false);
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCode('');
  }

  return (
    <div className="min-h-[80vh] space-y-4 rounded-3xl bg-[#F4F5F7] pb-6 text-slate-900 shadow-2xl overflow-hidden">
      {/* Warm Yellow Header matching reference screenshot */}
      <header className="relative flex items-center justify-center bg-gradient-to-r from-[#F59E0B] via-[#FBBF24] to-[#F59E0B] px-4 py-3.5 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          aria-label="পিছনে"
          className="absolute left-3 flex h-8 w-8 items-center justify-center rounded-full bg-white/25 text-white"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <h1 className="text-base font-extrabold tracking-wide">গিফট কোড (Gift)</h1>
      </header>

      {/* Gift Hero Card */}
      <div className="px-4">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F97316] via-[#FB923C] to-[#F59E0B] p-6 text-center text-white shadow-lg">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-white/25 shadow-inner backdrop-blur">
            <Gift className="h-11 w-11 text-white drop-shadow" aria-hidden="true" />
          </div>
          <p className="mt-3 text-sm font-black">হাই, আপনাকে স্বাগতম!</p>
          <p className="mt-1 text-xs font-medium text-amber-50">
            আমাদের পক্ষ থেকে আপনার জন্য বিশেষ উপহার কোড এখানে লিখুন
          </p>
        </div>
      </div>

      {/* Input & Receive Card */}
      <section className="mx-4 space-y-4 rounded-3xl bg-white p-5 shadow-md">
        <p className="text-xs font-bold text-slate-700">অনুগ্রহ করে গিফট কোডটি নিচে লিখুন</p>
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="যেমন: KOTIPOTI2026"
          className="font-mono-num w-full rounded-full border border-slate-200 bg-slate-100 px-5 py-3.5 text-sm font-extrabold tracking-wider text-slate-900 placeholder:font-sans placeholder:font-medium placeholder:tracking-normal placeholder:text-slate-400 focus:border-[#F59E0B] focus:outline-none"
        />

        {feedback && (
          <div
            className={`flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-bold ${
              feedback.ok ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
            }`}
          >
            {feedback.ok && <CheckCircle2 className="h-4 w-4 shrink-0" />}
            <span>{feedback.text}</span>
          </div>
        )}

        <button
          type="button"
          disabled={loading}
          onClick={() => void handleRedeem()}
          className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-sm font-extrabold text-white shadow-lg transition-transform active:scale-[0.98] disabled:opacity-60"
        >
          {loading ? 'যাচাই হচ্ছে...' : 'পুরস্কার গ্রহণ করুন (Receive)'}
        </button>

        <div className="flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
          <p>
            প্রতিটি গিফট কোড একজন সদস্য একবারই ব্যবহার করতে পারবেন। নতুন গিফট কোডের জন্য আমাদের লাইভ চ্যাট বা অ্যাডমিন ঘোষণায় নজর রাখুন।
          </p>
        </div>
      </section>

      {/* Redemption History */}
      <section className="mx-4 space-y-2.5 rounded-3xl bg-white p-5 shadow-md">
        <h2 className="text-xs font-extrabold text-slate-800">রিডিম ইতিহাস ({giftHistory.length})</h2>
        {giftHistory.length === 0 ? (
          <p className="py-5 text-center text-xs text-slate-400">এখনো কোনো গিফট কোড ব্যবহার করা হয়নি।</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {giftHistory.map((item) => (
              <div key={item.rewardId} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold text-slate-800">{item.title}</p>
                  <p className="text-[10px] text-slate-400">
                    {new Date(item.createdAtIso).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-mono-num font-black text-emerald-600">
                  +{formatBdt(item.amount, false)}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
