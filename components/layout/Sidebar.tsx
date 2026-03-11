'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV = [
  { href: '/chat',         icon: '◈', label: 'Assistant',  labelAr: 'المساعد'   },
  { href: '/dashboard',    icon: '◉', label: 'Dashboard',  labelAr: 'لوحة القيادة' },
  { href: '/laws',         icon: '◫', label: 'Sources',    labelAr: 'المصادر'   },
  { href: '/history',      icon: '◷', label: 'History',    labelAr: 'السجل'     },
  { href: '/admin/upload', icon: '⬆', label: 'Upload',     labelAr: 'رفع'       },
];

export default function Sidebar() {
  const path = usePathname();
  return (
    <aside
      style={{
        width: '72px',
        height: '100vh',
        position: 'fixed',
        left: 0, top: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        paddingTop: '24px',
        paddingBottom: '24px',
        background: 'rgba(255,255,255,0.80)',
        backdropFilter: 'blur(24px)',
        borderRight: '1px solid rgba(15,23,42,0.08)',
        gap: '8px',
      }}
    >
      {/* Logo mark */}
      <div style={{ marginBottom: '32px', textAlign: 'center' }}>
        <div style={{
          width: '40px', height: '40px',
          background: 'linear-gradient(135deg, #2563EB, #06B6D4)',
          borderRadius: '10px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '18px', fontFamily: 'var(--font-display)',
          color: '#fff',
          boxShadow: '0 4px 16px rgba(37,99,235,0.25)',
        }}>⚖</div>
      </div>

      {/* Nav items */}
      {NAV.map(item => {
        const active = path.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            title={item.label}
            style={{
              width: '48px', height: '48px',
              display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              borderRadius: '12px',
              textDecoration: 'none',
              transition: 'all 0.2s ease',
              background: active ? 'rgba(37,99,235,0.10)' : 'transparent',
              border: active ? '1px solid rgba(37,99,235,0.20)' : '1px solid transparent',
              color: active ? '#2563EB' : 'rgba(15,23,42,0.40)',
              fontSize: '20px',
              gap: '3px',
              boxShadow: active ? '0 0 16px rgba(37,99,235,0.08)' : 'none',
            }}
          >
            <span>{item.icon}</span>
            <span style={{ fontSize: '8px', fontFamily: 'var(--font-body)', fontWeight: 500, letterSpacing: '0.05em', opacity: 0.8 }}>
              {item.label.slice(0,4).toUpperCase()}
            </span>
          </Link>
        );
      })}

      {/* Bottom — admin badge */}
      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
        <div style={{
          fontSize: '8px', fontFamily: 'var(--font-mono)',
          letterSpacing: '0.15em', color: 'var(--accent)',
          background: 'var(--accent-dim)',
          border: '1px solid var(--accent-border)',
          borderRadius: '6px',
          padding: '3px 6px',
          fontWeight: 600,
        }}>ADMIN</div>
        <div style={{
          width: '36px', height: '36px',
          borderRadius: '50%',
          background: 'rgba(15,23,42,0.05)',
          border: '1px solid rgba(15,23,42,0.10)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '14px', color: 'rgba(15,23,42,0.45)',
          cursor: 'pointer',
        }}>⊙</div>
      </div>
    </aside>
  );
}
