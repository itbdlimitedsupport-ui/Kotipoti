import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Gift, Lock, Phone, ShieldCheck, Sparkles, User } from 'lucide-react';
import { KOTIPOTI_ASSETS } from '../../data/kotipotiData';
import { useKotipoti } from '../../context/KotipotiContext';
import { validateBdPhone } from '../../utils/kotipotiFormat';

export function AuthScreen() {
  const { signInWithGoogle, registerAccount, setAdminModalOpen, showToast, appSettings } = useKotipoti();
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Hidden 5-tap logo trigger for Admin Panel login
  const tapCountRef = useRef(0);
  const lastTapRef = useRef(0);

  useEffect(() => {
    try {
      const refParam = new URLSearchParams(window.location.search).get('r');
      if (refParam && refParam.trim().length >= 3) {
        setReferralCode(refParam.trim().slice(0, 24));
      }
    } catch {
      // ignore
    }
  }, []);

  function handleLogoTap() {
    const now = Date.now();
    if (now - lastTapRef.current > 2500) {
      tapCountRef.current = 0;
    }
    lastTapRef.current = now;
    tapCountRef.current += 1;

    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      setAdminModalOpen(true);
      showToast('অ্যাডমিন প্যানেল লগইন খোলা হয়েছে');
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setGoogleLoading(true);
    try {
      await signInWithGoogle(false);
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const check = validateBdPhone(phone);
    if (!check.valid) {
      setError(check.message ?? 'সঠিক মোবাইল নম্বর দিন।');
      return;
    }
    if (password.trim().length < 4) {
      setError('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।');
      return;
    }
    if (mode === 'register') {
      if (!displayName.trim()) {
        setError('আপনার নাম লিখুন।');
        return;
      }
      if (password !== confirmPassword) {
        setError('পাসওয়ার্ড দুটি মিলছে না।');
        return;
      }
      if (!acceptedTerms) {
        setError('শর্তাবলী মেনে নিন।');
        return;
      }
    }

    setSubmitting(true);
    try {
      const res = await registerAccount({
        mode,
        displayName: displayName.trim() || 'কোটিপতি সদস্য',
        phone: check.normalized,
        password: password.trim(),
        referralCode: referralCode.trim() || undefined,
      });
      if (!res.ok && res.message) {
        setError(res.message);
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#043927] via-[#062C22] to-[#051814] px-4 py-6">
      {/* Lush emerald & warm gold layered background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#10B981]/25 blur-[110px]" />
        <div className="absolute -right-24 top-1/4 h-72 w-72 rounded-full bg-[#F59E0B]/20 blur-[110px]" />
        <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-[#DC2626]/15 blur-[120px]" />
      </div>

      <div className="relative w-full max-w-[430px] overflow-hidden rounded-[28px] border border-[#FDE68A]/35 bg-[#07291F]/90 shadow-[0_24px_70px_rgba(0,0,0,0.65)] backdrop-blur-xl">
        {/* Emerald-to-Gold Crown Hero Strip */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#0B663A] via-[#084C2C] to-[#063321] px-6 pb-5 pt-6 text-center">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 20% 20%, #FDE68A 0%, transparent 45%), radial-gradient(circle at 80% 80%, #10B981 0%, transparent 50%)',
            }}
          />
          <button
            type="button"
            onClick={handleLogoTap}
            aria-label="কোটিপতি লোগো"
            className="relative mx-auto block h-20 w-20 overflow-hidden rounded-2xl border-2 border-[#FDE68A]/70 bg-[#051F16] shadow-[0_8px_28px_rgba(245,158,11,0.35)] transition-transform active:scale-95"
          >
            <img
              src={KOTIPOTI_ASSETS.logo}
              alt="কোটিপতি লোগো"
              className="h-full w-full object-cover"
            />
          </button>

          <h1 className="relative mt-3 bg-gradient-to-r from-[#FFF7C2] via-[#FDE68A] to-[#F59E0B] bg-clip-text text-3xl font-black tracking-tight text-transparent">
            কোটিপতি
          </h1>
          <p className="relative mt-1 text-xs font-medium text-emerald-100/90">
            বাংলাদেশের প্রিমিয়াম গেমিং ও লাইভ স্পোর্টস হাব
          </p>

          {mode === 'register' && appSettings.firstDepositBonusPercent > 0 && (
            <div className="relative mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A]/50 bg-gradient-to-r from-[#DC2626] via-[#E11D48] to-[#B91C1C] px-3.5 py-1 text-[11px] font-extrabold text-white shadow-md">
              <Sparkles className="h-3.5 w-3.5 text-[#FDE68A]" />
              প্রথম ডিপোজিটে {appSettings.firstDepositBonusPercent}% বোনাস অফার
            </div>
          )}
        </div>

        {/* Form Body */}
        <div className="space-y-4 px-5 pb-6 pt-4">
          {/* Vibrant Segmented Toggle */}
          <div className="grid grid-cols-2 rounded-2xl border border-emerald-400/25 bg-[#041B14] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[42px] rounded-xl text-sm font-extrabold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white shadow-[0_4px_14px_rgba(220,38,38,0.4)]'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              রেজিস্ট্রেশন
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`min-h-[42px] rounded-xl text-sm font-extrabold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white shadow-[0_4px_14px_rgba(220,38,38,0.4)]'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              লগইন
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3" noValidate>
            {mode === 'register' && (
              <div className="space-y-1">
                <label htmlFor="auth-name" className="block px-1 text-[11px] font-bold text-emerald-100">
                  পূর্ণ নাম
                </label>
                <div className="flex h-12 items-center gap-2.5 rounded-xl border border-emerald-300/25 bg-white px-3 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[#0B663A]">
                    <User className="h-4 w-4" />
                  </span>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="আপনার নাম লিখুন"
                    className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label htmlFor="auth-phone" className="block px-1 text-[11px] font-bold text-emerald-100">
                মোবাইল নম্বর
              </label>
              <div className="flex h-12 items-center gap-2 rounded-xl border border-emerald-300/25 bg-white px-3 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-[#DC2626]">
                  <Phone className="h-4 w-4" />
                </span>
                <span className="border-r border-slate-200 pr-2 font-mono-num text-xs font-extrabold text-slate-700">
                  +880
                </span>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="17XXXXXXXX"
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="auth-pass" className="block px-1 text-[11px] font-bold text-emerald-100">
                পাসওয়ার্ড
              </label>
              <div className="flex h-12 items-center gap-2.5 rounded-xl border border-emerald-300/25 bg-white px-3 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="auth-pass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="কমপক্ষে ৪ অক্ষর দিন"
                  className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label="পাসওয়ার্ড দেখুন"
                  className="flex h-8 w-8 shrink-0 items-center justify-center text-slate-500 hover:text-slate-800"
                >
                  {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {mode === 'register' && (
              <>
                <div className="space-y-1">
                  <label htmlFor="auth-pass-confirm" className="block px-1 text-[11px] font-bold text-emerald-100">
                    পাসওয়ার্ড নিশ্চিত করুন
                  </label>
                  <div className="flex h-12 items-center gap-2.5 rounded-xl border border-emerald-300/25 bg-white px-3 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                      <Lock className="h-4 w-4" />
                    </span>
                    <input
                      id="auth-pass-confirm"
                      type={showPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="আবার পাসওয়ার্ড দিন"
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label htmlFor="auth-referral" className="block px-1 text-[11px] font-bold text-emerald-100">
                    রেফারেল কোড (ঐচ্ছিক)
                  </label>
                  <div className="flex h-12 items-center gap-2.5 rounded-xl border border-[#FDE68A]/45 bg-[#FFFBEB] px-3 focus-within:border-[#F59E0B]">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-amber-200 text-amber-900">
                      <Gift className="h-4 w-4" />
                    </span>
                    <input
                      id="auth-referral"
                      type="text"
                      value={referralCode}
                      onChange={(e) => setReferralCode(e.target.value)}
                      placeholder="বন্ধুর আমন্ত্রণ কোড থাকলে দিন"
                      className="w-full bg-transparent text-sm font-semibold text-slate-900 placeholder:text-amber-700/60 focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2 pt-1 text-[11px] leading-snug text-emerald-100/90">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded accent-[#F59E0B]"
                  />
                  <span>আমি ১৮+ বছর এবং কোটিপতির শর্তাবলী ও নীতিমালা মেনে নিচ্ছি।</span>
                </label>
              </>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-rose-400/50 bg-rose-500/20 px-3 py-2 text-xs font-bold text-rose-100">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="mt-1 flex min-h-[50px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] px-6 py-3 text-base font-black text-[#1C1202] shadow-[0_8px_24px_rgba(245,158,11,0.45)] transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {submitting
                ? 'প্রসেস হচ্ছে...'
                : mode === 'register'
                  ? 'একাউন্ট তৈরি করুন'
                  : 'লগইন করুন'}
            </button>
          </form>

          <div className="flex items-center gap-3 text-[11px] text-emerald-200/70">
            <span className="h-px flex-1 bg-emerald-400/20" />
            <span>অথবা</span>
            <span className="h-px flex-1 bg-emerald-400/20" />
          </div>

          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={() => void handleGoogleLogin()}
            className="flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-2xl border border-emerald-300/35 bg-white/10 px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4 text-[#FDE68A]" />
            {googleLoading ? 'সংযোগ হচ্ছে...' : 'Google দিয়ে প্রবেশ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
