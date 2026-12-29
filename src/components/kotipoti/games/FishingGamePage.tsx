import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Crosshair, RefreshCw } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { resolveEffectiveWinRate, shouldPlayerWin } from '../../../utils/gameWinRate';
import { formatBdt } from '../../../utils/kotipotiFormat';

export type FishingVariant =
  | 'happy-fishing'
  | 'mega-fishing'
  | 'ocean-king'
  | 'bombing-fishing'
  | 'golden-mermaid'
  | 'dragon-reef'
  | 'royal-shark';

interface Fish {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  accent: string;
  label: string;
  mult: number;
  hp: number;
  maxHp: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  stake: number;
}

interface FloatingPop {
  x: number;
  y: number;
  text: string;
  alpha: number;
}

interface FishingTheme {
  title: string;
  subtitle: string;
  topBg: string;
  midBg: string;
  botBg: string;
  cannonColor: string;
  bulletColor: string;
  species: { label: string; color: string; accent: string; radius: number; mult: number; hp: number; speed: number }[];
}

const FISHING_THEMES: Record<FishingVariant, FishingTheme> = {
  'happy-fishing': {
    title: 'হ্যাপি ফিশিং',
    subtitle: 'মাছের গায়ে ট্যাপ করে কামান দাগুন',
    topBg: '#0284C7',
    midBg: '#07406B',
    botBg: '#041C32',
    cannonColor: '#F59E0B',
    bulletColor: '#FDE68A',
    species: [
      { label: 'কই', color: '#FB923C', accent: '#FEF08A', radius: 16, mult: 2, hp: 1, speed: 1.5 },
      { label: 'ক্লাউন', color: '#F43F5E', accent: '#FFFFFF', radius: 18, mult: 3, hp: 1, speed: 1.7 },
      { label: 'গোল্ডেন', color: '#FACC15', accent: '#B45309', radius: 22, mult: 5, hp: 2, speed: 1.2 },
      { label: 'শার্ক', color: '#38BDF8', accent: '#E0F2FE', radius: 28, mult: 10, hp: 3, speed: 1.0 },
      { label: 'অক্টোপাস', color: '#A855F7', accent: '#FDE68A', radius: 32, mult: 20, hp: 4, speed: 0.8 },
    ],
  },
  'mega-fishing': {
    title: 'মেগা ফিশিং',
    subtitle: 'বস অক্টোপাস ও ক্রাউন শার্ক শুটিং',
    topBg: '#0891B2',
    midBg: '#0E4F6E',
    botBg: '#061D30',
    cannonColor: '#22D3EE',
    bulletColor: '#67E8F9',
    species: [
      { label: 'ডলফিন', color: '#38BDF8', accent: '#E0F2FE', radius: 18, mult: 2, hp: 1, speed: 1.6 },
      { label: 'সোর্ডফিশ', color: '#6366F1', accent: '#C7D2FE', radius: 21, mult: 4, hp: 2, speed: 1.8 },
      { label: 'টার্টল', color: '#10B981', accent: '#A7F3D0', radius: 24, mult: 6, hp: 2, speed: 1.1 },
      { label: 'ক্রাউন শার্ক', color: '#FACC15', accent: '#78350F', radius: 29, mult: 15, hp: 3, speed: 0.95 },
      { label: 'মেগা অক্টোপাস', color: '#F97316', accent: '#FEF08A', radius: 34, mult: 25, hp: 4, speed: 0.75 },
    ],
  },
  'ocean-king': {
    title: 'ওশান কিং জ্যাকপট',
    subtitle: 'সমুদ্রের রাজা শিকার করে ৩০× জিতুন',
    topBg: '#0C2D6B',
    midBg: '#102A5C',
    botBg: '#04122B',
    cannonColor: '#EAB308',
    bulletColor: '#FEF08A',
    species: [
      { label: 'সিলভার ফিশ', color: '#CBD5E1', accent: '#F8FAFC', radius: 16, mult: 2, hp: 1, speed: 1.6 },
      { label: 'ব্লু রে', color: '#3B82F6', accent: '#93C5FD', radius: 22, mult: 5, hp: 2, speed: 1.3 },
      { label: 'পফার কিং', color: '#F59E0B', accent: '#FEF3C7', radius: 25, mult: 8, hp: 2, speed: 1.0 },
      { label: 'ওশান ক্র্যাব', color: '#EF4444', accent: '#FCA5A5', radius: 28, mult: 15, hp: 3, speed: 0.9 },
      { label: 'গোল্ডেন কিং', color: '#FACC15', accent: '#DC2626', radius: 34, mult: 30, hp: 4, speed: 0.75 },
    ],
  },
  'bombing-fishing': {
    title: 'বোম্বিং ফিশিং',
    subtitle: 'বম্ব ক্র্যাব ও টর্পেডো বিস্ফোরণ!',
    topBg: '#1E293B',
    midBg: '#0F4C5C',
    botBg: '#0B132B',
    cannonColor: '#EF4444',
    bulletColor: '#FCA5A5',
    species: [
      { label: 'মিনি বোম', color: '#F97316', accent: '#FEF08A', radius: 17, mult: 3, hp: 1, speed: 1.6 },
      { label: 'টর্পেডো', color: '#EF4444', accent: '#FEE2E2', radius: 20, mult: 5, hp: 2, speed: 1.9 },
      { label: 'গোল্ড স্কুইড', color: '#FACC15', accent: '#78350F', radius: 24, mult: 8, hp: 2, speed: 1.2 },
      { label: 'বম্ব ক্র্যাব', color: '#DC2626', accent: '#FDE047', radius: 30, mult: 18, hp: 3, speed: 0.95 },
      { label: 'মাইন বস', color: '#9333EA', accent: '#FDE047', radius: 35, mult: 35, hp: 4, speed: 0.7 },
    ],
  },
  'golden-mermaid': {
    title: 'গোল্ডেন মারমেইড',
    subtitle: 'মুক্তা ও সোনালি মৎস্যকন্যা শিকার',
    topBg: '#0D9488',
    midBg: '#115E59',
    botBg: '#042F2E',
    cannonColor: '#F472B6',
    bulletColor: '#FBCFE8',
    species: [
      { label: 'পার্ল শেল', color: '#FBCFE8', accent: '#FFFFFF', radius: 17, mult: 2, hp: 1, speed: 1.4 },
      { label: 'সিল্ক ফিশ', color: '#2DD4BF', accent: '#CCFBF1', radius: 19, mult: 4, hp: 1, speed: 1.6 },
      { label: 'জেলি কুইন', color: '#C084FC', accent: '#F3E8FF', radius: 24, mult: 7, hp: 2, speed: 1.1 },
      { label: 'লোটাস কই', color: '#FB7185', accent: '#FEF08A', radius: 27, mult: 12, hp: 3, speed: 1.0 },
      { label: 'গোল্ড মারমেইড', color: '#FDE047', accent: '#EC4899', radius: 34, mult: 40, hp: 4, speed: 0.72 },
    ],
  },
  'dragon-reef': {
    title: 'ড্রাগন রিফ শুটার',
    subtitle: 'কোরাল ড্রাগন বস — ৫০× পর্যন্ত জয়!',
    topBg: '#065F46',
    midBg: '#064E3B',
    botBg: '#022C22',
    cannonColor: '#10B981',
    bulletColor: '#6EE7B7',
    species: [
      { label: 'রিফ ফিশ', color: '#34D399', accent: '#D1FAE5', radius: 16, mult: 2, hp: 1, speed: 1.7 },
      { label: 'কোরাল ইল', color: '#F59E0B', accent: '#FEF08A', radius: 20, mult: 5, hp: 2, speed: 1.6 },
      { label: 'জেড টার্টল', color: '#059669', accent: '#FDE047', radius: 25, mult: 10, hp: 2, speed: 1.0 },
      { label: 'সি সার্পেন্ট', color: '#06B6D4', accent: '#CFFAFE', radius: 29, mult: 20, hp: 3, speed: 0.9 },
      { label: 'রিফ ড্রাগন', color: '#FACC15', accent: '#10B981', radius: 36, mult: 50, hp: 5, speed: 0.68 },
    ],
  },
  'royal-shark': {
    title: 'রয়্যাল শার্ক হান্ট',
    subtitle: 'হাই-স্পিড ক্রিমসন শার্ক অ্যারেনা',
    topBg: '#1E1B4B',
    midBg: '#31102F',
    botBg: '#090B16',
    cannonColor: '#F43F5E',
    bulletColor: '#FDA4AF',
    species: [
      { label: 'টুনা স্পিড', color: '#60A5FA', accent: '#DBEAFE', radius: 16, mult: 2, hp: 1, speed: 2.0 },
      { label: 'টাইগার শার্ক', color: '#FB923C', accent: '#1E293B', radius: 22, mult: 6, hp: 2, speed: 1.5 },
      { label: 'হ্যামারহেড', color: '#94A3B8', accent: '#F8FAFC', radius: 26, mult: 12, hp: 3, speed: 1.25 },
      { label: 'ক্রিমসন ফিন', color: '#E11D48', accent: '#FECDD3', radius: 30, mult: 22, hp: 3, speed: 1.05 },
      { label: 'রয়্যাল মেগালোডন', color: '#FDE047', accent: '#E11D48', radius: 36, mult: 45, hp: 5, speed: 0.75 },
    ],
  },
};

export function FishingGamePage({
  variant,
  onBackHome,
  onOpenWallet,
}: {
  variant: FishingVariant;
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, profile, placeVirtualPlay, refreshBalance, showToast } = useKotipoti();
  const balance = profile?.demoBalance ?? 0;
  const [bulletCost, setBulletCost] = useState(20);
  const [scoreWon, setScoreWon] = useState(0);
  const [shotsFired, setShotsFired] = useState(0);

  const theme = FISHING_THEMES[variant] ?? FISHING_THEMES['happy-fishing'];
  const title = theme.title;

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fishesRef = useRef<Fish[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const popsRef = useRef<FloatingPop[]>([]);
  const aimRef = useRef<{ x: number; y: number }>({ x: 200, y: 120 });
  const nextIdRef = useRef(1);
  const balanceRef = useRef(balance);
  balanceRef.current = balance;
  const costRef = useRef(bulletCost);
  costRef.current = bulletCost;
  const playRef = useRef(placeVirtualPlay);
  playRef.current = placeVirtualPlay;
  const appSettingsRef = useRef(appSettings);
  appSettingsRef.current = appSettings;

  function spawnFish(w: number, h: number): Fish {
    const sp = theme.species[Math.floor(Math.random() * theme.species.length)];
    const fromLeft = Math.random() > 0.5;
    return {
      id: nextIdRef.current++,
      x: fromLeft ? -40 : w + 40,
      y: 50 + Math.random() * (h - 140),
      vx: (fromLeft ? 1 : -1) * (sp.speed + Math.random() * 0.8),
      vy: (Math.random() - 0.5) * 0.4,
      radius: sp.radius,
      color: sp.color,
      accent: sp.accent,
      label: sp.label,
      mult: sp.mult,
      hp: sp.hp,
      maxHp: sp.hp,
    };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = 440;
    const h = 420;
    canvas.width = w;
    canvas.height = h;
    fishesRef.current = Array.from({ length: 10 }, () => {
      const f = spawnFish(w, h);
      f.x = 40 + Math.random() * (w - 80);
      return f;
    });

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      tick += 1;
      // Distinct deep ocean gradient per fishing game
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, theme.topBg);
      bg.addColorStop(0.55, theme.midBg);
      bg.addColorStop(1, theme.botBg);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Subtle rising ocean bubbles
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      for (let i = 0; i < 14; i++) {
        const bx = (i * 47 + Math.sin(tick * 0.02 + i) * 14) % w;
        const by = (h - ((tick * 0.7 + i * 38) % h));
        ctx.beginPath();
        ctx.arc(bx, by, 2 + (i % 3), 0, Math.PI * 2);
        ctx.fill();
      }

      // Update & draw fish
      for (let i = fishesRef.current.length - 1; i >= 0; i--) {
        const f = fishesRef.current[i];
        f.x += f.vx;
        f.y += f.vy + Math.sin(tick * 0.05 + f.id) * 0.35;
        if (f.x < -70 || f.x > w + 70) {
          fishesRef.current.splice(i, 1, spawnFish(w, h));
          continue;
        }

        ctx.save();
        ctx.translate(f.x, f.y);
        if (f.vx < 0) ctx.scale(-1, 1);

        // Tail
        ctx.fillStyle = f.accent;
        ctx.beginPath();
        ctx.moveTo(-f.radius + 2, 0);
        ctx.lineTo(-f.radius - 11, -f.radius * 0.55 + Math.sin(tick * 0.2 + f.id) * 3);
        ctx.lineTo(-f.radius - 11, f.radius * 0.55 + Math.sin(tick * 0.2 + f.id) * 3);
        ctx.closePath();
        ctx.fill();

        // Body
        ctx.fillStyle = f.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, f.radius, f.radius * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.stroke();

        // Eye
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(f.radius * 0.45, -f.radius * 0.16, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#090B16';
        ctx.beginPath();
        ctx.arc(f.radius * 0.5, -f.radius * 0.16, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Multiplier badge
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${f.mult}×`, f.x, f.y - f.radius - 4);
      }

      // Update & draw bullets
      for (let i = bulletsRef.current.length - 1; i >= 0; i--) {
        const b = bulletsRef.current[i];
        b.x += b.vx;
        b.y += b.vy;

        if (b.x < -10 || b.x > w + 10 || b.y < -10 || b.y > h + 10) {
          bulletsRef.current.splice(i, 1);
          continue;
        }

        // Collision check
        let hit = false;
        for (let j = fishesRef.current.length - 1; j >= 0; j--) {
          const f = fishesRef.current[j];
          const dx = b.x - f.x;
          const dy = b.y - f.y;
          if (dx * dx + dy * dy <= (f.radius + 7) * (f.radius + 7)) {
            hit = true;
            const winRate = resolveEffectiveWinRate(appSettingsRef.current, variant);
            const forceCatch = shouldPlayerWin(winRate);
            if (forceCatch) {
              f.hp = 0;
            } else {
              // At low win rates fish resist bullets much more strongly
              f.hp = winRate <= 0 ? Math.max(1, f.hp) : f.hp - (Math.random() < 0.35 ? 1 : 0);
            }
            if (f.hp <= 0) {
              const payout = Math.round(b.stake * f.mult);
              popsRef.current.push({ x: f.x, y: f.y, text: `+৳${payout}`, alpha: 1 });
              setScoreWon((s) => s + payout);
              void playRef.current({
                gameId: variant,
                gameTitle: title,
                selection: `${f.label} (${f.mult}×)`,
                outcome: `শিকার সফল! +৳${payout}`,
                stake: b.stake,
                payout,
                status: 'won',
              });
              fishesRef.current.splice(j, 1, spawnFish(w, h));
            } else {
              popsRef.current.push({ x: f.x, y: f.y, text: 'হিট!', alpha: 1 });
            }
            break;
          }
        }
        if (hit) {
          bulletsRef.current.splice(i, 1);
          continue;
        }

        ctx.fillStyle = theme.bulletColor;
        ctx.beginPath();
        ctx.arc(b.x, b.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.cannonColor;
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Draw cannon turret at bottom center
      const cx = w / 2;
      const cy = h - 18;
      const angle = Math.atan2(aimRef.current.y - cy, aimRef.current.x - cx);
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angle + Math.PI / 2);
      ctx.fillStyle = theme.cannonColor;
      ctx.fillRect(-7, -34, 14, 34);
      ctx.fillStyle = theme.bulletColor;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Floating coin pops
      for (let i = popsRef.current.length - 1; i >= 0; i--) {
        const p = popsRef.current[i];
        p.y -= 1.1;
        p.alpha -= 0.025;
        if (p.alpha <= 0) {
          popsRef.current.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = '#FDE68A';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(p.text, p.x, p.y);
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [variant, title, theme]);

  function handleCanvasShoot(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (balanceRef.current < costRef.current) {
      showToast('পর্যাপ্ত ব্যালেন্স নেই! ডিপোজিট করুন।');
      return;
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const tx = (e.clientX - rect.left) * scaleX;
    const ty = (e.clientY - rect.top) * scaleY;
    aimRef.current = { x: tx, y: ty };

    const sx = canvas.width / 2;
    const sy = canvas.height - 18;
    const angle = Math.atan2(ty - sy, tx - sx);
    bulletsRef.current.push({
      x: sx,
      y: sy,
      vx: Math.cos(angle) * 9,
      vy: Math.sin(angle) * 9,
      stake: costRef.current,
    });
    setShotsFired((n) => n + 1);
  }

  return (
    <div className="min-h-screen pb-8 text-white" style={{ backgroundColor: theme.botBg }}>
      <header
        className="sticky top-0 z-20 flex h-12 items-center justify-between border-b border-white/15 px-3"
        style={{ backgroundColor: theme.midBg }}
      >
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="হোমে ফিরুন"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div>
            <h1 className="text-sm font-black text-[#FDE68A]">{title}</h1>
            <p className="text-[9px] text-sky-100/85">{theme.subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshBalance()}
          className="inline-flex items-center gap-1 rounded-full bg-black/35 px-3 py-1 text-xs font-extrabold"
        >
          <span className="font-mono-num text-[#FDE68A]">{formatBdt(balance)}</span>
          <RefreshCw className="h-3 w-3 text-sky-300" />
        </button>
      </header>

      <div className="mx-auto max-w-[460px] space-y-3 p-3">
        {balance <= 0 && (
          <div className="flex items-center justify-between rounded-xl border border-amber-400/40 bg-amber-500/15 px-3 py-2 text-[11px]">
            <span>ফিশিং খেলতে ব্যালেন্স প্রয়োজন।</span>
            <button
              type="button"
              onClick={onOpenWallet}
              className="rounded-full bg-[#22C55E] px-3 py-1 font-bold text-white"
            >
              জমা দিন
            </button>
          </div>
        )}

        <div className="overflow-hidden rounded-3xl border-2 border-white/25 shadow-2xl">
          <canvas
            ref={canvasRef}
            onClick={handleCanvasShoot}
            className="block w-full cursor-crosshair touch-none"
          />
        </div>

        <section className="flex items-center justify-between gap-2 rounded-2xl border border-sky-400/25 bg-[#062848] p-3">
          <div className="flex items-center gap-1.5">
            <Crosshair className="h-4 w-4 text-[#FDE68A]" />
            {[10, 20, 50, 100].map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setBulletCost(c)}
                className={`font-mono-num rounded-xl px-2.5 py-1.5 text-xs font-extrabold ${
                  bulletCost === c
                    ? 'bg-[#F59E0B] text-[#090B16]'
                    : 'bg-white/10 text-sky-100'
                }`}
              >
                ৳{c}
              </button>
            ))}
          </div>
          <div className="text-right text-[10px]">
            <p className="text-sky-200">শট: {shotsFired}</p>
            <p className="font-mono-num font-black text-[#FDE68A]">জয়: ৳{scoreWon}</p>
          </div>
        </section>
      </div>
    </div>
  );
}
