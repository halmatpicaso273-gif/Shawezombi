import React from 'react';

const iconProps: React.SVGProps<SVGSVGElement> = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: '#fff',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  className: 'w-[26px] h-[26px] flex-none pointer-events-none',
};

export const PauseIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M8 5v14M16 5v14" stroke="#ffd740" strokeWidth={4} />
  </svg>
);

export const PlayIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M7 4l13 8-13 8z" fill="#fff" />
  </svg>
);

export const GearIcon: React.FC = () => (
  <svg {...iconProps}>
    <circle cx={12} cy={12} r={6} />
    <circle cx={12} cy={12} r={2} />
    <path d="M12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3" />
  </svg>
);

export const DamageIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M4 15V9h7q5 0 6 3-1 3-6 3z" fill="#ffd54f" stroke="#ffd54f" />
    <path d="M19 7l3-3M20 12h3M19 17l3 3" stroke="#ff5252" />
  </svg>
);

export const RapidIcon: React.FC = () => (
  <svg {...iconProps}>
    <g fill="#ffb74d" stroke="#ffb74d">
      <path d="M9 3h7q4 0 5 2-1 2-5 2H9zM5 10h7q4 0 5 2-1 2-5 2H5zM9 17h7q4 0 5 2-1 2-5 2H9z" />
    </g>
    <path d="M2 5h3M1 19h4" />
  </svg>
);

export const MagIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M7 3h9l1 8 3 9-9 2-3-9z" fill="#78909c" />
    <path d="M9 3V1h5v2M10 8h5M11 12h5M13 16h4" stroke="#ffd740" />
  </svg>
);

export const ReloadSpeedIcon: React.FC = () => (
  <svg {...iconProps}>
    <circle cx={12} cy={14} r={8} stroke="#69f0ae" />
    <path d="M9 2h6M12 2v4M19 6l2 2" />
    <path d="M13 9l-4 6h6l-4 5" stroke="#ffd740" />
  </svg>
);

export const FloorIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M3 22V7h11v15M1 22h16" stroke="#8ed8ff" />
    <path d="M6 11h1M10 11h1M6 15h1M10 15h1M8 22v-3" />
    <path d="M19 2v8M15 6h8" stroke="#69f0ae" />
  </svg>
);

export const ReloadIcon: React.FC = () => (
  <svg {...iconProps}>
    <path
      d="M20 11a8 8 0 0 0-14-4L4 9M4 4v5h5M4 13a8 8 0 0 0 14 4l2-2M20 20v-5h-5"
      stroke="#ea80fc"
    />
    <path d="M10 15v-4q2-4 4 0v4z" fill="#ffd740" stroke="#ffd740" />
  </svg>
);

export const SoundOnIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M3 9h4l5-5v16l-5-5H3z" fill="#fff" />
    <path d="M16 8q3 4 0 8M19 5q5 7 0 14" stroke="#69f0ae" />
  </svg>
);

export const SoundOffIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M3 9h4l5-5v16l-5-5H3z" fill="#fff" />
    <path d="M16 9l6 6M22 9l-6 6" stroke="#ff5252" />
  </svg>
);

export const InfoIcon: React.FC = () => (
  <svg {...iconProps}>
    <circle cx={12} cy={12} r={10} stroke="#8ed8ff" />
    <path d="M12 11v6M12 7v.1" />
  </svg>
);

export const CloseIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M5 5l14 14M19 5L5 19" stroke="#ff5252" />
  </svg>
);

export const BackIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M4 12h16M14 6l6 6-6 6" />
  </svg>
);

export const InstallIcon: React.FC = () => (
  <svg {...iconProps}>
    <path d="M12 3v12M7 10l5 5 5-5M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" stroke="#ffd740" />
  </svg>
);

export const GrenadeIcon: React.FC = () => (
  <svg {...iconProps}>
    <ellipse cx={12} cy={14} rx={6} ry={7} fill="#558b2f" stroke="#c5e1a5" />
    <path d="M9 7h6M12 4v3M15 5l3-2" stroke="#ffd740" />
    <path d="M8 12h8M8 16h8M12 8v12" stroke="#33691e" strokeWidth={1.5} />
  </svg>
);
