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
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-gradient-to-b from-[#043927] via-[#062C22] to-[#051814] px-3.5 py-4">
      {/* Subtle emerald & gold ambient glow */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#10B981]/25 blur-[100px]" />
        <div className="absolute -right-24 top-1/4 h-64 w-64 rounded-full bg-[#F59E0B]/20 blur-[100px]" />
        <div className="absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-[#DC2626]/12 blur-[110px]" />
      </div>

      <div className="relative w-full max-w-[390px] overflow-hidden rounded-[24px] border border-[#FDE68A]/35 bg-[#07291F]/92 shadow-[0_20px_60px_rgba(0,0,0,0.62)] backdrop-blur-xl">
        {/* Compact Emerald-to-Gold Hero Header */}
        <div className="relative overflow-hidden bg-gradient-to-r from-[#0B663A] via-[#084C2C] to-[#063321] px-4 py-3.5">
          <div
            className="pointer-events-none absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'radial-gradient(circle at 15% 25%, #FDE68A 0%, transparent 48%), radial-gradient(circle at 85% 75%, #10B981 0%, transparent 50%)',
            }}
          />
          <div className="relative flex items-center gap-3">
            <button
              type="button"
              onClick={handleLogoTap}
              aria-label="কোটিপতি লোগো"
              className="h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 border-[#FDE68A]/70 bg-[#051F16] shadow-[0_6px_18px_rgba(245,158,11,0.32)] transition-transform active:scale-95"
            >
              <img
                src={KOTIPOTI_ASSETS.logo}
                alt="কোটিপতি লোগো"
                className="h-full w-full object-cover"
              />
            </button>

            <div className="min-w-0 flex-1 text-left">
              <h1 className="bg-gradient-to-r from-[#FFF7C2] via-[#FDE68A] to-[#F59E0B] bg-clip-text text-[22px] font-black leading-tight tracking-tight text-transparent">
                কোটিপতি
              </h1>
              <p className="truncate text-[11px] font-medium text-emerald-100/85">
                প্রিমিয়াম গেমিং ও লাইভ স্পোর্টস হাব
              </p>
            </div>
          </div>

          {mode === 'register' && appSettings.firstDepositBonusPercent > 0 && (
            <div className="relative mt-2.5 flex items-center justify-center gap-1.5 rounded-full border border-[#FDE68A]/45 bg-gradient-to-r from-[#DC2626] via-[#E11D48] to-[#B91C1C] px-3 py-1 text-[10.5px] font-extrabold text-white shadow-sm">
              <Sparkles className="h-3 w-3 shrink-0 text-[#FDE68A]" />
              <span>প্রথম ডিপোজিটে {appSettings.firstDepositBonusPercent}% বোনাস অফার</span>
            </div>
          )}
        </div>

        {/* Compact Form Body */}
        <div className="space-y-3 px-4 pb-4 pt-3">
          {/* Slim Segmented Mode Switch */}
          <div className="grid grid-cols-2 rounded-xl border border-emerald-400/25 bg-[#041B14] p-0.5">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`min-h-[36px] rounded-[10px] text-xs font-extrabold transition-all ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white shadow-[0_3px_10px_rgba(220,38,38,0.4)]'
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
              className={`min-h-[36px] rounded-[10px] text-xs font-extrabold transition-all ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-[#EF4444] to-[#DC2626] text-white shadow-[0_3px_10px_rgba(220,38,38,0.4)]'
                  : 'text-emerald-200/75 hover:text-white'
              }`}
            >
              লগইন
            </button>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5" noValidate>
            {mode === 'register' && (
              <div className="space-y-0.5">
                <label htmlFor="auth-name" className="block px-0.5 text-[10.5px] font-bold text-emerald-100/95">
                  পূর্ণ নাম
                </label>
                <div className="flex h-10 items-center gap-2 rounded-xl border border-emerald-300/25 bg-white px-2.5 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-[#0B663A]">
                    <User className="h-3.5 w-3.5" />
                  </span>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="আপনার নাম লিখুন"
                    className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div className="space-y-0.5">
              <label htmlFor="auth-phone" className="block px-0.5 text-[10.5px] font-bold text-emerald-100/95">
                মোবাইল নম্বর
              </label>
              <div className="flex h-10 items-center gap-2 rounded-xl border border-emerald-300/25 bg-white px-2.5 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-[#DC2626]">
                  <Phone className="h-3.5 w-3.5" />
                </span>
                <span className="shrink-0 border-r border-slate-200 pr-2 font-mono-num text-[11px] font-extrabold text-slate-700">
                  +880
                </span>
                <input
                  id="auth-phone"
                  type="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="17XXXXXXXX"
                  className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                />
              </div>
            </div>

            {mode === 'register' ? (
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <label htmlFor="auth-pass" className="block px-0.5 text-[10.5px] font-bold text-emerald-100/95">
                    পাসওয়ার্ড
                  </label>
                  <div className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300/25 bg-white pl-2 pr-1 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <input
                      id="auth-pass"
                      type={showPass ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="৪+ অক্ষর"
                      className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((p) => !p)}
                      aria-label="পাসওয়ার্ড দেখুন"
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:text-slate-800"
                    >
                      {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-0.5">
                  <label htmlFor="auth-pass-confirm" className="block px-0.5 text-[10.5px] font-bold text-emerald-100/95">
                    নিশ্চিত করুন
                  </label>
                  <div className="flex h-10 items-center gap-1.5 rounded-xl border border-emerald-300/25 bg-white px-2 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                    <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" />
                    <input
                      id="auth-pass-confirm"
                      type={showPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="আবার দিন"
                      className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-0.5">
                <label htmlFor="auth-pass" className="block px-0.5 text-[10.5px] font-bold text-emerald-100/95">
                  পাসওয়ার্ড
                </label>
                <div className="flex h-10 items-center gap-2 rounded-xl border border-emerald-300/25 bg-white px-2.5 shadow-inner focus-within:border-[#F59E0B] focus-within:ring-2 focus-within:ring-[#F59E0B]/30">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Lock className="h-3.5 w-3.5" />
                  </span>
                  <input
                    id="auth-pass"
                    type={showPass ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="কমপক্ষে ৪ অক্ষর দিন"
                    className="w-full min-w-0 bg-transparent text-[13px] font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((p) => !p)}
                    aria-label="পাসওয়ার্ড দেখুন"
                    className="flex h-7 w-7 shrink-0 items-center justify-center text-slate-500 hover:text-slate-800"
                  >
                    {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div className="flex h-9 items-center gap-2 rounded-xl border border-[#FDE68A]/45 bg-[#FFFBEB] px-2.5 focus-within:border-[#F59E0B]">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-200 text-amber-900">
                    <Gift className="h-3 w-3" />
                  </span>
                  <input
                    id="auth-referral"
                    type="text"
                    aria-label="রেফারেল কোড (ঐচ্ছিক)"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    placeholder="রেফারেল কোড (ঐচ্ছিক)"
                    className="w-full min-w-0 bg-transparent text-xs font-semibold text-slate-900 placeholder:text-amber-800/65 focus:outline-none"
                  />
                </div>

                <label className="flex items-center gap-2 px-0.5 text-[10.5px] text-emerald-100/90">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                    className="h-3.5 w-3.5 shrink-0 rounded accent-[#F59E0B]"
                  />
                  <span className="leading-tight">আমি ১৮+ বছর এবং শর্তাবলী ও নীতিমালা মেনে নিচ্ছি।</span>
                </label>
              </>
            )}

            {error && (
              <p role="alert" className="rounded-xl border border-rose-400/50 bg-rose-500/20 px-3 py-1.5 text-[11px] font-bold text-rose-100">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting || googleLoading}
              className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#D97706] px-5 py-2.5 text-sm font-black text-[#1C1202] shadow-[0_6px_18px_rgba(245,158,11,0.4)] transition-transform active:scale-[0.98] disabled:opacity-60"
            >
              {submitting
                ? 'প্রসেস হচ্ছে...'
                : mode === 'register'
                  ? 'একাউন্ট তৈরি করুন'
                  : 'লগইন করুন'}
            </button>
          </form>

          <div className="flex items-center gap-2.5 text-[10.5px] text-emerald-200/70">
            <span className="h-px flex-1 bg-emerald-400/20" />
            <span>অথবা</span>
            <span className="h-px flex-1 bg-emerald-400/20" />
          </div>

          <button
            type="button"
            disabled={googleLoading || submitting}
            onClick={() => void handleGoogleLogin()}
            className="flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-300/35 bg-white/10 px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-white/15 disabled:opacity-60"
          >
            <ShieldCheck className="h-4 w-4 text-[#FDE68A]" />
            {googleLoading ? 'সংযোগ হচ্ছে...' : 'Google দিয়ে প্রবেশ করুন'}
          </button>
        </div>
      </div>
    </div>
  );
}
