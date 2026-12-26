import { useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ImagePlus,
  MessageCircle,
  RefreshCw,
} from 'lucide-react';
import { useKotipoti } from '../../context/KotipotiContext';
import { generateCaptchaCode } from '../../utils/winnerFormat';

const CATEGORIES = [
  'ডিপোজিট / উত্তোলন সমস্যা',
  'গেম বা টেকনিক্যাল সমস্যা',
  'বোনাস / গিফট কোড সমস্যা',
  'টুর্নামেন্ট সংক্রান্ত অভিযোগ',
  'অ্যাকাউন্ট / নিরাপত্তা পরামর্শ',
  'নতুন ফিচার পরামর্শ',
];

function CaptchaSvg({ code, onRefresh }: { code: string; onRefresh: () => void }) {
  const colors = ['#7F1D1D', '#0F766E', '#1D4ED8', '#6B21A8', '#065F46'];
  return (
    <button
      type="button"
      onClick={onRefresh}
      title="নতুন কোড আনতে ট্যাপ করুন"
      className="relative flex h-12 w-36 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-300 bg-gradient-to-br from-slate-100 via-cyan-50 to-slate-200 shadow-inner active:scale-95"
    >
      <svg viewBox="0 0 140 44" className="h-full w-full">
        <path d="M4 30 Q45 14 136 28" stroke="#0284C7" strokeWidth="1.5" fill="none" opacity="0.55" />
        <path d="M10 14 Q70 36 130 12" stroke="#475569" strokeWidth="1.2" fill="none" opacity="0.5" />
        {code.split('').map((ch, i) => (
          <text
            key={i}
            x={16 + i * 24}
            y={30 + (i % 2 === 0 ? -3 : 3)}
            fill={colors[i % colors.length]}
            fontSize="24"
            fontWeight="800"
            transform={`rotate(${(i % 2 === 0 ? -10 : 9) + i} ${16 + i * 24} 28)`}
            style={{ fontFamily: 'monospace' }}
          >
            {ch}
          </text>
        ))}
      </svg>
      <RefreshCw className="absolute right-1 top-1 h-3 w-3 text-slate-400" />
    </button>
  );
}

export function FeedbackPage({
  onBack,
  onOpenChat,
}: {
  onBack: () => void;
  onOpenChat: () => void;
}) {
  const { submitFeedback } = useKotipoti();
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [captcha, setCaptcha] = useState(() => generateCaptchaCode(5));
  const [captchaInput, setCaptchaInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMsg, setDoneMsg] = useState<string | null>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    setAttachmentName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(typeof reader.result === 'string' ? reader.result : null);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDoneMsg(null);
    if (message.trim().length < 5) {
      setError('দয়া করে বিস্তারিত লিখুন (কমপক্ষে ৫ অক্ষর)।');
      return;
    }
    if (captchaInput.trim() !== captcha) {
      setError('যাচাইকরণ কোড মিলেনি! অনুগ্রহ করে সঠিক কোড লিখুন।');
      setCaptcha(generateCaptchaCode(5));
      setCaptchaInput('');
      return;
    }
    setSubmitting(true);
    const res = await submitFeedback({ category, message, attachmentName });
    setSubmitting(false);
    if (!res.ok) {
      setError(res.message);
      return;
    }
    setDoneMsg(res.message);
    setMessage('');
    setAttachmentName(undefined);
    setPreviewUrl(null);
    setCaptchaInput('');
    setCaptcha(generateCaptchaCode(5));
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 pb-20">
      {/* Red Header Bar */}
      <header className="sticky top-0 z-30 flex items-center justify-between bg-[#C81E1E] px-3 py-3 text-white shadow">
        <button
          type="button"
          onClick={onBack}
          className="flex h-8 w-8 items-center justify-center rounded-lg active:bg-white/15"
          aria-label="Back"
        >
          <ChevronLeft className="h-6 w-6 text-[#FDE047]" />
        </button>
        <h1 className="text-base font-extrabold tracking-wide">অভিযোগ / পরামর্শ</h1>
        <div className="w-8" />
      </header>

      <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-[460px] space-y-4 p-4">
        {/* Category Dropdown with Blue Chevron Button */}
        <div className="relative flex overflow-hidden rounded-xl border border-slate-200 bg-[#EEF1F5]">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="w-full appearance-none bg-transparent py-3 pl-3.5 pr-14 text-sm font-semibold text-slate-700 outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                * {c}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute bottom-0 right-0 top-0 flex w-12 items-center justify-center bg-[#3B82F6] text-white">
            <ChevronDown className="h-5 w-5" />
          </div>
        </div>

        {/* Message Textarea with 0/500 counter */}
        <div className="rounded-xl border border-slate-200 bg-[#EEF1F5] p-3.5">
          <div className="mb-1.5 text-xs font-bold text-slate-600">* কিছু উন্নত করা যাবে কিনা?</div>
          <textarea
            rows={5}
            maxLength={500}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="দয়া করে বিষয়বস্তু লিখুন"
            className="w-full resize-none bg-transparent text-sm text-slate-800 placeholder:text-slate-400 outline-none"
          />
          <div className="mt-1 text-right text-xs font-semibold text-slate-500">
            ( {message.length} / 500 )
          </div>
        </div>

        {/* Optional Image Upload Box */}
        <label className="flex min-h-[124px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-[#EEF1F5] p-4 text-center transition hover:border-blue-400">
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
          {previewUrl ? (
            <>
              <img
                src={previewUrl}
                alt="Attachment preview"
                className="max-h-28 rounded-lg object-contain shadow"
              />
              <span className="text-[11px] font-semibold text-slate-600">{attachmentName}</span>
            </>
          ) : (
            <>
              <ImagePlus className="h-9 w-9 text-slate-400" />
              <span className="text-sm font-semibold text-slate-500">আপলোড করুন</span>
            </>
          )}
        </label>

        {/* Captcha Input + Slanted SVG */}
        <div className="flex items-center gap-2.5">
          <input
            type="text"
            maxLength={5}
            value={captchaInput}
            onChange={(e) => setCaptchaInput(e.target.value.replace(/\D/g, ''))}
            placeholder="* যাচাইকরণ কোড"
            className="h-12 flex-1 rounded-xl border border-slate-200 bg-[#EEF1F5] px-3.5 text-sm font-bold text-slate-800 placeholder:font-normal placeholder:text-slate-400 outline-none focus:border-blue-400"
          />
          <CaptchaSvg
            code={captcha}
            onRefresh={() => {
              setCaptcha(generateCaptchaCode(5));
              setCaptchaInput('');
            }}
          />
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
            {error}
          </div>
        )}
        {doneMsg && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-bold text-emerald-700">
            {doneMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className={`h-12 w-full rounded-xl text-sm font-extrabold transition active:scale-[0.99] disabled:opacity-60 ${
            message.trim().length >= 5 && captchaInput.length === 5
              ? 'bg-[#C81E1E] text-white shadow-lg'
              : 'bg-[#DCE1E7] text-slate-500'
          }`}
        >
          {submitting ? 'জমা হচ্ছে...' : 'জমা দিন'}
        </button>
      </form>

      {/* Floating Blue Live Chat FAB */}
      <button
        type="button"
        onClick={onOpenChat}
        aria-label="Live Chat Support"
        className="fixed bottom-6 right-5 z-30 flex h-13 w-13 items-center justify-center rounded-full border-2 border-white bg-[#2563EB] text-white shadow-xl active:scale-95"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    </div>
  );
}
