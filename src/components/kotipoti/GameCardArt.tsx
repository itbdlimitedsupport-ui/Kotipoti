import type { KotipotiModuleItem } from '../../data/kotipotiData';

interface GameCardArtProps {
  item: KotipotiModuleItem;
}

/**
 * Full-bleed illustrated poster artwork for game tiles that do not have an
 * external photo asset, matching the rich visual style of the game lobby.
 */
export function GameCardArt({ item }: GameCardArtProps) {
  const key = item.gameId ?? item.id;

  return (
    <div
      className="relative h-full w-full overflow-hidden select-none"
      style={{
        background: `linear-gradient(155deg, ${item.accentFrom} 0%, ${item.accentTo} 100%)`,
      }}
    >
      <ArtworkScene artKey={key} />
    </div>
  );
}

function ArtworkScene({ artKey }: { artKey: string }) {
  switch (artKey) {
    case 'vip-aviator':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="vaGlow" cx="55%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.95" />
              <stop offset="50%" stopColor="#1D4ED8" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#07102E" stopOpacity="1" />
            </radialGradient>
            <linearGradient id="vaTrail" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.05" />
              <stop offset="70%" stopColor="#38BDF8" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#E0F2FE" stopOpacity="1" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#vaGlow)" />
          <circle cx="100" cy="100" r="78" fill="none" stroke="#60A5FA" strokeOpacity="0.22" strokeWidth="1.5" strokeDasharray="6 6" />
          <circle cx="100" cy="100" r="54" fill="none" stroke="#93C5FD" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M12 168 Q85 150 155 58 L155 168 Z" fill="#0284C7" fillOpacity="0.28" />
          <path d="M12 168 Q85 150 156 56" fill="none" stroke="url(#vaTrail)" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(132 68) rotate(-32)">
            <ellipse cx="0" cy="0" rx="34" ry="8.5" fill="#E0F2FE" />
            <ellipse cx="4" cy="1" rx="28" ry="5.5" fill="#0284C7" />
            <path d="M-8 -4 L-26 -24 L-16 -24 L8 -4 Z" fill="#38BDF8" />
            <path d="M-6 4 L-24 22 L-14 22 L8 4 Z" fill="#2563EB" />
            <path d="M-30 -2 L-40 -14 L-32 -14 L-20 -2 Z" fill="#FDE68A" />
            <ellipse cx="14" cy="-1.5" rx="9" ry="3.5" fill="#0F172A" />
            <circle cx="34" cy="0" r="4" fill="#FDE047" />
          </g>
          <text x="16" y="42" fill="#FDE047" fontSize="22" fontWeight="900" fontFamily="sans-serif">VIP</text>
          <text x="16" y="182" fill="#E0F2FE" fontSize="18" fontWeight="900" fontFamily="sans-serif" letterSpacing="1">AVIATOR</text>
        </svg>
      );

    case 'seven-up-down':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="s7Bg" cx="50%" cy="45%" r="65%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="55%" stopColor="#047857" />
              <stop offset="100%" stopColor="#022C22" />
            </radialGradient>
            <linearGradient id="s7Gold" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#F59E0B" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#s7Bg)" />
          <g opacity="0.22">
            {Array.from({ length: 12 }, (_, i) => (
              <path key={i} d="M100 95 L90 -10 L110 -10 Z" fill="#FDE68A" transform={`rotate(${i * 30} 100 95)`} />
            ))}
          </g>
          <circle cx="100" cy="86" r="52" fill="#064E3B" stroke="url(#s7Gold)" strokeWidth="6" />
          <text x="100" y="112" textAnchor="middle" fill="url(#s7Gold)" fontSize="82" fontWeight="900" fontFamily="serif" stroke="#451A03" strokeWidth="2">7</text>
          <g transform="translate(36 116) rotate(-14)">
            <rect width="48" height="48" rx="10" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="3" />
            <circle cx="14" cy="14" r="4.5" fill="#DC2626" />
            <circle cx="34" cy="14" r="4.5" fill="#DC2626" />
            <circle cx="24" cy="24" r="4.5" fill="#DC2626" />
            <circle cx="14" cy="34" r="4.5" fill="#DC2626" />
            <circle cx="34" cy="34" r="4.5" fill="#DC2626" />
          </g>
          <g transform="translate(116 114) rotate(12)">
            <rect width="48" height="48" rx="10" fill="#FFFBEB" stroke="#F59E0B" strokeWidth="3" />
            <circle cx="14" cy="14" r="4.5" fill="#0F172A" />
            <circle cx="34" cy="34" r="4.5" fill="#0F172A" />
          </g>
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900" fontFamily="sans-serif" letterSpacing="1">UP · 7 · DOWN</text>
        </svg>
      );

    case 'happy-fishing':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="hfSea" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#38BDF8" />
              <stop offset="55%" stopColor="#0284C7" />
              <stop offset="100%" stopColor="#082F49" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#hfSea)" />
          <path d="M20 0 L65 180 M90 0 L110 180 M160 0 L145 180" stroke="#BAE6FD" strokeOpacity="0.22" strokeWidth="14" />
          <ellipse cx="100" cy="166" rx="88" ry="26" fill="#F59E0B" />
          <circle cx="48" cy="160" r="11" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
          <circle cx="72" cy="164" r="11" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          <circle cx="128" cy="162" r="11" fill="#FDE047" stroke="#B45309" strokeWidth="2" />
          <circle cx="152" cy="158" r="11" fill="#FACC15" stroke="#B45309" strokeWidth="2" />
          {/* Smiling Blue Shark */}
          <g transform="translate(100 92)">
            <path d="M-26 -28 L-6 -58 L8 -24 Z" fill="#0369A1" />
            <ellipse cx="0" cy="0" rx="54" ry="38" fill="#0EA5E9" stroke="#E0F2FE" strokeWidth="3" />
            <ellipse cx="6" cy="14" rx="40" ry="20" fill="#F0F9FF" />
            <path d="M-50 0 L-76 -24 L-68 0 L-76 24 Z" fill="#0284C7" />
            <circle cx="24" cy="-12" r="7" fill="#FFFFFF" />
            <circle cx="26" cy="-12" r="3.5" fill="#0F172A" />
            <path d="M2 10 Q28 32 48 8 Q26 12 2 10 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" />
          </g>
          <circle cx="38" cy="40" r="5" fill="#E0F2FE" fillOpacity="0.7" />
          <circle cx="164" cy="48" r="7" fill="#E0F2FE" fillOpacity="0.6" />
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="18" fontWeight="900" fontFamily="sans-serif" stroke="#7C2D12" strokeWidth="0.7">HAPPY FISH</text>
        </svg>
      );

    case 'mega-fishing':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="mfSea" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0891B2" />
              <stop offset="60%" stopColor="#0E4F6E" />
              <stop offset="100%" stopColor="#061D30" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#mfSea)" />
          <circle cx="100" cy="90" r="72" fill="#22D3EE" fillOpacity="0.16" />
          {/* Boss Octopus */}
          <g transform="translate(100 88)">
            <path d="M-40 16 Q-72 48 -46 66" fill="none" stroke="#EA580C" strokeWidth="14" strokeLinecap="round" />
            <path d="M-18 22 Q-38 66 -8 68" fill="none" stroke="#F97316" strokeWidth="13" strokeLinecap="round" />
            <path d="M18 22 Q38 66 8 68" fill="none" stroke="#EA580C" strokeWidth="13" strokeLinecap="round" />
            <path d="M40 16 Q72 48 46 66" fill="none" stroke="#F97316" strokeWidth="14" strokeLinecap="round" />
            <ellipse cx="0" cy="-14" rx="44" ry="42" fill="#F97316" stroke="#FED7AA" strokeWidth="3" />
            <circle cx="-16" cy="-10" r="10" fill="#FEF08A" />
            <circle cx="16" cy="-10" r="10" fill="#FEF08A" />
            <circle cx="-14" cy="-10" r="4.5" fill="#0F172A" />
            <circle cx="18" cy="-10" r="4.5" fill="#0F172A" />
            <path d="M-24 -26 L-8 -18 M24 -26 L8 -18" stroke="#7C2D12" strokeWidth="4" strokeLinecap="round" />
            <circle cx="0" cy="8" r="10" fill="#7C2D12" />
            <polygon points="-24,-48 -14,-66 0,-52 14,-66 24,-48" fill="#FACC15" stroke="#92400E" strokeWidth="2" />
          </g>
          <text x="100" y="185" textAnchor="middle" fill="#67E8F9" fontSize="18" fontWeight="900" fontFamily="sans-serif">MEGA FISH</text>
        </svg>
      );

    case 'ocean-king':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="okBg" cx="50%" cy="42%" r="68%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="55%" stopColor="#1E3A8A" />
              <stop offset="100%" stopColor="#09122B" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#okBg)" />
          <circle cx="100" cy="88" r="64" fill="none" stroke="#FACC15" strokeWidth="3" strokeOpacity="0.55" strokeDasharray="10 6" />
          <circle cx="100" cy="88" r="46" fill="#0EA5E9" fillOpacity="0.22" />
          {/* Golden Trident & Crowned King Fish */}
          <polygon points="62,56 76,24 100,48 124,24 138,56" fill="#FACC15" stroke="#92400E" strokeWidth="3" />
          <g transform="translate(100 100)">
            <ellipse cx="0" cy="0" rx="52" ry="30" fill="#F59E0B" stroke="#FEF08A" strokeWidth="3" />
            <path d="M-46 0 L-72 -24 L-62 0 L-72 24 Z" fill="#EF4444" />
            <path d="M-12 -26 L8 -44 L24 -24 Z" fill="#FDE047" />
            <circle cx="24" cy="-6" r="6.5" fill="#0F172A" />
            <circle cx="26" cy="-8" r="2.2" fill="#FFFFFF" />
            <path d="M-18 -8 Q-6 2 -18 12 M2 -10 Q14 0 2 10" fill="none" stroke="#78350F" strokeWidth="3" />
          </g>
          <text x="100" y="184" textAnchor="middle" fill="#FDE047" fontSize="18" fontWeight="900" fontFamily="sans-serif">OCEAN KING</text>
        </svg>
      );

    case 'bombing-fishing':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#0F172A" />
          <circle cx="100" cy="96" r="76" fill="#DC2626" fillOpacity="0.22" />
          <circle cx="100" cy="92" r="46" fill="#1E293B" stroke="#FDE047" strokeWidth="4" />
          <path d="M98 44 Q112 22 132 28" fill="none" stroke="#F59E0B" strokeWidth="5" strokeLinecap="round" />
          <circle cx="136" cy="29" r="9" fill="#FDE047" />
          <circle cx="136" cy="29" r="5" fill="#EF4444" />
          <text x="100" y="101" textAnchor="middle" fill="#FCA5A5" fontSize="22" fontWeight="900">BOOM!</text>
          <text x="100" y="184" textAnchor="middle" fill="#FDE047" fontSize="16" fontWeight="900">BOMBING FISH</text>
        </svg>
      );

    case 'golden-mermaid':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#0F766E" />
          <circle cx="100" cy="90" r="68" fill="#F472B6" fillOpacity="0.25" />
          <path d="M100 132 C72 132 62 96 100 54 C138 96 128 132 100 132 Z" fill="#FDE047" stroke="#EC4899" strokeWidth="4" />
          <circle cx="100" cy="98" r="22" fill="#FFF1F2" stroke="#F472B6" strokeWidth="3" />
          <circle cx="100" cy="98" r="10" fill="#FBCFE8" />
          <text x="100" y="184" textAnchor="middle" fill="#FEF08A" fontSize="15" fontWeight="900">GOLD MERMAID</text>
        </svg>
      );

    case 'dragon-reef':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#064E3B" />
          <circle cx="100" cy="92" r="72" fill="#10B981" fillOpacity="0.24" />
          <polygon points="100,28 144,68 128,128 72,128 56,68" fill="#F59E0B" stroke="#FEF08A" strokeWidth="4" />
          <circle cx="84" cy="78" r="6" fill="#064E3B" />
          <circle cx="116" cy="78" r="6" fill="#064E3B" />
          <path d="M80 106 Q100 118 120 106" stroke="#78350F" strokeWidth="4" fill="none" strokeLinecap="round" />
          <text x="100" y="184" textAnchor="middle" fill="#6EE7B7" fontSize="16" fontWeight="900">DRAGON REEF</text>
        </svg>
      );

    case 'royal-shark':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#1E1B4B" />
          <circle cx="100" cy="90" r="72" fill="#E11D48" fillOpacity="0.28" />
          <polygon points="62,62 100,24 138,62" fill="#FDE047" />
          <ellipse cx="100" cy="100" rx="58" ry="30" fill="#E11D48" stroke="#FECDD3" strokeWidth="3" />
          <path d="M100 70 L118 42 L126 74 Z" fill="#9F1239" />
          <circle cx="128" cy="92" r="6" fill="#FFFFFF" />
          <circle cx="130" cy="92" r="2.5" fill="#090B16" />
          <text x="100" y="184" textAnchor="middle" fill="#FDA4AF" fontSize="16" fontWeight="900">ROYAL SHARK</text>
        </svg>
      );

    case 'texas-poker':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="pkBg" cx="50%" cy="45%" r="70%">
              <stop offset="0%" stopColor="#059669" />
              <stop offset="65%" stopColor="#064E3B" />
              <stop offset="100%" stopColor="#021F18" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#pkBg)" />
          <g transform="translate(100 112)">
            <g transform="rotate(-24) translate(-24 -44)">
              <rect width="58" height="82" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
              <text x="10" y="24" fill="#DC2626" fontSize="18" fontWeight="900">Q</text>
              <text x="29" y="54" textAnchor="middle" fill="#DC2626" fontSize="28">♥</text>
            </g>
            <g transform="rotate(-8) translate(-24 -48)">
              <rect width="58" height="82" rx="8" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
              <text x="10" y="24" fill="#0F172A" fontSize="18" fontWeight="900">K</text>
              <text x="29" y="54" textAnchor="middle" fill="#0F172A" fontSize="28">♠</text>
            </g>
            <g transform="rotate(10) translate(-16 -44)">
              <rect width="60" height="84" rx="8" fill="#FFFFFF" stroke="#F59E0B" strokeWidth="2.5" />
              <text x="10" y="24" fill="#DC2626" fontSize="18" fontWeight="900">A</text>
              <text x="30" y="54" textAnchor="middle" fill="#DC2626" fontSize="30">♦</text>
            </g>
          </g>
          <circle cx="44" cy="148" r="18" fill="#EF4444" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="6 4" />
          <circle cx="156" cy="148" r="18" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="4" strokeDasharray="6 4" />
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="18" fontWeight="900" fontFamily="sans-serif">ROYAL POKER</text>
        </svg>
      );

    case 'bingo-lottery':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="bgBg" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#9333EA" />
              <stop offset="55%" stopColor="#6D28D9" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#bgBg)" />
          {[
            { cx: 58, cy: 62, r: 28, c: '#F59E0B', n: '7' },
            { cx: 140, cy: 58, r: 26, c: '#EF4444', n: '14' },
            { cx: 100, cy: 104, r: 34, c: '#10B981', n: '21' },
            { cx: 50, cy: 132, r: 24, c: '#0EA5E9', n: '3' },
            { cx: 150, cy: 132, r: 24, c: '#EC4899', n: '9' },
          ].map((b) => (
            <g key={b.n}>
              <circle cx={b.cx} cy={b.cy} r={b.r} fill={b.c} stroke="#FFFFFF" strokeWidth="3" />
              <circle cx={b.cx} cy={b.cy} r={b.r * 0.56} fill="#FFFFFF" />
              <text x={b.cx} y={b.cy + 7} textAnchor="middle" fill="#0F172A" fontSize={b.r * 0.65} fontWeight="900">{b.n}</text>
            </g>
          ))}
          <text x="100" y="185" textAnchor="middle" fill="#FDE047" fontSize="18" fontWeight="900" fontFamily="sans-serif">SPEED BINGO</text>
        </svg>
      );

    case 'dragon-tiger':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="dtL" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#DC2626" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </linearGradient>
            <linearGradient id="dtR" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E1B4B" />
            </linearGradient>
          </defs>
          <polygon points="0,0 112,0 88,200 0,200" fill="url(#dtL)" />
          <polygon points="112,0 200,0 200,200 88,200" fill="url(#dtR)" />
          <line x1="112" y1="0" x2="88" y2="200" stroke="#FDE047" strokeWidth="4" />
          <g transform="translate(26 48) rotate(-8)">
            <rect width="58" height="84" rx="8" fill="#FEF2F2" stroke="#FACC15" strokeWidth="3" />
            <text x="29" y="54" textAnchor="middle" fill="#DC2626" fontSize="34" fontWeight="900">龍</text>
          </g>
          <g transform="translate(116 44) rotate(8)">
            <rect width="58" height="84" rx="8" fill="#EFF6FF" stroke="#FACC15" strokeWidth="3" />
            <text x="29" y="54" textAnchor="middle" fill="#1D4ED8" fontSize="34" fontWeight="900">虎</text>
          </g>
          <circle cx="100" cy="94" r="21" fill="#0F172A" stroke="#FDE047" strokeWidth="3" />
          <text x="100" y="100" textAnchor="middle" fill="#FDE047" fontSize="16" fontWeight="900">VS</text>
          <text x="100" y="185" textAnchor="middle" fill="#FFFFFF" fontSize="16" fontWeight="900" fontFamily="sans-serif">DRAGON TIGER</text>
        </svg>
      );

    case 'golden-dragon':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="gdBg" cx="50%" cy="40%" r="70%">
              <stop offset="0%" stopColor="#F59E0B" />
              <stop offset="55%" stopColor="#B91C1C" />
              <stop offset="100%" stopColor="#450A0A" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#gdBg)" />
          <circle cx="100" cy="86" r="56" fill="#7F1D1D" stroke="#FACC15" strokeWidth="5" />
          <path d="M58 118 Q62 56 106 46 Q142 38 134 74 Q126 104 92 98 Q78 96 86 78 Q94 64 114 70" fill="none" stroke="#FDE047" strokeWidth="14" strokeLinecap="round" />
          <circle cx="118" cy="56" r="5" fill="#7F1D1D" />
          <circle cx="42" cy="48" r="14" fill="#DC2626" stroke="#FDE047" strokeWidth="2.5" />
          <circle cx="158" cy="48" r="14" fill="#DC2626" stroke="#FDE047" strokeWidth="2.5" />
          <text x="100" y="184" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">GOLDEN DRAGON</text>
        </svg>
      );

    case 'olympus-thunder':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <radialGradient id="olBg" cx="50%" cy="35%" r="75%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="50%" stopColor="#3730A3" />
              <stop offset="100%" stopColor="#0F172A" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill="url(#olBg)" />
          <rect x="24" y="64" width="20" height="100" fill="#CBD5E1" fillOpacity="0.35" />
          <rect x="156" y="64" width="20" height="100" fill="#CBD5E1" fillOpacity="0.35" />
          <polygon points="118,16 66,102 100,102 80,166 142,84 106,84" fill="#FDE047" stroke="#FFFFFF" strokeWidth="3" />
          <text x="100" y="186" textAnchor="middle" fill="#E0F2FE" fontSize="17" fontWeight="900">OLYMPUS</text>
        </svg>
      );

    case 'mines-classic':
    case 'gold-vault':
    case 'gem-hunter':
    case 'pirate-chest':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill={artKey === 'gold-vault' ? '#1C1917' : '#0B1726'} />
          <rect width="200" height="200" fill={artKey === 'pirate-chest' ? '#065F46' : artKey === 'gem-hunter' ? '#4C1D95' : artKey === 'gold-vault' ? '#92400E' : '#0E7490'} fillOpacity="0.45" />
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => {
              const x = 32 + c * 48;
              const y = 26 + r * 44;
              const isBomb = r === 1 && c === 1;
              const isGem = (r + c) % 2 === 0;
              return (
                <g key={`${r}-${c}`}>
                  <rect x={x} y={y} width="40" height="36" rx="8" fill="#1E293B" stroke={isBomb ? '#EF4444' : isGem ? '#38BDF8' : '#334155'} strokeWidth="2.5" />
                  {isBomb ? (
                    <circle cx={x + 20} cy={y + 18} r="10" fill="#EF4444" />
                  ) : isGem ? (
                    <polygon points={`${x + 20},${y + 7} ${x + 31},${y + 18} ${x + 20},${y + 29} ${x + 9},${y + 18}`} fill={artKey === 'gold-vault' ? '#FACC15' : artKey === 'gem-hunter' ? '#E879F9' : '#22D3EE'} />
                  ) : null}
                </g>
              );
            }),
          )}
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900">
            {artKey === 'gold-vault' ? 'GOLD VAULT' : artKey === 'gem-hunter' ? 'GEM HUNTER' : artKey === 'pirate-chest' ? 'PIRATE CHEST' : 'DIAMOND MINES'}
          </text>
        </svg>
      );

    case 'plinko-gold':
    case 'neon-drop':
    case 'ruby-cascade':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill={artKey === 'ruby-cascade' ? '#3B071E' : artKey === 'neon-drop' ? '#172554' : '#271E0B'} />
          {[0, 1, 2, 3, 4].map((row) =>
            Array.from({ length: row + 2 }, (_, col) => {
              const cx = 100 - (row + 1) * 14 + col * 28;
              const cy = 36 + row * 24;
              return <circle key={`${row}-${col}`} cx={cx} cy={cy} r="4.5" fill="#F8FAFC" />;
            }),
          )}
          <circle cx="100" cy="24" r="10" fill={artKey === 'ruby-cascade' ? '#FB7185' : artKey === 'neon-drop' ? '#22D3EE' : '#FACC15'} />
          <circle cx="86" cy="72" r="9" fill="#F59E0B" />
          <rect x="20" y="144" width="30" height="18" rx="4" fill="#EF4444" />
          <rect x="53" y="144" width="30" height="18" rx="4" fill="#F97316" />
          <rect x="86" y="144" width="30" height="18" rx="4" fill="#10B981" />
          <rect x="119" y="144" width="30" height="18" rx="4" fill="#F97316" />
          <rect x="152" y="144" width="30" height="18" rx="4" fill="#EF4444" />
          <text x="100" y="186" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900">
            {artKey === 'ruby-cascade' ? 'RUBY DROP' : artKey === 'neon-drop' ? 'NEON DROP' : 'PLINKO GOLD'}
          </text>
        </svg>
      );

    case 'penalty-kick':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#0F172A" />
          <rect x="0" y="112" width="200" height="88" fill="#15803D" />
          <rect x="24" y="34" width="152" height="82" fill="none" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M24 54 H176 M24 74 H176 M24 94 H176 M49 34 V116 M74 34 V116 M99 34 V116 M124 34 V116 M149 34 V116" stroke="#FFFFFF" strokeOpacity="0.25" strokeWidth="1.5" />
          <path d="M100 162 Q132 110 144 62" fill="none" stroke="#FDE047" strokeWidth="4" strokeDasharray="7 5" />
          <circle cx="144" cy="60" r="16" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
          <polygon points="144,50 151,56 148,64 140,64 137,56" fill="#0F172A" />
          <text x="100" y="186" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">PENALTY KICK</text>
        </svg>
      );

    case 'mega-roulette':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#064E3B" />
          <circle cx="100" cy="88" r="64" fill="#78350F" stroke="#FACC15" strokeWidth="6" />
          <circle cx="100" cy="88" r="52" fill="#0F172A" />
          {Array.from({ length: 12 }, (_, i) => (
            <path
              key={i}
              d="M100 88 L88 36 A52 52 0 0 1 112 36 Z"
              fill={i === 0 ? '#10B981' : i % 2 === 0 ? '#DC2626' : '#111827'}
              transform={`rotate(${i * 30} 100 88)`}
            />
          ))}
          <circle cx="100" cy="88" r="24" fill="#B45309" stroke="#FDE047" strokeWidth="3" />
          <circle cx="100" cy="52" r="5" fill="#FFFFFF" />
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">ROULETTE</text>
        </svg>
      );

    case 'heads-tails':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#1E293B" />
          <circle cx="100" cy="88" r="58" fill="#F59E0B" stroke="#FEF08A" strokeWidth="6" />
          <circle cx="100" cy="88" r="44" fill="none" stroke="#92400E" strokeWidth="3" strokeDasharray="6 4" />
          <text x="100" y="104" textAnchor="middle" fill="#451A03" fontSize="54" fontWeight="900">৳</text>
          <text x="100" y="184" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900">COIN FLIP</text>
        </svg>
      );

    case 'hi-lo-royal':
    case 'andar-bahar':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill={artKey === 'andar-bahar' ? '#0F766E' : '#1E3A8A'} />
          <g transform="translate(40 36) rotate(-12)">
            <rect width="62" height="90" rx="9" fill="#FFFFFF" stroke="#FDE047" strokeWidth="3" />
            <text x="31" y="56" textAnchor="middle" fill="#DC2626" fontSize="34" fontWeight="900">{artKey === 'andar-bahar' ? 'A' : '▲'}</text>
          </g>
          <g transform="translate(96 42) rotate(12)">
            <rect width="62" height="90" rx="9" fill="#FFFFFF" stroke="#38BDF8" strokeWidth="3" />
            <text x="31" y="56" textAnchor="middle" fill="#0F172A" fontSize="34" fontWeight="900">{artKey === 'andar-bahar' ? 'B' : '▼'}</text>
          </g>
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">
            {artKey === 'andar-bahar' ? 'ANDAR BAHAR' : 'HI-LO CARD'}
          </text>
        </svg>
      );

    case 'limbo-rocket':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#2E1065" />
          <circle cx="40" cy="40" r="2" fill="#FFFFFF" />
          <circle cx="155" cy="54" r="3" fill="#FDE047" />
          <circle cx="165" cy="115" r="2" fill="#FFFFFF" />
          <g transform="translate(100 88) rotate(35)">
            <path d="M0 -44 C18 -20 18 16 14 34 L-14 34 C-18 16 -18 -20 0 -44 Z" fill="#F8FAFC" />
            <path d="M0 -44 C10 -30 12 -20 12 -14 L-12 -14 C-12 -20 -10 -30 0 -44 Z" fill="#EC4899" />
            <circle cx="0" cy="0" r="8" fill="#38BDF8" />
            <polygon points="-14,18 -28,36 -14,34" fill="#A855F7" />
            <polygon points="14,18 28,36 14,34" fill="#A855F7" />
            <polygon points="-8,34 0,62 8,34" fill="#FACC15" />
          </g>
          <text x="100" y="186" textAnchor="middle" fill="#F0ABFC" fontSize="17" fontWeight="900">LIMBO ROCKET</text>
        </svg>
      );

    case 'lucky-dice':
    case 'k3':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill={artKey === 'k3' ? '#0B4A4A' : '#0369A1'} />
          <g transform="translate(38 44) rotate(-12)">
            <rect width="58" height="58" rx="12" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2" />
            <circle cx="16" cy="16" r="5" fill="#DC2626" />
            <circle cx="29" cy="29" r="5" fill="#DC2626" />
            <circle cx="42" cy="42" r="5" fill="#DC2626" />
          </g>
          <g transform="translate(104 68) rotate(14)">
            <rect width="58" height="58" rx="12" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2" />
            <circle cx="16" cy="16" r="5" fill="#0F172A" />
            <circle cx="42" cy="16" r="5" fill="#0F172A" />
            <circle cx="16" cy="42" r="5" fill="#0F172A" />
            <circle cx="42" cy="42" r="5" fill="#0F172A" />
          </g>
          <text x="100" y="185" textAnchor="middle" fill="#FEF08A" fontSize="17" fontWeight="900">
            {artKey === 'k3' ? 'K3 DICE' : 'LUCKY DICE'}
          </text>
        </svg>
      );

    case 'royal-tower':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#1E1B4B" />
          <rect x="64" y="42" width="72" height="118" rx="6" fill="#4338CA" stroke="#FACC15" strokeWidth="3" />
          {[56, 86, 116].map((y) => (
            <g key={y}>
              <rect x="78" y={y} width="18" height="20" rx="4" fill="#FDE047" />
              <rect x="104" y={y} width="18" height="20" rx="4" fill="#312E81" stroke="#818CF8" strokeWidth="1.5" />
            </g>
          ))}
          <polygon points="56,42 100,14 144,42" fill="#F59E0B" />
          <text x="100" y="186" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">ROYAL TOWER</text>
        </svg>
      );

    case 'lucky-scratch':
    case 'color-blast':
    case 'wingo':
    case 'd5':
    case 'number-keno':
    case 'mod-open-draw':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill={artKey === 'wingo' ? '#7E1437' : artKey === 'd5' ? '#3B1E6E' : artKey === 'number-keno' ? '#0F766E' : '#9D174D'} />
          <circle cx="58" cy="86" r="28" fill="#10B981" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="100" cy="68" r="32" fill="#8B5CF6" stroke="#FDE047" strokeWidth="3" />
          <circle cx="142" cy="88" r="28" fill="#EF4444" stroke="#FFFFFF" strokeWidth="3" />
          <text x="58" y="94" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">{artKey === 'd5' ? '5' : 'G'}</text>
          <text x="100" y="77" textAnchor="middle" fill="#FEF08A" fontSize="26" fontWeight="900">{artKey === 'd5' ? 'D' : artKey === 'mod-open-draw' ? '49' : artKey === 'number-keno' ? '20' : '9'}</text>
          <text x="142" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="22" fontWeight="900">{artKey === 'd5' ? '7' : 'R'}</text>
          <text x="100" y="184" textAnchor="middle" fill="#FEF08A" fontSize="16" fontWeight="900">
            {artKey === 'wingo'
              ? 'WINGO LOTTERY'
              : artKey === 'd5'
                ? '5D LOTRE'
                : artKey === 'number-keno'
                  ? 'KENO DRAW'
                  : artKey === 'lucky-scratch'
                    ? 'LUCKY SCRATCH'
                    : artKey === 'color-blast'
                      ? 'COLOR BLAST'
                      : 'OPEN DRAW'}
          </text>
        </svg>
      );

    case 'mod-free-games':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#0F172A" />
          <path d="M0 150 H200 M0 170 H200 M40 120 L0 200 M160 120 L200 200" stroke="#22D3EE" strokeOpacity="0.25" strokeWidth="2" />
          <rect x="34" y="64" width="132" height="72" rx="32" fill="#1E293B" stroke="#22D3EE" strokeWidth="4" />
          <rect x="56" y="94" width="28" height="10" rx="3" fill="#FDE047" />
          <rect x="65" y="85" width="10" height="28" rx="3" fill="#FDE047" />
          <circle cx="132" cy="88" r="7" fill="#EF4444" />
          <circle cx="148" cy="100" r="7" fill="#10B981" />
          <circle cx="132" cy="112" r="7" fill="#3B82F6" />
          <text x="100" y="185" textAnchor="middle" fill="#67E8F9" fontSize="16" fontWeight="900">FREE PC GAMES</text>
        </svg>
      );

    case 'mod-bti-sports':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <defs>
            <linearGradient id="btiBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E242E" />
              <stop offset="100%" stopColor="#065F46" />
            </linearGradient>
          </defs>
          <rect width="200" height="200" fill="url(#btiBg)" />
          <circle cx="100" cy="82" r="44" fill="#10B981" fillOpacity="0.2" stroke="#10B981" strokeWidth="4" />
          <text x="100" y="96" textAnchor="middle" fill="#FFFFFF" fontSize="38" fontWeight="900">BTi</text>
          <rect x="38" y="142" width="124" height="28" rx="14" fill="#10B981" />
          <text x="100" y="161" textAnchor="middle" fill="#052E16" fontSize="14" fontWeight="900">LIVE SPORTS</text>
        </svg>
      );

    case 'game-ice-fishing':
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <rect width="200" height="200" fill="#07263A" />
          <circle cx="100" cy="86" r="56" fill="#0284C7" stroke="#BAE6FD" strokeWidth="6" />
          <circle cx="100" cy="86" r="32" fill="#F97316" stroke="#FFFFFF" strokeWidth="3" />
          <circle cx="100" cy="86" r="14" fill="#DC2626" />
          <text x="100" y="182" textAnchor="middle" fill="#BAE6FD" fontSize="16" fontWeight="900">ICE FISHING</text>
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 200 200" className="h-full w-full" aria-hidden="true">
          <circle cx="100" cy="88" r="56" fill="#FFFFFF" fillOpacity="0.14" stroke="#FDE047" strokeWidth="4" />
          <polygon points="100,44 114,74 148,78 122,102 130,134 100,118 70,134 78,102 52,78 86,74" fill="#FDE047" />
        </svg>
      );
  }
}
