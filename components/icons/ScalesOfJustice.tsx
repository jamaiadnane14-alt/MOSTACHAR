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
        flexShrink: 0,
      }}
    >
      {/*
        The SVG viewBox is 6528 × 2724. The emblem occupies the leftmost ~2724px
        (a natural square). By setting height=100% and width=auto with left anchor,
        only the emblem square is visible — no explicit crop needed.
      */}
      <img
        src="/images/app-logo.svg"
        alt="Al Moustachaar"
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          height: '100%',
          width: 'auto',
          display: 'block',
        }}
      />
    </div>
  );
}
