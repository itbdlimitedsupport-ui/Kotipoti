const CARD_LABELS: Record<number, string> = {
  1: 'A',
  11: 'J',
  12: 'Q',
  13: 'K',
};

export function PlayingCard({
  value,
  accent,
}: {
  value: number | null;
  accent: 'sky' | 'rose';
}) {
  if (value === null) {
    return (
      <div className="flex h-16 w-12 items-center justify-center rounded-xl border border-[#F59E0B]/40 bg-gradient-to-br from-[#231B45] to-[#120F28] text-xs font-bold text-[#FDE68A] shadow">
        ?
      </div>
    );
  }
  const label = CARD_LABELS[value] ?? String(value);
  return (
    <div
      className={`flex h-16 w-12 flex-col items-center justify-center rounded-xl border bg-white text-lg font-extrabold shadow-md ${
        accent === 'sky' ? 'border-sky-300 text-slate-900' : 'border-rose-300 text-rose-700'
      }`}
    >
      <span>{label}</span>
      <span className="text-[10px] opacity-80">{accent === 'sky' ? '♠' : '♥'}</span>
    </div>
  );
}
