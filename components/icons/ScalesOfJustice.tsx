import Image from 'next/image';

interface ScalesOfJusticeProps {
  size?: number;
  className?: string;
  color?: string;
}

export default function ScalesOfJustice({ size = 80, className, color }: ScalesOfJusticeProps) {
  const shouldInvertToWhite = color === '#fff' || color === '#ffffff' || color === 'white';

  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(10, Math.round(size * 0.24)),
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      <Image
        src="/images/logo.png"
        alt="Bureau de Avocat Jamai"
        fill
        sizes={`${size}px`}
        style={{
          objectFit: 'contain',
          objectPosition: 'center',
          filter: shouldInvertToWhite ? 'brightness(0) invert(1)' : undefined,
        }}
      />
    </div>
  );
}
