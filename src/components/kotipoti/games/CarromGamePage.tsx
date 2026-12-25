import { useEffect, useRef, useState } from 'react';
import { RotateCcw, Target } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import { KOTIPOTI_ASSETS } from '../../../data/kotipotiData';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';

interface Disc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  kind: 'striker' | 'white' | 'black' | 'queen';
  pocketed: boolean;
}

const SIZE = 320;
const POCKET_R = 18;
const POCKETS = [
  { x: 16, y: 16 },
  { x: SIZE - 16, y: 16 },
  { x: 16, y: SIZE - 16 },
  { x: SIZE - 16, y: SIZE - 16 },
];

function createInitialDiscs(): Disc[] {
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const list: Disc[] = [
    { x: cx, y: cy, vx: 0, vy: 0, r: 9, kind: 'queen', pocketed: false },
  ];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    list.push({
      x: cx + Math.cos(a) * 24,
      y: cy + Math.sin(a) * 24,
      vx: 0,
      vy: 0,
      r: 9,
      kind: i % 2 === 0 ? 'white' : 'black',
      pocketed: false,
    });
  }
  list.push({ x: cx, y: SIZE - 62, vx: 0, vy: 0, r: 12, kind: 'striker', pocketed: false });
  return list;
}

export function CarromGamePage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { placeVirtualPlay, showToast } = useKotipoti();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const discsRef = useRef<Disc[]>(createInitialDiscs());
  const movingRef = useRef(false);

  const [stake, setStake] = useState(50);
  const [strikerX, setStrikerX] = useState(SIZE / 2);
  const [aimAngle, setAimAngle] = useState(-90); // -155 to -25 degrees (upwards)
  const [power, setPower] = useState(75);
  const [shotsLeft, setShotsLeft] = useState(5);
  const [score, setScore] = useState(0);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const s = discsRef.current.find((d) => d.kind === 'striker');
    if (s && !movingRef.current) {
      s.x = strikerX;
      s.y = SIZE - 62;
    }
  }, [strikerX]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;

    function stepPhysics() {
      const discs = discsRef.current;
      let anyMoving = false;
      const friction = 0.975;

      for (const d of discs) {
        if (d.pocketed) continue;
        d.x += d.vx;
        d.y += d.vy;
        d.vx *= friction;
        d.vy *= friction;
        if (Math.hypot(d.vx, d.vy) < 0.08) {
          d.vx = 0;
          d.vy = 0;
        } else {
          anyMoving = true;
        }

        // Wall bounce
        if (d.x - d.r < 12) {
          d.x = 12 + d.r;
          d.vx = Math.abs(d.vx) * 0.85;
        } else if (d.x + d.r > SIZE - 12) {
          d.x = SIZE - 12 - d.r;
          d.vx = -Math.abs(d.vx) * 0.85;
        }
        if (d.y - d.r < 12) {
          d.y = 12 + d.r;
          d.vy = Math.abs(d.vy) * 0.85;
        } else if (d.y + d.r > SIZE - 12) {
          d.y = SIZE - 12 - d.r;
          d.vy = -Math.abs(d.vy) * 0.85;
        }

        // Pocket check
        for (const p of POCKETS) {
          if (Math.hypot(d.x - p.x, d.y - p.y) < POCKET_R) {
            if (d.kind === 'striker') {
              d.vx = 0;
              d.vy = 0;
              d.x = strikerX;
              d.y = SIZE - 62;
            } else {
              d.pocketed = true;
              const pts = d.kind === 'queen' ? 50 : d.kind === 'white' ? 20 : 10;
              setScore((prev) => prev + pts);
              showToast(d.kind === 'queen' ? 'লাল কুইন পকেট! +50 পয়েন্ট!' : `গুটি পকেট! +${pts}`);
            }
          }
        }
      }

      // Disc-disc elastic collisions
      for (let i = 0; i < discs.length; i++) {
        for (let j = i + 1; j < discs.length; j++) {
          const a = discs[i];
          const b = discs[j];
          if (a.pocketed || b.pocketed) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const dist = Math.hypot(dx, dy);
          const minDist = a.r + b.r;
          if (dist > 0 && dist < minDist) {
            const nx = dx / dist;
            const ny = dy / dist;
            const overlap = (minDist - dist) / 2;
            a.x -= nx * overlap;
            a.y -= ny * overlap;
            b.x += nx * overlap;
            b.y += ny * overlap;

            const dvx = a.vx - b.vx;
            const dvy = a.vy - b.vy;
            const dot = dvx * nx + dvy * ny;
            if (dot > 0) {
              const impulse = dot * 0.92;
              a.vx -= impulse * nx;
              a.vy -= impulse * ny;
              b.vx += impulse * nx;
              b.vy += impulse * ny;
            }
          }
        }
      }

      if (movingRef.current && !anyMoving) {
        movingRef.current = false;
        const striker = discs.find((d) => d.kind === 'striker');
        if (striker) {
          striker.x = strikerX;
          striker.y = SIZE - 62;
        }
      }
    }

    function draw() {
      if (!ctx) return;
      // Wood frame & board
      ctx.fillStyle = '#4A2511';
      ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.fillStyle = '#F5DEB3';
      ctx.fillRect(10, 10, SIZE - 20, SIZE - 20);

      // Inner border & center rose
      ctx.strokeStyle = '#7C2D12';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, 22, SIZE - 44, SIZE - 44);

      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, 42, 0, Math.PI * 2);
      ctx.strokeStyle = '#B91C1C';
      ctx.stroke();

      // Baseline
      ctx.strokeStyle = '#1E293B';
      ctx.beginPath();
      ctx.moveTo(46, SIZE - 62);
      ctx.lineTo(SIZE - 46, SIZE - 62);
      ctx.stroke();

      // Pockets
      for (const p of POCKETS) {
        ctx.beginPath();
        ctx.arc(p.x, p.y, POCKET_R - 2, 0, Math.PI * 2);
        ctx.fillStyle = '#111827';
        ctx.fill();
      }

      // Aim line
      if (active && !movingRef.current) {
        const s = discsRef.current.find((d) => d.kind === 'striker');
        if (s) {
          const rad = (aimAngle * Math.PI) / 180;
          ctx.setLineDash([5, 4]);
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y);
          ctx.lineTo(s.x + Math.cos(rad) * (40 + power * 0.7), s.y + Math.sin(rad) * (40 + power * 0.7));
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }

      // Discs
      for (const d of discsRef.current) {
        if (d.pocketed) continue;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle =
          d.kind === 'queen'
            ? '#DC2626'
            : d.kind === 'white'
              ? '#FFFBEB'
              : d.kind === 'black'
                ? '#1F2937'
                : '#0EA5E9';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = d.kind === 'striker' ? '#FDE047' : '#78350F';
        ctx.stroke();
      }

      stepPhysics();
      rafId = window.requestAnimationFrame(draw);
    }

    rafId = window.requestAnimationFrame(draw);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, aimAngle, power, strikerX, showToast]);

  async function startGame() {
    const res = await placeVirtualPlay({
      gameId: 'carrom-challenge',
      gameTitle: 'ক্যারম চ্যালেঞ্জ (এন্ট্রি)',
      selection: '৫ শট চ্যালেঞ্জ',
      outcome: 'গেম শুরু',
      stake,
      payout: 0,
      status: 'pending',
    });
    if (!res.ok) return;
    discsRef.current = createInitialDiscs();
    setScore(0);
    setShotsLeft(5);
    setActive(true);
    showToast('স্ট্রাইকার অ্যাঙ্গেল সেট করে শট করুন!');
  }

  function shoot() {
    if (!active || movingRef.current || shotsLeft <= 0) return;
    const striker = discsRef.current.find((d) => d.kind === 'striker');
    if (!striker) return;
    const rad = (aimAngle * Math.PI) / 180;
    const speed = 6 + (power / 100) * 11;
    striker.vx = Math.cos(rad) * speed;
    striker.vy = Math.sin(rad) * speed;
    movingRef.current = true;
    const nextShots = shotsLeft - 1;
    setShotsLeft(nextShots);

    if (nextShots === 0) {
      window.setTimeout(async () => {
        setActive(false);
        const remainingScore = discsRef.current
          .filter((d) => d.pocketed && d.kind !== 'striker')
          .reduce((acc, d) => acc + (d.kind === 'queen' ? 50 : d.kind === 'white' ? 20 : 10), 0);
        const mult = remainingScore >= 90 ? 3 : remainingScore >= 50 ? 2 : remainingScore >= 20 ? 1.2 : 0;
        const payout = Math.round(stake * mult);
        if (payout > 0) {
          await placeVirtualPlay({
            gameId: 'carrom-challenge',
            gameTitle: 'ক্যারম চ্যালেঞ্জ (জয়)',
            selection: `স্কোর ${remainingScore}`,
            outcome: `${mult}× পুরস্কার`,
            stake: 0,
            payout,
            status: 'won',
          }).catch(() => {});
          showToast(`ক্যারম বিজয়! স্কোর ${remainingScore} · +${formatBdt(payout, false)}`);
        } else {
          showToast(`স্কোর ${remainingScore} — কমপক্ষে ২০ পয়েন্টে পুরস্কার!`);
        }
      }, 2800);
    }
  }

  return (
    <GamePageShell
      title="ক্যারম চ্যালেঞ্জ"
      subtitle="৫ শটে লাল কুইন (50) ও গুটি পকেটে ফেলুন — ২০+ স্কোরে পুরস্কার, ৯০+ এ ৩×!"
      engineBadge="HTML5 ক্যানভাস ফিজিক্স ক্যারম"
      accentGradient="from-[#991B1B] via-[#78350F] to-[#1C1917]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Stats Strip */}
      <div className="flex items-center gap-3 rounded-2xl border border-[#F59E0B]/30 bg-black/45 p-3">
        <img
          src={KOTIPOTI_ASSETS.carromArt}
          alt="Carrom"
          className="h-14 w-14 rounded-xl border border-white/20 object-cover"
        />
        <div className="grid flex-1 grid-cols-2 gap-2 text-center">
          <div className="rounded-xl bg-white/10 py-1.5">
            <p className="text-[10px] text-slate-300">স্কোর</p>
            <p className="font-mono-num text-lg font-black text-[#FDE047]">{score}</p>
          </div>
          <div className="rounded-xl bg-white/10 py-1.5">
            <p className="text-[10px] text-slate-300">বাকি শট</p>
            <p className="font-mono-num text-lg font-black text-[#22D3EE]">{shotsLeft}</p>
          </div>
        </div>
      </div>

      {/* Canvas Board */}
      <section className="flex flex-col items-center rounded-3xl border border-[#F59E0B]/40 bg-[#1B120C] p-3 shadow-2xl">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="h-auto w-full max-w-[320px] rounded-2xl shadow-inner"
        />

        {active && (
          <div className="mt-3 w-full space-y-2.5 px-1 text-xs">
            <label className="block">
              <span className="flex justify-between text-slate-300">
                <span>স্ট্রাইকার পজিশন</span>
                <span className="font-mono-num text-[#FDE68A]">{Math.round(strikerX)}</span>
              </span>
              <input
                type="range"
                min={54}
                max={SIZE - 54}
                value={strikerX}
                onChange={(e) => setStrikerX(Number(e.target.value))}
                className="w-full accent-[#F59E0B]"
              />
            </label>
            <label className="block">
              <span className="flex justify-between text-slate-300">
                <span>অ্যাঙ্গেল</span>
                <span className="font-mono-num text-[#FDE68A]">{aimAngle}°</span>
              </span>
              <input
                type="range"
                min={-155}
                max={-25}
                value={aimAngle}
                onChange={(e) => setAimAngle(Number(e.target.value))}
                className="w-full accent-[#EF4444]"
              />
            </label>
            <label className="block">
              <span className="flex justify-between text-slate-300">
                <span>শট পাওয়ার</span>
                <span className="font-mono-num text-[#22D3EE]">{power}%</span>
              </span>
              <input
                type="range"
                min={30}
                max={100}
                value={power}
                onChange={(e) => setPower(Number(e.target.value))}
                className="w-full accent-[#22D3EE]"
              />
            </label>
          </div>
        )}

        <div className="mt-3 w-full">
          {!active ? (
            <button
              type="button"
              onClick={() => void startGame()}
              className="kotipoti-gold-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold"
            >
              <RotateCcw className="h-4 w-4" />
              ক্যারম শুরু করুন ({formatBdt(stake, false)})
            </button>
          ) : (
            <button
              type="button"
              disabled={shotsLeft <= 0}
              onClick={shoot}
              className="kotipoti-gold-btn inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full text-sm font-extrabold disabled:opacity-50"
            >
              <Target className="h-4 w-4" />
              স্ট্রাইকার শট দিন! ({shotsLeft} বাকি)
            </button>
          )}
        </div>
      </section>

      {!active && (
        <section className="kotipoti-glass rounded-3xl p-4">
          <ChipSelector stake={stake} onChange={setStake} />
        </section>
      )}

      <GameHistoryList gameId="carrom-challenge" />
    </GamePageShell>
  );
}
