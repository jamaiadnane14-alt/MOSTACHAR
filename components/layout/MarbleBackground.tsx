export default function MarbleBackground() {
  return (
    <>
      {/* Layer 1 — Deep space base gradient */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
          background: 'linear-gradient(135deg, #080c14 0%, #0a0f1e 40%, #080c14 70%, #050810 100%)',
        }}
      />

      {/* Layer 2 — Atmospheric blue orb (top-left focal glow) */}
      <div
        style={{
          position: 'fixed', zIndex: 0, pointerEvents: 'none',
          top: '-10%', left: '-5%',
          width: '55vw', height: '55vh',
          background: 'radial-gradient(ellipse at center, rgba(201,168,76,0.12) 0%, rgba(201,168,76,0.04) 45%, transparent 70%)',
          filter: 'blur(60px)',
        }}
      />

      {/* Layer 3 — Secondary deep purple orb (bottom-right) */}
      <div
        style={{
          position: 'fixed', zIndex: 0, pointerEvents: 'none',
          bottom: '-15%', right: '-10%',
          width: '50vw', height: '60vh',
          background: 'radial-gradient(ellipse at center, rgba(79,70,229,0.08) 0%, rgba(79,70,229,0.03) 40%, transparent 65%)',
          filter: 'blur(80px)',
        }}
      />

      {/* Layer 4 — Gold atmospheric hint (center, very subtle — brand accent) */}
      <div
        style={{
          position: 'fixed', zIndex: 0, pointerEvents: 'none',
          top: '35%', left: '35%',
          width: '30vw', height: '30vh',
          background: 'radial-gradient(ellipse at center, rgba(201,168,76,0.04) 0%, transparent 60%)',
          filter: 'blur(40px)',
        }}
      />

      {/* Layer 5 — Noise texture for depth */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.025,
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
        }}
      />

      {/* Layer 6 — Subtle star-field dots */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        style={{
          position: 'fixed', inset: 0, width: '100%', height: '100%',
          zIndex: 0, pointerEvents: 'none', opacity: 0.35,
        }}
      >
        <circle cx="120"  cy="80"  r="0.8" fill="white" />
        <circle cx="340"  cy="150" r="0.6" fill="white" />
        <circle cx="580"  cy="60"  r="1.0" fill="white" />
        <circle cx="820"  cy="200" r="0.7" fill="white" />
        <circle cx="1100" cy="90"  r="0.9" fill="white" />
        <circle cx="1300" cy="170" r="0.6" fill="white" />
        <circle cx="200"  cy="350" r="0.5" fill="white" />
        <circle cx="450"  cy="420" r="0.8" fill="white" />
        <circle cx="700"  cy="300" r="0.6" fill="white" />
        <circle cx="950"  cy="450" r="0.7" fill="white" />
        <circle cx="1200" cy="380" r="0.5" fill="white" />
        <circle cx="1380" cy="320" r="0.8" fill="white" />
        <circle cx="80"   cy="600" r="0.6" fill="white" />
        <circle cx="320"  cy="680" r="0.9" fill="white" />
        <circle cx="600"  cy="550" r="0.5" fill="white" />
        <circle cx="860"  cy="720" r="0.7" fill="white" />
        <circle cx="1050" cy="640" r="0.8" fill="white" />
        <circle cx="1340" cy="580" r="0.6" fill="white" />
        <circle cx="160"  cy="820" r="0.5" fill="white" />
        <circle cx="480"  cy="860" r="0.7" fill="white" />
        <circle cx="740"  cy="800" r="0.6" fill="white" />
        <circle cx="1000" cy="850" r="0.9" fill="white" />
        <circle cx="1250" cy="780" r="0.5" fill="white" />
      </svg>
    </>
  );
}
