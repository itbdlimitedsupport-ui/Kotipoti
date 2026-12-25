import { useEffect } from 'react';
import { KOTIPOTI_ASSETS } from '../../data/kotipotiData';

interface SplashScreenProps {
  onContinue: () => void;
}

export function SplashScreen({ onContinue }: SplashScreenProps) {
  useEffect(() => {
    const timer = window.setTimeout(() => {
      onContinue();
    }, 2400);
    return () => window.clearTimeout(timer);
  }, [onContinue]);

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#06080F]">
      {/* Blurred ambient backdrop for desktop viewports */}
      <img
        src={KOTIPOTI_ASSETS.splash}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full scale-110 object-cover opacity-25 blur-2xl"
      />

      {/* Focused mobile-first full-bleed splash poster — auto-enters with zero button */}
      <div className="relative flex h-screen max-h-[920px] w-full max-w-[440px] flex-col justify-end overflow-hidden bg-[#090B16] shadow-2xl sm:my-4 sm:h-[92vh] sm:rounded-[28px] sm:border sm:border-white/10">
        <img
          src={KOTIPOTI_ASSETS.splash}
          alt="কোটিপতি স্বাগতম"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-top"
        />
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[195px] bg-gradient-to-t from-[#060B10] from-[68%] via-[#060B10]/96 via-[84%] to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 space-y-3 px-6 pb-8">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-amber-200/90">
              <span>লোড হচ্ছে...</span>
              <span>কোটিপতি ক্লাউড</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div className="animate-splash-progress h-full w-full rounded-full bg-gradient-to-r from-[#FDE68A] via-[#F59E0B] to-[#22D3EE]" />
            </div>
          </div>

          <p className="text-center text-[11px] text-white/65">
            ফ্রি-টু-প্লে ভার্চুয়াল এন্টারটেইনমেন্ট ও লাইভ স্পোর্টস হাব · ১৮+
          </p>
        </div>
      </div>
    </div>
  );
}
