// Avatar component — uses DiceBear API for cute cartoon avatars
// Named exports kept for backward compatibility with App.jsx loading screen

const PALETTES = {
  cyan:   { main: '#00e5ff', dark: '#009db3', light: '#80f2ff', bg: '#0d2a33' },
  purple: { main: '#b44aff', dark: '#7a2db3', light: '#d49aff', bg: '#1f0d33' },
  green:  { main: '#00ff88', dark: '#00b35e', light: '#80ffc4', bg: '#0d3322' },
  amber:  { main: '#ffb300', dark: '#b37d00', light: '#ffd980', bg: '#332a0d' },
  pink:   { main: '#ff44aa', dark: '#b32f77', light: '#ff99d4', bg: '#330d22' },
  blue:   { main: '#4488ff', dark: '#2f5fb3', light: '#99c4ff', bg: '#0d1a33' },
};

function hashColor(str) {
  const keys = Object.keys(PALETTES);
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return PALETTES[keys[Math.abs(h) % keys.length]];
}

// Cute robot face
function RobotAvatar({ color, size }) {
  const c = color;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {/* Body */}
      <rect x="8" y="12" width="24" height="20" rx="4" fill={c.dark} />
      <rect x="9" y="13" width="22" height="18" rx="3" fill={c.bg} />
      {/* Antenna */}
      <line x1="20" y1="6" x2="20" y2="12" stroke={c.main} strokeWidth="2" strokeLinecap="round" />
      <circle cx="20" cy="5" r="3" fill={c.main}>
        <animate attributeName="opacity" values="1;0.4;1" dur="2s" repeatCount="indefinite" />
      </circle>
      {/* Eyes */}
      <circle cx="14" cy="20" r="3" fill={c.main}>
        <animate attributeName="r" values="3;2.5;3" dur="3s" repeatCount="indefinite" />
      </circle>
      <circle cx="26" cy="20" r="3" fill={c.main}>
        <animate attributeName="r" values="3;2.5;3" dur="3s" repeatCount="indefinite" />
      </circle>
      {/* Mouth - smile */}
      <path d="M14 26 Q20 30 26 26" fill="none" stroke={c.main} strokeWidth="1.5" strokeLinecap="round" />
      {/* Cheeks */}
      <circle cx="10" cy="24" r="2" fill={c.main} opacity="0.2" />
      <circle cx="30" cy="24" r="2" fill={c.main} opacity="0.2" />
    </svg>
  );
}

// Cute cat face
function CatAvatar({ color, size }) {
  const c = color;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {/* Ears */}
      <polygon points="6,14 12,4 16,16" fill={c.dark} />
      <polygon points="34,14 28,4 24,16" fill={c.dark} />
      <polygon points="8,14 12,6 15,15" fill={c.main} opacity="0.3" />
      <polygon points="32,14 28,6 25,15" fill={c.main} opacity="0.3" />
      {/* Face */}
      <ellipse cx="20" cy="22" rx="14" ry="12" fill={c.dark} />
      <ellipse cx="20" cy="22" rx="13" ry="11" fill={c.bg} />
      {/* Eyes */}
      <ellipse cx="14" cy="20" rx="2.5" ry="3" fill={c.main} />
      <ellipse cx="26" cy="20" rx="2.5" ry="3" fill={c.main} />
      <circle cx="14" cy="19" r="1" fill="#fff" opacity="0.8" />
      <circle cx="26" cy="19" r="1" fill="#fff" opacity="0.8" />
      {/* Nose */}
      <ellipse cx="20" cy="24" rx="1.5" ry="1" fill={c.main} />
      {/* Whiskers */}
      <line x1="5" y1="23" x2="14" y2="24" stroke={c.main} strokeWidth="0.7" opacity="0.5" />
      <line x1="5" y1="26" x2="14" y2="25" stroke={c.main} strokeWidth="0.7" opacity="0.5" />
      <line x1="35" y1="23" x2="26" y2="24" stroke={c.main} strokeWidth="0.7" opacity="0.5" />
      <line x1="35" y1="26" x2="26" y2="25" stroke={c.main} strokeWidth="0.7" opacity="0.5" />
      {/* Mouth */}
      <path d="M17 26 Q20 28 23 26" fill="none" stroke={c.main} strokeWidth="0.8" />
    </svg>
  );
}

// Cute ghost
function GhostAvatar({ color, size }) {
  const c = color;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {/* Body */}
      <path d="M10 36 L10 18 A10 10 0 0 1 30 18 L30 36 L27 32 L24 36 L20 32 L16 36 L13 32 Z" fill={c.dark} />
      <path d="M11 35 L11 18 A9 9 0 0 1 29 18 L29 35 L26.5 31.5 L24 35 L20 31.5 L16 35 L13.5 31.5 Z" fill={c.bg} />
      {/* Eyes */}
      <circle cx="15" cy="20" r="3" fill={c.main} />
      <circle cx="25" cy="20" r="3" fill={c.main} />
      <circle cx="15.5" cy="19" r="1.2" fill="#fff" opacity="0.9" />
      <circle cx="25.5" cy="19" r="1.2" fill="#fff" opacity="0.9" />
      {/* Blush */}
      <circle cx="11" cy="24" r="2.5" fill={c.main} opacity="0.15" />
      <circle cx="29" cy="24" r="2.5" fill={c.main} opacity="0.15" />
      {/* Mouth */}
      <ellipse cx="20" cy="26" rx="2" ry="1.5" fill={c.main} opacity="0.6" />
      {/* Float animation */}
      <animateTransform attributeName="transform" type="translate" values="0,0;0,-2;0,0" dur="3s" repeatCount="indefinite" />
    </svg>
  );
}

// Cute lobster (OpenClaw mascot!)
function LobsterAvatar({ color, size }) {
  const c = color;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {/* Claws */}
      <ellipse cx="6" cy="18" rx="5" ry="4" fill={c.dark} />
      <ellipse cx="34" cy="18" rx="5" ry="4" fill={c.dark} />
      <line x1="10" y1="18" x2="14" y2="20" stroke={c.dark} strokeWidth="2.5" strokeLinecap="round" />
      <line x1="30" y1="18" x2="26" y2="20" stroke={c.dark} strokeWidth="2.5" strokeLinecap="round" />
      {/* Claw cuts */}
      <line x1="4" y1="15" x2="4" y2="21" stroke={c.bg} strokeWidth="1" />
      <line x1="36" y1="15" x2="36" y2="21" stroke={c.bg} strokeWidth="1" />
      {/* Body */}
      <ellipse cx="20" cy="24" rx="10" ry="10" fill={c.dark} />
      <ellipse cx="20" cy="24" rx="9" ry="9" fill={c.bg} />
      {/* Eyes on stalks */}
      <line x1="15" y1="14" x2="14" y2="10" stroke={c.dark} strokeWidth="2" strokeLinecap="round" />
      <line x1="25" y1="14" x2="26" y2="10" stroke={c.dark} strokeWidth="2" strokeLinecap="round" />
      <circle cx="14" cy="9" r="3" fill={c.dark} />
      <circle cx="26" cy="9" r="3" fill={c.dark} />
      <circle cx="14" cy="9" r="2" fill={c.main} />
      <circle cx="26" cy="9" r="2" fill={c.main} />
      <circle cx="14.5" cy="8.5" r="0.8" fill="#fff" opacity="0.9" />
      <circle cx="26.5" cy="8.5" r="0.8" fill="#fff" opacity="0.9" />
      {/* Smile */}
      <path d="M15 26 Q20 30 25 26" fill="none" stroke={c.main} strokeWidth="1.2" strokeLinecap="round" />
      {/* Cheeks */}
      <circle cx="13" cy="25" r="2" fill={c.main} opacity="0.15" />
      <circle cx="27" cy="25" r="2" fill={c.main} opacity="0.15" />
      {/* Legs */}
      <line x1="13" y1="32" x2="10" y2="36" stroke={c.dark} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="17" y1="33" x2="15" y2="37" stroke={c.dark} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="23" y1="33" x2="25" y2="37" stroke={c.dark} strokeWidth="1.5" strokeLinecap="round" />
      <line x1="27" y1="32" x2="30" y2="36" stroke={c.dark} strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

// Cute fox
function FoxAvatar({ color, size }) {
  const c = color;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40">
      {/* Ears */}
      <polygon points="6,16 14,2 18,18" fill={c.dark} />
      <polygon points="34,16 26,2 22,18" fill={c.dark} />
      <polygon points="9,16 14,5 16,17" fill={c.main} opacity="0.3" />
      <polygon points="31,16 26,5 24,17" fill={c.main} opacity="0.3" />
      {/* Face */}
      <ellipse cx="20" cy="24" rx="14" ry="12" fill={c.dark} />
      <ellipse cx="20" cy="24" rx="13" ry="11" fill={c.bg} />
      {/* White snout area */}
      <ellipse cx="20" cy="28" rx="7" ry="5" fill={c.dark} opacity="0.2" />
      {/* Eyes - sly fox eyes */}
      <path d="M11 20 L15 18 L17 21 Z" fill={c.main} />
      <path d="M29 20 L25 18 L23 21 Z" fill={c.main} />
      <circle cx="14" cy="19.5" r="0.8" fill="#fff" opacity="0.8" />
      <circle cx="26" cy="19.5" r="0.8" fill="#fff" opacity="0.8" />
      {/* Nose */}
      <circle cx="20" cy="25" r="1.5" fill={c.main} />
      {/* Mouth */}
      <path d="M17 27 Q20 30 23 27" fill="none" stroke={c.main} strokeWidth="0.8" />
      {/* Tail hint */}
      <path d="M34 30 Q38 24 36 18" fill="none" stroke={c.dark} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export default function Avatar({ agentId, emoji, name, size = 40 }) {
  const seed = name || agentId || 'default';
  const style = 'adventurer'; // cute cartoon people
  const url = `https://api.dicebear.com/9.x/${style}/svg?seed=${encodeURIComponent(seed)}&size=${size}&backgroundColor=transparent`;

  return (
    <img
      src={url}
      alt={seed}
      width={size}
      height={size}
      className="rounded-xl"
      style={{ imageRendering: 'auto' }}
    />
  );
}

// Export individual avatars for use elsewhere (LobsterAvatar and PALETTES used in App.jsx loading screen)
export { RobotAvatar, CatAvatar, GhostAvatar, LobsterAvatar, FoxAvatar, PALETTES };
