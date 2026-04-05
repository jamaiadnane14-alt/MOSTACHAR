interface ScalesOfJusticeProps {
  size?: number;
  className?: string;
}

export default function ScalesOfJustice({ size = 80, className }: ScalesOfJusticeProps) {
  const id = `scales-grad-${size}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 90"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <defs>
        <linearGradient id={id} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%"   stopColor="#e4cf8e" />
          <stop offset="50%"  stopColor="#c9a84c" />
          <stop offset="100%" stopColor="#a88632" />
        </linearGradient>
      </defs>

      {/* Circle head / knob */}
      <circle cx="40" cy="10" r="7" fill={`url(#${id})`} />
      <circle cx="40" cy="10" r="3.5" fill="#f5ecce" opacity="0.8" />

      {/* Vertical pillar */}
      <rect x="38" y="16" width="4" height="38" rx="2" fill={`url(#${id})`} />

      {/* Base */}
      <rect x="14" y="80" width="52" height="5" rx="2.5" fill={`url(#${id})`} opacity="0.55" />

      {/* Leg connecting pillar to base */}
      <rect x="38.5" y="54" width="3" height="26" rx="1.5" fill={`url(#${id})`} opacity="0.7" />

      {/* Horizontal beam */}
      <line x1="8" y1="22" x2="72" y2="22" stroke={`url(#${id})`} strokeWidth="3" strokeLinecap="round" />

      {/* Left string */}
      <line x1="16" y1="22" x2="14" y2="44" stroke={`url(#${id})`} strokeWidth="1.5" strokeLinecap="round" />
      {/* Right string */}
      <line x1="64" y1="22" x2="66" y2="44" stroke={`url(#${id})`} strokeWidth="1.5" strokeLinecap="round" />

      {/* Left pan */}
      <path
        d="M2 44 Q14 52 26 44"
        stroke={`url(#${id})`} strokeWidth="2" fill={`url(#${id})`} fillOpacity="0.18" opacity="0.75"
      />
      <line x1="2" y1="44" x2="26" y2="44" stroke={`url(#${id})`} strokeWidth="1.5" opacity="0.75" />

      {/* Right pan */}
      <path
        d="M54 44 Q66 52 78 44"
        stroke={`url(#${id})`} strokeWidth="2" fill={`url(#${id})`} fillOpacity="0.18" opacity="0.75"
      />
      <line x1="54" y1="44" x2="78" y2="44" stroke={`url(#${id})`} strokeWidth="1.5" opacity="0.75" />
    </svg>
  );
}
