import React from 'react';

const iconProps: React.SVGProps<SVGSVGElement> = {
  viewBox: '0 0 28 28',
  fill: 'none',
  className: 'w-[28px] h-[28px] flex-none pointer-events-none drop-shadow-[0_2px_3px_rgba(0,0,0,0.9)]',
};

export const PauseIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] flex-none pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
    <defs>
      <linearGradient id="pauseGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="50%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <rect x={6} y={4.5} width={4.3} height={15} rx={1.4} fill="url(#pauseGold)" stroke="#78350f" strokeWidth={0.8} />
    <rect x={13.7} y={4.5} width={4.3} height={15} rx={1.4} fill="url(#pauseGold)" stroke="#78350f" strokeWidth={0.8} />
  </svg>
);

export const PlayIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[22px] h-[22px] flex-none pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
    <path d="M7 4.5l13 7.5-13 7.5z" fill="#fef08a" stroke="#b45309" strokeWidth={1.2} strokeLinejoin="round" />
  </svg>
);

export const GearIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-[23px] h-[23px] flex-none pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]">
    <defs>
      <linearGradient id="gearSteel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#cbd5e1" />
      </linearGradient>
    </defs>
    <path
      d="M10.3 2.5h3.4l.6 2.3a7.2 7.2 0 0 1 1.8.7l2-1.2 2.4 2.4-1.2 2a7.2 7.2 0 0 1 .7 1.8l2.3.6v3.4l-2.3.6a7.2 7.2 0 0 1-.7 1.8l1.2 2-2.4 2.4-2-1.2a7.2 7.2 0 0 1-1.8.7l-.6 2.3h-3.4l-.6-2.3a7.2 7.2 0 0 1-1.8-.7l-2 1.2-2.4-2.4 1.2-2a7.2 7.2 0 0 1-.7-1.8l-2.3-.6v-3.4l2.3-.6a7.2 7.2 0 0 1 .7-1.8l-1.2-2 2.4-2.4 2 1.2a7.2 7.2 0 0 1 1.8-.7z"
      fill="url(#gearSteel)"
      stroke="#334155"
      strokeWidth={1}
      strokeLinejoin="round"
    />
    <circle cx={12} cy={12} r={3.6} fill="#0f172a" stroke="#94a3b8" strokeWidth={0.9} />
  </svg>
);

export const SkullIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className="inline-block flex-none pointer-events-none">
    <path
      d="M12 3C7.2 3 4 6.2 4 10.6c0 2.6 1.2 4.6 3 5.8V19a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2.6c1.8-1.2 3-3.2 3-5.8C20 6.2 16.8 3 12 3z"
      fill="#f8fafc"
    />
    <circle cx={8.8} cy={11.5} r={2.1} fill="#0f172a" />
    <circle cx={15.2} cy={11.5} r={2.1} fill="#0f172a" />
    <path d="M11 15l1-2 1 2z" fill="#0f172a" />
    <path d="M9.5 18.2v2M12 18.2v2M14.5 18.2v2" stroke="#0f172a" strokeWidth={1.3} />
  </svg>
);

export const ClockIcon: React.FC<{ size?: number }> = ({ size = 15 }) => (
  <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className="inline-block flex-none pointer-events-none">
    <circle cx={12} cy={12} r={9} fill="none" stroke="#f8fafc" strokeWidth={2.2} />
    <path d="M12 7v5.3l3.6 2.1" fill="none" stroke="#f8fafc" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const PistolIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="pistolSlide" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e2e8f0" />
        <stop offset="45%" stopColor="#64748b" />
        <stop offset="100%" stopColor="#1e293b" />
      </linearGradient>
    </defs>
    {/* Detailed metallic pistol with grip & brass glint */}
    <path d="M4.5 9.2h18.5v4.3h-9.2l-2.6 8.5H6.3l2.2-8.5H4.5z" fill="url(#pistolSlide)" stroke="#0f172a" strokeWidth={1.1} strokeLinejoin="round" />
    <rect x={5.5} y={9.5} width={16.5} height={1.8} fill="#f1f5f9" opacity={0.75} />
    <path d="M13.6 13.5c0 2.5-2.1 2.7-2.6 2.7" stroke="#cbd5e1" strokeWidth={1.2} strokeLinecap="round" />
    <path d="M6.8 19.8l2-6.2" stroke="#334155" strokeWidth={1.6} strokeLinecap="round" />
    <rect x={21.5} y={8} width={1.5} height={1.4} fill="#fbbf24" />
  </svg>
);

export const ShotgunIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="sgSteel" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#334155" />
      </linearGradient>
      <linearGradient id="sgWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#b45309" />
        <stop offset="100%" stopColor="#451a03" />
      </linearGradient>
    </defs>
    <g transform="rotate(-14 14 14)">
      {/* Wood stock */}
      <path d="M1.5 16.5l6.8-3.4h3.5v3.2L5.5 21H2.3z" fill="url(#sgWood)" stroke="#1c1917" strokeWidth={1} strokeLinejoin="round" />
      {/* Receiver & long barrel */}
      <rect x={8.5} y={11.5} width={17.5} height={2.8} rx={0.7} fill="url(#sgSteel)" stroke="#0f172a" strokeWidth={0.9} />
      <rect x={10} y={14.3} width={13.5} height={1.8} fill="#475569" stroke="#0f172a" strokeWidth={0.7} />
      {/* Pump forend */}
      <rect x={14.5} y={14} width={6.8} height={2.7} rx={0.7} fill="url(#sgWood)" stroke="#1c1917" strokeWidth={0.8} />
      <line x1={16} y1={14.3} x2={16} y2={16.5} stroke="#78350f" strokeWidth={0.9} />
      <line x1={18} y1={14.3} x2={18} y2={16.5} stroke="#78350f" strokeWidth={0.9} />
      <line x1={20} y1={14.3} x2={20} y2={16.5} stroke="#78350f" strokeWidth={0.9} />
    </g>
  </svg>
);

export const Ak47Icon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="akMetal" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#cbd5e1" />
        <stop offset="50%" stopColor="#475569" />
        <stop offset="100%" stopColor="#0f172a" />
      </linearGradient>
    </defs>
    <g transform="rotate(-18 14 14)">
      {/* Stock */}
      <path d="M1.5 13.5l5-1.5v3.5l-5 1.8z" fill="#334155" stroke="#090d16" strokeWidth={0.9} strokeLinejoin="round" />
      {/* Receiver & barrel */}
      <rect x={6.5} y={11.3} width={14.5} height={3.5} rx={0.6} fill="url(#akMetal)" stroke="#090d16" strokeWidth={0.9} />
      <rect x={19} y={12} width={7} height={1.6} fill="#94a3b8" stroke="#090d16" strokeWidth={0.7} />
      {/* Handguard & front sight */}
      <rect x={14.5} y={11.8} width={5} height={2.8} rx={0.5} fill="#1e293b" stroke="#090d16" strokeWidth={0.7} />
      <path d="M23.5 10v2" stroke="#cbd5e1" strokeWidth={1.3} />
      {/* Grip & iconic curved banana magazine */}
      <path d="M9.5 14.8l-1.5 4.2h2.2l1.2-4.2z" fill="#1e293b" stroke="#090d16" strokeWidth={0.8} />
      <path d="M13 14.8c.4 3.2 1.8 5.8 3.8 7.5l2.4-1.2c-1.8-1.5-2.8-3.8-3.1-6.3z" fill="#334155" stroke="#090d16" strokeWidth={0.9} />
    </g>
  </svg>
);

export const ElectricIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="boltGrad" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#e0f7fa" />
        <stop offset="45%" stopColor="#38bdf8" />
        <stop offset="100%" stopColor="#0284c7" />
      </linearGradient>
    </defs>
    <path
      d="M16.2 2.2L6.2 15.2h6.8L11.2 25.8l10.6-13.2h-6.8z"
      fill="url(#boltGrad)"
      stroke="#bae6fd"
      strokeWidth={1.1}
      strokeLinejoin="round"
    />
    <path d="M15.1 5.5l-5.5 7.5h4.2" stroke="#ffffff" strokeWidth={1.2} strokeLinecap="round" opacity={0.85} />
  </svg>
);

export const DamageIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="rocketBody" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="55%" stopColor="#cbd5e1" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>
    </defs>
    {/* Angled Silver & Red-Tipped Missile / Warhead */}
    <g transform="rotate(-42 14 14)">
      {/* Fins */}
      <path d="M4.5 11.5L1.8 8.2l5 1.3z" fill="#ef4444" stroke="#450a0a" strokeWidth={0.8} />
      <path d="M4.5 16.5L1.8 19.8l5-1.3z" fill="#ef4444" stroke="#450a0a" strokeWidth={0.8} />
      {/* Body */}
      <path d="M4.5 11h13.5c3.5 0 6.5 1.4 8 3-1.5 1.6-4.5 3-8 3H4.5z" fill="url(#rocketBody)" stroke="#1e293b" strokeWidth={1} />
      {/* Red nose cone */}
      <path d="M18.5 11.2c3.2.2 5.8 1.5 7.2 2.8-1.4 1.3-4 2.6-7.2 2.8z" fill="#ef4444" stroke="#7f1d1d" strokeWidth={0.8} />
      {/* Center window rivet */}
      <circle cx={13} cy={14} r={1.8} fill="#0ea5e9" stroke="#e0f2fe" strokeWidth={0.7} />
    </g>
  </svg>
);

export const RapidIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="bulletBrass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#b45309" />
        <stop offset="45%" stopColor="#fde047" />
        <stop offset="100%" stopColor="#ca8a04" />
      </linearGradient>
      <linearGradient id="bulletTip" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#92400e" />
        <stop offset="50%" stopColor="#fb923c" />
        <stop offset="100%" stopColor="#b45309" />
      </linearGradient>
    </defs>
    {[5.2, 10.7, 16.2, 21.7].map((x) => (
      <g key={x}>
        <path d={`M${x} 9.5Q${x + 1.9} 3.2 ${x + 3.8} 9.5z`} fill="url(#bulletTip)" stroke="#451a03" strokeWidth={0.6} />
        <rect x={x} y={9.5} width={3.8} height={12.5} rx={0.5} fill="url(#bulletBrass)" stroke="#451a03" strokeWidth={0.7} />
        <rect x={x - 0.3} y={22} width={4.4} height={2} rx={0.4} fill="#92400e" stroke="#451a03" strokeWidth={0.6} />
      </g>
    ))}
  </svg>
);

export const MagIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="magMetal" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#65a30d" />
        <stop offset="45%" stopColor="#4d7c0f" />
        <stop offset="100%" stopColor="#1a2e05" />
      </linearGradient>
    </defs>
    {/* Tactical olive-green & brass curved magazine */}
    <path
      d="M7.5 6.5h9.5l.8 7.5 3.6 7.5-7.8 3.2-4.6-8.4z"
      fill="url(#magMetal)"
      stroke="#0f1f04"
      strokeWidth={1.2}
      strokeLinejoin="round"
    />
    {/* Brass cartridges peeking at top & side slots */}
    <path d="M8.8 6.5V4.2h6.8v2.3" fill="#eab308" stroke="#713f12" strokeWidth={0.9} />
    <path d="M10.5 11.5h5.2M11.6 15.2h5.2M13.2 18.8h4.8" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
    <path d="M9.8 6.5l1.2 11.2" stroke="#bef264" strokeWidth={1} opacity={0.45} strokeLinecap="round" />
  </svg>
);

export const ReloadSpeedIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="kitWhite" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="70%" stopColor="#e2e8f0" />
        <stop offset="100%" stopColor="#94a3b8" />
      </linearGradient>
    </defs>
    {/* Handle */}
    <path d="M10.2 7.5V5.4a1.4 1.4 0 0 1 1.4-1.4h4.8a1.4 1.4 0 0 1 1.4 1.4v2.1" stroke="#cbd5e1" strokeWidth={2.2} strokeLinecap="round" />
    {/* White 3D Tactical Kit Box */}
    <rect x={3.8} y={7.5} width={20.4} height={15.5} rx={2.8} fill="url(#kitWhite)" stroke="#1e293b" strokeWidth={1.2} />
    <line x1={4.5} y1={11} x2={23.5} y2={11} stroke="#cbd5e1" strokeWidth={1} />
    {/* Crimson tactical cross */}
    <rect x={12.3} y={12.2} width={3.4} height={8.8} rx={0.7} fill="#ef4444" />
    <rect x={9.6} y={14.9} width={8.8} height={3.4} rx={0.7} fill="#ef4444" />
  </svg>
);

export const FloorIcon: React.FC = () => (
  <svg {...iconProps}>
    {/* Building structure with glowing windows + bold green '+' badge */}
    <rect x={3.5} y={7.5} width={15} height={17.5} rx={1.8} fill="#1e293b" stroke="#bae6fd" strokeWidth={1.6} />
    <rect x={6.5} y={10.5} width={3.6} height={3.8} rx={0.5} fill="#fde047" />
    <rect x={12} y={10.5} width={3.6} height={3.8} rx={0.5} fill="#fde047" />
    <rect x={6.5} y={16.2} width={3.6} height={3.8} rx={0.5} fill="#7dd3fc" />
    <rect x={12} y={16.2} width={3.6} height={3.8} rx={0.5} fill="#fde047" />
    <line x1={2} y1={25} x2={20} y2={25} stroke="#94a3b8" strokeWidth={2} strokeLinecap="round" />
    {/* Bold Green '+' Badge */}
    <path d="M21 3.2v8.6M16.7 7.5h8.6" stroke="#052e16" strokeWidth={4.5} strokeLinecap="round" />
    <path d="M21 3.2v8.6M16.7 7.5h8.6" stroke="#4ade80" strokeWidth={2.7} strokeLinecap="round" />
  </svg>
);

export const GrenadeIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <radialGradient id="fragBody" cx="38%" cy="35%" r="65%">
        <stop offset="0%" stopColor="#a3e635" />
        <stop offset="55%" stopColor="#4d7c0f" />
        <stop offset="100%" stopColor="#1a2e05" />
      </radialGradient>
    </defs>
    {/* Military Frag Grenade */}
    <g transform="rotate(-12 14 15)">
      <path d="M11.5 6.8h5v2.6h-5z" fill="#94a3b8" stroke="#1e293b" strokeWidth={0.9} />
      <path d="M14 4.2v2.6M15.8 5.2c3 0 4.5 2.5 4.2 6" stroke="#fde047" strokeWidth={2} strokeLinecap="round" />
      <circle cx={10.5} cy={5.6} r={2} fill="none" stroke="#fef08a" strokeWidth={1.3} />
      <ellipse cx={14} cy={16.2} rx={6.4} ry={7.4} fill="url(#fragBody)" stroke="#0f1f04" strokeWidth={1.2} />
      {/* Waffle segments */}
      <path d="M8.5 13.8h11M8 17h12M8.8 20h10.4M14 9.2v14M11 10v12.5M17 10v12.5" stroke="#1a2e05" strokeWidth={1} opacity={0.75} />
    </g>
  </svg>
);

export const ReloadIcon: React.FC = () => (
  <svg {...iconProps}>
    <defs>
      <linearGradient id="reloadGold" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fde047" />
        <stop offset="55%" stopColor="#fb923c" />
        <stop offset="100%" stopColor="#ea580c" />
      </linearGradient>
    </defs>
    {/* Bold orange-gold curved double reload arrows */}
    <path
      d="M21.8 12.2a8.2 8.2 0 0 0-14.6-3.8L5.2 10.6M5.2 4.8v5.8H11"
      stroke="#431407"
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.2 15.8a8.2 8.2 0 0 0 14.6 3.8l2-2.2M22.8 23.2v-5.8H17"
      stroke="#431407"
      strokeWidth={4.5}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M21.8 12.2a8.2 8.2 0 0 0-14.6-3.8L5.2 10.6M5.2 4.8v5.8H11"
      stroke="url(#reloadGold)"
      strokeWidth={2.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.2 15.8a8.2 8.2 0 0 0 14.6 3.8l2-2.2M22.8 23.2v-5.8H17"
      stroke="url(#reloadGold)"
      strokeWidth={2.7}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const SoundOnIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M4 10.5h4.5l5.5-5.5v18l-5.5-5.5H4z" fill="#e2e8f0" stroke="#fff" strokeWidth={1.4} strokeLinejoin="round" />
    <path d="M18 9.5q3.5 4.5 0 9M21.5 6.5q5.5 7.5 0 15" stroke="#4ade80" strokeWidth={2.2} strokeLinecap="round" />
  </svg>
);

export const SoundOffIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M4 10.5h4.5l5.5-5.5v18l-5.5-5.5H4z" fill="#94a3b8" stroke="#cbd5e1" strokeWidth={1.4} strokeLinejoin="round" />
    <path d="M18 10.5l6.5 6.5M24.5 10.5L18 17" stroke="#ef4444" strokeWidth={2.4} strokeLinecap="round" />
  </svg>
);

export const InfoIcon: React.FC = () => (
  <svg {...iconProps}>
    <circle cx={14} cy={14} r={10.5} fill="#0f172a" stroke="#38bdf8" strokeWidth={2} />
    <path d="M14 12.8v6.2M14 8.6v.2" stroke="#e0f2fe" strokeWidth={2.4} strokeLinecap="round" />
  </svg>
);

export const CloseIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M7 7l14 14M21 7L7 21" stroke="#ef4444" strokeWidth={2.6} strokeLinecap="round" />
  </svg>
);

export const BackIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M5 14h18M16 7l7 7-7 7" stroke="#38bdf8" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const InstallIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M14 4v13M8.5 11.5L14 17l5.5-5.5M5 19v2.2A1.8 1.8 0 0 0 6.8 23h14.4a1.8 1.8 0 0 0 1.8-1.8V19" stroke="#fbbf24" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const GoldCoinIcon: React.FC<{ size?: number }> = ({ size = 14 }) => (
  <svg
    viewBox="0 0 18 18"
    style={{ width: size, height: size }}
    className="inline-block flex-none pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)]"
  >
    <defs>
      <radialGradient id="coinGold" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#fef9c3" />
        <stop offset="45%" stopColor="#fbbf24" />
        <stop offset="100%" stopColor="#b45309" />
      </radialGradient>
    </defs>
    <circle cx={9} cy={9} r={8} fill="#78350f" />
    <circle cx={9} cy={9} r={7.2} fill="url(#coinGold)" />
    <circle cx={9} cy={9} r={5.1} fill="none" stroke="#92400e" strokeWidth={0.9} opacity={0.7} />
    <path d="M9 5.3l1.1 2.3 2.5.4-1.8 1.8.4 2.5L9 11.1l-2.2 1.2.4-2.5L5.4 8l2.5-.4z" fill="#fef08a" opacity={0.85} />
  </svg>
);
