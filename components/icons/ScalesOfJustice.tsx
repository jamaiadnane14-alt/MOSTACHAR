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
      {/*
        The SVG viewBox is 6528 × 2724. The emblem occupies the leftmost ~2724px
        (a natural square). By setting height=100% and width=auto with left anchor,
        only the emblem square is visible — no explicit crop needed.
      */}
      <Image
        src="/images/app-logo.svg"
        alt="Al Moustachaar"
        fill
        sizes={`${size}px`}
        style={{
          objectFit: 'cover',
          objectPosition: 'left top',
          filter: shouldInvertToWhite ? 'brightness(0) invert(1)' : undefined,
        }}
      />
    </div>
  );
}
