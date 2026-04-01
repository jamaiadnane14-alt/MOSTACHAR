'use client';
import { useState, useEffect } from 'react';
import Sidebar from '@/components/layout/Sidebar';

// Burger icon — 3 lines that morph to X
function BurgerIcon({ isOpen }: { isOpen: boolean }) {
  const gold  = '#1D4ED8';
  const goldD = 'rgba(29,78,216,0.55)';
  return (
    <>
      <span style={{
        width: 17, height: 1.5, background: gold, borderRadius: 2, display: 'block',
        transform: isOpen ? 'translateY(5px) rotate(45deg)' : 'none',
        transition: 'transform 0.22s ease',
      }} />
      <span style={{
        width: 12, height: 1.5, background: goldD, borderRadius: 2, display: 'block',
        opacity: isOpen ? 0 : 1,
        transition: 'opacity 0.15s ease',
      }} />
      <span style={{
        width: 17, height: 1.5, background: gold, borderRadius: 2, display: 'block',
        transform: isOpen ? 'translateY(-5px) rotate(-45deg)' : 'none',
        transition: 'transform 0.22s ease',
      }} />
    </>
  );
}

export default function AppShell({ children }: { children: React.ReactNode }) {
  const [mounted,    setMounted]    = useState(false);
  const [collapsed,  setCollapsed]  = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile,   setIsMobile]   = useState(false);

  useEffect(() => {
    const check = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setMobileOpen(false);
    };
    setMounted(true);
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  const sidebarWidth = !mounted ? 240 : isMobile ? 0 : collapsed ? 64 : 240;

  // Burger click: mobile → toggle drawer, desktop → toggle collapse
  const handleBurger = () => {
    if (mounted && isMobile) setMobileOpen(o => !o);
    else setCollapsed(c => !c);
  };

  // Whether the burger shows "open" (X) state
  const burgerOpen = mounted && isMobile && mobileOpen;

  return (
    <div
      suppressHydrationWarning
      // CSS custom property lets the burger position itself relative to sidebar width
      style={{ '--sw': `${sidebarWidth}px`, display: 'flex', minHeight: '100vh', background: '#F8FAFF' } as React.CSSProperties}
    >
      {/* ── Layer 1: Moroccan zellij — electric-blue blueprint tint ── */}
      <div className="pattern-bg" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />

      {/* ── Layer 2: Futuristic orthogonal grid ── */}
      <div className="futuristic-grid" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />

      {/* ── Layer 3: Animated aurora glows ── */}
      <div className="aurora-glow" style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        background: [
          'radial-gradient(ellipse 70% 55% at 60% 0%,   rgba(201,168,76,0.06) 0%, transparent 65%)',
          'radial-gradient(ellipse 50% 45% at 10% 75%,  rgba(201,168,76,0.04) 0%, transparent 60%)',
          'radial-gradient(ellipse 40% 40% at 88% 85%,  rgba(201,168,76,0.03) 0%, transparent 55%)',
          'radial-gradient(ellipse 60% 35% at 50% 50%,  rgba(201,168,76,0.02) 0%, transparent 70%)',
        ].join(', '),
      }} />

      {/* ── Layer 4: Subtle edge fade ── */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        background: [
          'radial-gradient(ellipse at 0% 0%,   rgba(250,244,220,0.40) 0%, transparent 45%)',
          'radial-gradient(ellipse at 100% 0%,  rgba(250,244,220,0.28) 0%, transparent 40%)',
          'radial-gradient(ellipse at 50% 100%, rgba(250,244,220,0.20) 0%, transparent 50%)',
        ].join(', '),
      }} />

      {/* ── Mobile backdrop ── */}
      {mounted && mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 45,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(3px)',
            WebkitBackdropFilter: 'blur(3px)',
          }}
        />
      )}

      <Sidebar
        collapsed={collapsed}
        onCollapse={() => setCollapsed(c => !c)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        isMobile={mounted && isMobile}
      />

      {/* ── Burger — always visible on ALL devices ──
          Uses CSS var(--sw) so it tracks sidebar width on desktop.
          Media query overrides to left:14px on mobile.
          suppressHydrationWarning handles the SSR/client mismatch on --sw.  ── */}
      <button
        suppressHydrationWarning
        className="burger-btn"
        onClick={handleBurger}
        aria-label={burgerOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
      >
        <BurgerIcon isOpen={burgerOpen} />
      </button>

      <main
        suppressHydrationWarning
        style={{
          marginLeft: `${sidebarWidth}px`,
          flex: 1,
          position: 'relative',
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          transition: mounted ? 'margin-left 0.28s ease' : 'none',
        }}
      >
        {children}
      </main>
    </div>
  );
}
