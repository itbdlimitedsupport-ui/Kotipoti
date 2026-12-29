import { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useKotipoti } from '../../../context/KotipotiContext';
import {
  calculateWinGoPayout,
  drawWinGoResult,
  secureRandomInt,
  type WinGoResult,
} from '../../../utils/gameEngines';
import { formatBdt } from '../../../utils/kotipotiFormat';
import { drawControlledOutcome, resolveEffectiveWinRate } from '../../../utils/gameWinRate';
import { ChipSelector, GameHistoryList, GamePageShell } from './GamePageShell';
import { LotteryResultPopup, type LotteryReceiptData } from './LotteryResultPopup';

function makeBlockHash(lastDigit: number): string {
  const hex = '0123456789abcdef';
  let out = '00000';
  for (let i = 0; i < 20; i++) out += hex[secureRandomInt(16)];
  return `${out}${lastDigit}`;
}

export function TrxWinGoPage({
  onBackHome,
  onOpenWallet,
}: {
  onBackHome: () => void;
  onOpenWallet: () => void;
}) {
  const { appSettings, placeVirtualPlay, showToast } = useKotipoti();
  const [countdown, setCountdown] = useState(60);
  const [stake, setStake] = useState(50);
  const [pickType, setPickType] = useState<'color' | 'size' | 'digit'>('color');
  const [pickValue, setPickValue] = useState('green');
  const [blockNumber, setBlockNumber] = useState(68421090);
  const [blockHash, setBlockHash] = useState(() => makeBlockHash(7));
  const [result, setResult] = useState<WinGoResult | null>(null);
  const [rolling, setRolling] = useState(false);
  const [receipt, setReceipt] = useState<LotteryReceiptData | null>(null);

  useEffect(() => {
    const t = window.setInterval(() => setCountdown((p) => (p <= 1 ? 60 : p - 1)), 1000);
    return () => window.clearInterval(t);
  }, []);

  async function handleDraw() {
    if (rolling) return;
    setRolling(true);
    const draw = drawControlledOutcome({
      winRatePct: resolveEffectiveWinRate(appSettings, 'trx-wingo'),
      draw: () => drawWinGoResult(),
      isWin: (d) => calculateWinGoPayout(pickType, pickValue, stake, d) > 0,
      maxAttempts: 60,
    });
    const nextBlock = blockNumber + 1;
    const nextHash = makeBlockHash(draw.digit);
    const payout = calculateWinGoPayout(pickType, pickValue, stake, draw);

    const check = await placeVirtualPlay({
      gameId: 'trx-wingo',
      gameTitle: 'TRX WinGo',
      selection: `${pickType.toUpperCase()}: ${pickValue.toUpperCase()}`,
      outcome: `Block #${nextBlock} → শেষ ডিজিট ${draw.digit}`,
      stake,
      payout,
      status: payout > 0 ? 'won' : 'lost',
    });
    setRolling(false);
    if (!check.ok) return;

    setBlockNumber(nextBlock);
    setBlockHash(nextHash);
    setResult(draw);
    setReceipt({
      won: payout > 0,
      gameLabel: `TRX WinGo · Block #${nextBlock}`,
      periodId: `TRX${nextBlock}`,
      payout,
      stake,
      chips: [
        { label: `Hash ...${nextHash.slice(-6)}`, colorClass: 'bg-slate-900 text-amber-300' },
        { label: `নম্বর ${draw.digit}`, colorClass: 'bg-white text-slate-900' },
        { label: draw.size === 'big' ? 'Big' : 'Small', colorClass: 'bg-emerald-600 text-white' },
      ],
    });
    showToast(payout > 0 ? `জয়! +${formatBdt(payout, false)}` : `ফলাফল: ${draw.digit}`);
  }

  return (
    <GamePageShell
      title="TRX WinGo (ব্লক হ্যাশ)"
      subtitle="প্রতিটি ড্রয়ে তৈরি হয় ইউনিক CSPRNG ব্লক হ্যাশ — হ্যাশের শেষ সংখ্যাই বিজয়ী নম্বর।"
      engineBadge="TRX-স্টাইল · CSPRNG হ্যাশ লটারি"
      accentGradient="from-[#DC2626] via-[#15803D] to-[#064E3B]"
      onBackHome={onBackHome}
      onOpenWallet={onOpenWallet}
    >
      {/* Hash Stage */}
      <section className="space-y-3 rounded-3xl border border-emerald-300/35 bg-gradient-to-br from-[#064E3B] via-[#0F172A] to-[#450A0A] p-4 text-white shadow-xl">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="inline-flex items-center gap-1.5 text-emerald-300">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            Block #{blockNumber}
          </span>
          <span className="font-mono-num rounded-lg bg-white px-2 py-0.5 text-emerald-800">
            00:{String(countdown).padStart(2, '0')}
          </span>
        </div>
        <div className="rounded-xl border border-white/15 bg-black/50 px-3 py-2.5 text-center">
          <p className="text-[10px] text-slate-400">ব্লক হ্যাশ (শেষ সংখ্যাই ফলাফল)</p>
          <p className="font-mono-num mt-1 break-all text-xs font-bold text-slate-200">
            {blockHash.slice(0, -1)}
            <span className="ml-0.5 rounded bg-rose-500 px-1.5 py-0.5 text-sm font-black text-white">
              {blockHash.slice(-1)}
            </span>
          </p>
        </div>
        {result && (
          <p className="text-center text-xs font-bold text-[#FDE68A]">
            সর্বশেষ: {result.digit} · {result.colors.join(' + ').toUpperCase()} · {result.size === 'big' ? 'Big' : 'Small'}
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-4 text-slate-900 shadow-lg">
        <div className="grid grid-cols-3 gap-2">
          {[
            { id: 'green', label: 'Green 1.96x', cls: 'bg-[#16A34A]' },
            { id: 'purple', label: 'Violet 4.5x', cls: 'bg-[#9333EA]' },
            { id: 'red', label: 'Red 1.96x', cls: 'bg-[#E11D48]' },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setPickType('color');
                setPickValue(c.id);
              }}
              className={`min-h-[44px] rounded-xl text-xs font-extrabold text-white shadow ${c.cls} ${
                pickType === 'color' && pickValue === c.id ? 'ring-2 ring-[#F59E0B] ring-offset-2' : 'opacity-85'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-5 gap-2">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setPickType('digit');
                setPickValue(String(n));
              }}
              className={`font-mono-num flex h-11 items-center justify-center rounded-full border-2 text-sm font-black shadow ${
                pickType === 'digit' && pickValue === String(n)
                  ? 'border-[#F59E0B] bg-emerald-600 text-white'
                  : 'border-slate-200 bg-slate-100 text-slate-800'
              }`}
            >
              {n}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {[
            { id: 'big', label: 'Big (5–9) · 1.96x', cls: 'bg-[#F59E0B]' },
            { id: 'small', label: 'Small (0–4) · 1.96x', cls: 'bg-[#2563EB]' },
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setPickType('size');
                setPickValue(s.id);
              }}
              className={`min-h-[42px] rounded-xl text-xs font-extrabold text-white ${s.cls} ${
                pickType === 'size' && pickValue === s.id ? 'ring-2 ring-slate-900 ring-offset-1' : 'opacity-80'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="rounded-2xl bg-[#0F172A] p-3 text-white">
          <ChipSelector stake={stake} onChange={setStake} />
        </div>

        <button
          type="button"
          disabled={rolling}
          onClick={() => void handleDraw()}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#16A34A] to-[#047857] text-sm font-extrabold text-white shadow-lg disabled:opacity-60"
        >
          <RefreshCw className={`h-4 w-4 ${rolling ? 'animate-spin' : ''}`} aria-hidden="true" />
          TRX WinGo ড্র করুন ({formatBdt(stake, false)})
        </button>
      </section>

      <GameHistoryList gameId="trx-wingo" />

      <LotteryResultPopup data={receipt} onClose={() => setReceipt(null)} />
    </GamePageShell>
  );
}
