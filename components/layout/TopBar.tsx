'use client';
import Link from 'next/link';
import Image from 'next/image';

interface TopBarProps {
  leftContent?: React.ReactNode;
  centerContent?: React.ReactNode;
  rightContent?: React.ReactNode;
  hideLogo?: boolean;
}

export default function TopBar({ leftContent, centerContent, rightContent, hideLogo = false }: TopBarProps) {
  return (
    <header
      className="topbar-header"
      style={{
        gridColumn: '1 / -1',
        gridRow: '1',
        height: 64,
        background: 'rgba(255, 255, 255, 0.65)',
        backdropFilter: 'blur(24px) saturate(160%)',
        WebkitBackdropFilter: 'blur(24px) saturate(160%)',
        borderBottom: '1px solid rgba(201, 168, 76, 0.2)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'relative',
        zIndex: 10,
        flexShrink: 0,
        boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
      }}
    >
      {/* Subtle gold accent line at bottom */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.35), transparent)',
      }} />

      {/* ── Left side (Logo + optional content) ── */}
      <div className="topbar-left" style={{ display: 'flex', alignItems: 'center', gap: 20, flexShrink: 0 }}>
        {!hideLogo && (
          <Link href="/" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
            <Image
              src="/images/app-logo.svg"
              alt="Al Moustachaar"
              width={6528}
              height={2724}
              priority
              style={{ height: 54, width: 'auto', display: 'block', filter: 'brightness(0.2)' }}
            />
          </Link>
        )}
        {leftContent}
      </div>

      {/* ── Center nav ── */}
      <div className="topbar-center" style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        {centerContent}
      </div>

      {/* ── Right side ── */}
      <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        {rightContent}
      </div>
    </header>
  );
}

