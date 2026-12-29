import { useState } from 'react';
import { Flame } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { spinSlot3x3, type SlotResult } from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

export type SlotVariant =
  | 'super-elements'
  | 'queen-inca'
  | 'caishen-fortune'
  | 'fortune-garuda'
  | 'money-coming'
  | 'golden-dragon'
  | 'mahjong-ways'
  | 'olympus-thunder'
  | 'bng-sun-egypt';

interface SlotThemeConfig {
  title: string;
  shortTitle: string;
  subtitle: string;
  artwork: string;
  gradient: string;
  symbols: [string, string, string, string, string, string];
  borderClass: string;
}

const SLOT_THEMES: Record<SlotVariant, SlotThemeConfig> = {
  'caishen-fortune': {
    title: 'কাইশেন ফরচুন (JILI Style)',
    shortTitle: 'Caishen Fortune',
    subtitle: 'গোল্ডেন কাইশেন ৩×৩ রিল স্লট — লাল লণ্ঠন ও কয়েন মিলিয়ে সর্বোচ্চ 12x পর্যন্ত জয়!',
    artwork: KOTIPOTI_ASSETS.jiliCaishen,
    gradient: 'from-[#7C2D12] via-[#3A160D] to-[#121026]',
    symbols: ['🏮', '🪙', '🧧', '👑', '💎', '7️⃣'],
    borderClass: 'border-amber-400/60',
  },
  'fortune-garuda': {
    title: 'ফরচুন গরুড় ৫০০ (JILI Style)',
    shortTitle: 'Fortune Garuda 500',
    subtitle: 'রয়্যাল গরুড় ৩×৩ স্লট সিমুলেটর — প্রতিটি স্পিন CSPRNG দ্বারা নির্ধারিত।',
    artwork: KOTIPOTI_ASSETS.fortuneGaruda,
    gradient: 'from-[#78350F] via-[#321B0F] to-[#121026]',
    symbols: ['🦅', '🔥', '🪙', '👑', '💎', '7️⃣'],
    borderClass: 'border-yellow-400/60',
  },
  'money-coming': {
    title: 'মানি কামিং ৩০কে (Money Coming)',
    shortTitle: 'Money Coming 30K',
    subtitle: 'হাই-এনার্জি মানি কামিং ৩×৩ রিল — দ্রুত স্ট্যাগার্ড স্পিন ও জ্যাকপট সারি!',
    artwork: KOTIPOTI_ASSETS.moneyComing,
    gradient: 'from-[#7F1D1D] via-[#2F1020] to-[#121026]',
    symbols: ['💵', '💰', '⭐', '👑', '💎', '7️⃣'],
    borderClass: 'border-rose-400/60',
  },
  'super-elements': {
    title: 'সুপার এলিমেন্টস (Super Elements)',
    shortTitle: 'Super Elements',
    subtitle: '৩×৩ রিল স্লট সিমুলেটর। একই সারিতে ৩টি প্রতীক মিললে সর্বোচ্চ 12x পর্যন্ত ভার্চুয়াল পয়েন্ট!',
    artwork: KOTIPOTI_ASSETS.superElements,
    gradient: 'from-[#5A3908] via-[#2F1D0A] to-[#121026]',
    symbols: ['🔥', '💧', '⚡', '👑', '💎', '7️⃣'],
    borderClass: 'border-[#F59E0B]/50',
  },
  'queen-inca': {
    title: 'কুইন অফ ইনকা ২ (Queen of Inca 2)',
    shortTitle: 'Queen of Inca 2',
    subtitle: 'রয়্যাল ইনকা টেম্পল স্লট — একই সারিতে ৩টি প্রতীক মিলিয়ে জিতে নিন ভার্চুয়াল পয়েন্টস।',
    artwork: KOTIPOTI_ASSETS.queenInca,
    gradient: 'from-[#4A1C6B] via-[#26123B] to-[#121026]',
    symbols: ['🗿', '🏺', '🌞', '👑', '💎', '7️⃣'],
    borderClass: 'border-purple-400/60',
  },
  'golden-dragon': {
    title: 'গোল্ডেন ড্রাগন স্লট',
    shortTitle: 'Golden Dragon',
    subtitle: 'অগ্নি-ড্রাগন থিমের ৩×৩ রিল — একই সারিতে ৩টি ড্রাগন বা ৭ মিলিয়ে জ্যাকপট!',
    artwork: KOTIPOTI_ASSETS.jiliCaishen,
    gradient: 'from-[#991B1B] via-[#3F1219] to-[#121026]',
    symbols: ['🐉', '🔥', '🏮', '👑', '💎', '7️⃣'],
    borderClass: 'border-red-400/60',
  },
  'mahjong-ways': {
    title: 'মাহজং ওয়েজ PG (PG Style)',
    shortTitle: 'Mahjong Ways',
    subtitle: 'PG স্টাইল ক্লাসিক মাহজং ৩×৩ স্লট সিমুলেটর — ঝকঝকে অ্যানিমেশন ও CSPRNG ফলাফল।',
    artwork: KOTIPOTI_ASSETS.pgSoft,
    gradient: 'from-[#065F46] via-[#0F2A26] to-[#121026]',
    symbols: ['🀄', '🎋', '🪙', '👑', '💎', '7️⃣'],
    borderClass: 'border-emerald-400/60',
  },
  'olympus-thunder': {
    title: 'অলিম্পাস থান্ডার (Olympus)',
    shortTitle: 'Olympus Thunder',
    subtitle: 'বজ্র ও মুকুটের ৩×৩ স্লট — প্রতি স্পিনে CSPRNG মাল্টিপ্লায়ার সারি।',
    artwork: KOTIPOTI_ASSETS.pgSoft,
    gradient: 'from-[#1D4ED8] via-[#1B1D4A] to-[#121026]',
    symbols: ['⚡', '🏛️', '🏆', '👑', '💎', '7️⃣'],
    borderClass: 'border-sky-400/60',
  },
  'bng-sun-egypt': {
    title: 'সান অফ ইজিপ্ট BNG (BNG Style)',
    shortTitle: 'Sun of Egypt BNG',
    subtitle: 'মিশরীয় স্বর্ণ ও স্কারাব থিমের ৩×৩ স্লট সিমুলেটর — ভার্চুয়াল পয়েন্টস! ',
    artwork: KOTIPOTI_ASSETS.bngLogo,
    gradient: 'from-[#15803D] via-[#162922] to-[#121026]',
    symbols: ['🪲', '🏺', '☀️', '👑', '💎', '7️⃣'],
    borderClass: 'border-emerald-300/60',
  },
};

export function SlotGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: SlotVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [stake, setStake] = useState(50);
  const [spinning, setSpinning] = useState(false);
  const [result, setResult] = useState<SlotResult | null>(null);
  const [spinColTick, setSpinColTick] = useState([0, 0, 0]);

  const theme = SLOT_THEMES[variant] ?? SLOT_THEMES['super-elements'];

  // Map canonical engine symbols to this slot's custom themed symbols
  const canonicalSymbols = ['🍒', '🍋', '🔔', '👑', '💎', '7️⃣'];
  const mapSymbol = (sym: string): string => {
    const idx = canonicalSymbols.indexOf(sym);
    return idx >= 0 ? theme.symbols[idx] : sym;
  };

  async function handleSpin() {
    if (spinning) return;
    setSpinning(true);
    const res = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, variant),
      draw: () => spinSlot3x3(stake),
      isWin: (r) => r.payout > 0,
      maxAttempts: 60,
    });

    const check = await placeVirtualPlay({
      gameId: variant,
      gameTitle: theme.shortTitle,
      selection: `স্পিন (${formatBdt(stake, false)})`,
      outcome: res.multiplier > 0 ? `${res.multiplier}x জয়` : 'ম্যাচ হয়নি',
      stake,
      payout: res.payout,
      status: res.payout > 0 ? 'won' : 'lost',
    });

    if (!check.ok) {
      setSpinning(false);
      return;
    }

    // Staggered column animation before locking on CSPRNG result
    for (let step = 1; step <= 4; step++) {
      await new Promise((r) => window.setTimeout(r, 95));
      setSpinColTick([step, step + 2, step + 4]);
    }

    setResult(res);
    setSpinning(false);
    showToast(res.payout > 0 ? `${res.multiplier}x জয়! +${formatBdt(res.payout, false)}` : 'আবার স্পিন করুন!');
  }

  const baseGrid = result
    ? result.grid.map((row) => row.map(mapSymbol))
    : [
        [theme.symbols[0], theme.symbols[1], theme.symbols[2]],
        [theme.symbols[3], theme.symbols[4], theme.symbols[5]],
        [theme.symbols[2], theme.symbols[0], theme.symbols[4]],
      ];

  const grid = spinning
    ? baseGrid.map((row, rIdx) =>
        row.map((_, cIdx) => theme.symbols[(spinColTick[cIdx] + rIdx + cIdx) % theme.symbols.length]),
      )
    : baseGrid;

  return (
    <GamePageShell
      title={theme.title}
      subtitle={theme.subtitle}
      engineBadge="CSPRNG ৩×৩ রিল"
      accentGradient={theme.gradient}
      artwork={theme.artwork}
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Reel Frame */}
      <section className={`relative overflow-hidden rounded-3xl border-2 ${theme.borderClass} bg-[#0D0A1E] p-4 shadow-[0_0_40px_rgba(245,158,11,0.18)]`}>
        <div className="mb-3 flex items-center justify-between text-[11px]">
          <span className="font-bold text-[#FDE68A]">PAYLINES: 3 HORIZONTAL</span>
          <span className="font-mono-num text-[#22D3EE]">
            {spinning ? 'স্পিন হচ্ছে...' : result ? `মাল্টিপ্লায়ার: ${result.multiplier}x` : 'প্রস্তুত'}
          </span>
        </div>

        <div className="grid grid-rows-3 gap-2">
          {grid.map((row, rIdx) => {
            const isWin = !spinning && result?.winningLines.includes(rIdx);
            return (
              <div
                key={rIdx}
                className={`grid grid-cols-3 gap-2 rounded-2xl p-1.5 transition-all ${
                  isWin ? 'bg-[#F59E0B]/25 ring-2 ring-[#FDE68A]' : 'bg-black/45'
                }`}
              >
                {row.map((sym, cIdx) => (
                  <div
                    key={cIdx}
                    className={`flex h-16 items-center justify-center rounded-xl border border-white/10 bg-gradient-to-b from-white/10 to-black/30 text-3xl transition-transform ${
                      spinning ? 'scale-95 blur-[0.5px]' : 'scale-100'
                    }`}
                  >
                    {sym}
                  </div>
                ))}
              </div>
            );
          })}
        </div>

        {result && (
          <p
            className={`mt-3 text-center text-xs font-extrabold ${
              result.payout > 0 ? 'text-emerald-300' : 'text-slate-300'
            }`}
          >
            {result.payout > 0
              ? `অভিনন্দন! ${result.multiplier}x জয় — +${formatBdt(result.payout, false)}`
              : 'কোনো সারি মেলেনি — আবার চেষ্টা করুন'}
          </p>
        )}
      </section>

      {/* Controls */}
      <section className="kotipoti-glass space-y-4 rounded-3xl p-4">
        <ChipSelector stake={stake} onChange={setStake} />

        <button
          type="button"
          disabled={spinning}
          onClick={() => void handleSpin()}
          className="kotipoti-gold-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold disabled:opacity-60"
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          স্পিন করুন ({formatBdt(stake, false)})
        </button>
      </section>

      {/* Paytable */}
      <section className="kotipoti-glass space-y-2 rounded-2xl p-4">
        <h2 className="text-xs font-bold text-[#FDE68A]">পে-টেবিল (৩টি প্রতীক মিললে)</h2>
        <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
          <div className="rounded-xl bg-black/35 p-2">
            <p className="text-lg">
              {theme.symbols[5]} {theme.symbols[5]} {theme.symbols[5]}
            </p>
            <p className="font-mono-num font-bold text-[#FDE68A]">12x</p>
          </div>
          <div className="rounded-xl bg-black/35 p-2">
            <p className="text-lg">
              {theme.symbols[3]} {theme.symbols[3]} {theme.symbols[3]}
            </p>
            <p className="font-mono-num font-bold text-[#FDE68A]">8x</p>
          </div>
          <div className="rounded-xl bg-black/35 p-2">
            <p className="text-lg">
              {theme.symbols[4]} {theme.symbols[4]} {theme.symbols[4]}
            </p>
            <p className="font-mono-num font-bold text-[#22D3EE]">5x</p>
          </div>
        </div>
        <p className="text-[10px] text-slate-400">
          অন্যান্য ৩টি মিললে 3x এবং মাঝের সারিতে ২টি মিললে 1.5x ভার্চুয়াল পয়েন্ট।
        </p>
      </section>

      <GameHistoryList gameId={variant} />
    </GamePageShell>
  );
}
