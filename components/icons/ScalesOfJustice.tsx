import Image from 'next/image';

interface ScalesOfJusticeProps {
  size?: number;
  className?: string;
}

export default function ScalesOfJustice({ size = 80, className }: ScalesOfJusticeProps) {
  return (
    <div
      className={className}
      style={{
        width: size,
        height: size,
        borderRadius: Math.max(10, Math.round(size * 0.24)),
        overflow: 'hidden',
        position: 'relative',
        boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
        border: '1px solid rgba(201,168,76,0.28)',
        background: 'rgba(255,255,255,0.6)',
      }}
    >
      <Image
        src="/images/app-logo.png"
        alt="Al Moustachaar"
        fill
        sizes={`${size}px`}
        style={{ objectFit: 'cover', objectPosition: 'left center' }}
      />
    </div>
  );
}
