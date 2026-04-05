export default function MarbleBackground() {
  return (
    <>
      {/* Layer 1 — Base gradient */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
          background: 'linear-gradient(135deg, #f7f3ed 0%, #ece6dc 30%, #f4f0ea 50%, #e8e2d8 70%, #f2ede5 100%)',
        }}
      />

      {/* Layer 2 — Animated radial blobs */}
      <div
        className="marble-blobs"
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
          background: [
            'radial-gradient(ellipse 800px 400px at 20% 30%, rgba(212,204,192,0.5), transparent 70%)',
            'radial-gradient(ellipse 600px 500px at 70% 60%, rgba(212,204,192,0.4), transparent 70%)',
            'radial-gradient(ellipse 400px 300px at 50% 80%, rgba(201,168,76,0.06), transparent 60%)',
          ].join(', '),
        }}
      />

      {/* Layer 3 — Noise texture */}
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', opacity: 0.015,
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='300' height='300'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='300' height='300' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          backgroundRepeat: 'repeat',
        }}
      />

      {/* Layer 4 — Marble veins SVG */}
      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="none"
        style={{
          position: 'fixed', inset: 0, width: '100%', height: '100%',
          zIndex: 0, pointerEvents: 'none', opacity: 0.12,
        }}
      >
        <path d="M0 200 Q 200 180, 400 220 T 800 200 T 1200 240 T 1440 200"   stroke="#c4baa8" strokeWidth="1.2" fill="none" />
        <path d="M0 400 Q 300 370, 600 410 T 1000 380 T 1440 420"              stroke="#c4baa8" strokeWidth="0.8" fill="none" />
        <path d="M0 600 Q 250 580, 500 620 T 900 590 T 1440 630"               stroke="#c4baa8" strokeWidth="1"   fill="none" />
        <path d="M200 0 Q 220 200, 180 400 T 250 700 T 200 900"                stroke="#c4baa8" strokeWidth="0.6" fill="none" />
        <path d="M700 0 Q 680 300, 730 500 T 690 900"                          stroke="#c4baa8" strokeWidth="0.9" fill="none" />
        <path d="M1100 0 Q 1120 250, 1080 500 T 1130 900"                      stroke="#c4baa8" strokeWidth="0.7" fill="none" />
        <path d="M0 100 Q 360 130, 720 90 T 1440 120"                          stroke="#d4c8af" strokeWidth="0.5" fill="none" />
        <path d="M0 700 Q 400 680, 800 720 T 1440 690"                         stroke="#d4c8af" strokeWidth="0.6" fill="none" />
      </svg>
    </>
  );
}
