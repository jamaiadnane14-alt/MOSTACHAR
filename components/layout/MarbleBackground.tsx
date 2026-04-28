export default function MarbleBackground() {
  return (
    <>
      {/* Layer 1 — Soft Marble/Parchment Base */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
          background: 'linear-gradient(135deg, #f8f9fa 0%, #f1f3f5 50%, #e9ecef 100%)',
        }}
      />

      {/* Layer 2 — Subtle Moroccan Pattern Overlay (Zellige) */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
          opacity: 0.04,
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0l30 30-30 30-30-30z' fill='%231e3a8a' fill-opacity='0.4' fill-rule='evenodd'/%3E%3C/svg%3E")`,
          backgroundSize: '40px 40px',
        }}
      />

      {/* Layer 3 — Soft Gold Glow (Legal Authority) */}
      <div
        style={{
          position: 'fixed', zIndex: 0, pointerEvents: 'none',
          top: '-10%', right: '-5%',
          width: '50vw', height: '50vh',
          background: 'radial-gradient(circle at center, rgba(201,168,76,0.12) 0%, rgba(201,168,76,0.02) 50%, transparent 80%)',
          filter: 'blur(100px)',
        }}
      />

      {/* Layer 4 — Fresh Blue Accent Glow */}
      <div
        style={{
          position: 'fixed', zIndex: 0, pointerEvents: 'none',
          bottom: '-10%', left: '-5%',
          width: '40vw', height: '40vh',
          background: 'radial-gradient(circle at center, rgba(59,130,246,0.06) 0%, transparent 70%)',
          filter: 'blur(120px)',
        }}
      />

      {/* Layer 5 — Paper/Marble Texture */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.05,
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='400' height='400'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='400' height='400' filter='url(%23noise)'/%3E%3C/svg%3E")`,
        }}
      />
    </>
  );
}


