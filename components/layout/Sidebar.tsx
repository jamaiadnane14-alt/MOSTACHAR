'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';

// ── Icons ──────────────────────────────────────────────────────
function IconHistory() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>;
}
function IconBook() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>;
}
function IconGrid() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>;
}
function IconStar() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>;
}
function IconSettings() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
}
function IconClose() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>;
}

// ── Mandala logo mark ──────────────────────────────────────────
function MandalaLogo({ size = 38 }: { size?: number }) {
  const cx = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
      <circle cx={cx} cy={cx} r={cx - 1} stroke="#C9A84C" strokeWidth="1.2" strokeOpacity="0.55"/>
      <circle cx={cx} cy={cx} r={cx - 5} stroke="#C9A84C" strokeWidth="0.7" strokeOpacity="0.28"/>
      {[0,45,90,135,180,225,270,315].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const r = cx - 6;
        return <line key={i} x1={cx} y1={cx} x2={cx + r * Math.sin(a)} y2={cx - r * Math.cos(a)} stroke="#C9A84C" strokeWidth="0.9" strokeOpacity="0.50"/>;
      })}
      {[22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const r = cx - 9;
        return <circle key={i} cx={cx + r * Math.sin(a)} cy={cx - r * Math.cos(a)} r="1" fill="#C9A84C" fillOpacity="0.45"/>;
      })}
      <circle cx={cx} cy={cx} r="4.5" fill="#C9A84C" fillOpacity="0.85"/>
      <circle cx={cx} cy={cx} r="2.2" fill="#C9A84C"/>
    </svg>
  );
}

function IconUsers() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>;
}
function IconBarChart() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
}
function IconInbox() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/></svg>;
}

// ── Nav items ──────────────────────────────────────────────────
const NAV = [
  { href: '/history',   icon: <IconHistory />, label: 'Historique' },
  { href: '/laws',      icon: <IconBook />,    label: 'Bibliothèque juridique' },
  { href: '/dashboard', icon: <IconGrid />,    label: 'Tableau de bord' },
  { href: '/favorites', icon: <IconStar />,    label: 'Favoris' },
];

const NAV_ADMIN = [
  { href: '/admin/users',     icon: <IconUsers />,    label: 'Utilisateurs' },
  { href: '/admin/inbox',     icon: <IconInbox />,    label: 'Inbox avocat' },
  { href: '/admin/analytics', icon: <IconBarChart />, label: 'Analytiques' },
];

// ── Sidebar ────────────────────────────────────────────────────
interface SidebarProps {
  collapsed:     boolean;
  onCollapse:    () => void;
  mobileOpen:    boolean;
  onMobileClose: () => void;
  isMobile:      boolean;
}

function IconLogout() {
  return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>;
}

export default function Sidebar({ collapsed, onCollapse: _onCollapse, mobileOpen, onMobileClose, isMobile }: SidebarProps) {
  const path    = usePathname();
  const router  = useRouter();
  const { user, profile } = useAuth();

  const initials = profile?.full_name
    ? profile.full_name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    : user?.email?.slice(0, 2).toUpperCase() ?? 'U';

  const displayName  = profile?.full_name  || user?.email?.split('@')[0] || 'Utilisateur';
  const displayFirm  = profile?.business_context || profile?.firm_name || profile?.plan?.toUpperCase() || 'FREE';

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  const w = isMobile ? 240 : collapsed ? 64 : 240;
  const isIconOnly = !isMobile && collapsed;

  // Mobile: slides in/out. Desktop: always visible, just shrinks.
  const transform = isMobile
    ? (mobileOpen ? 'translateX(0)' : 'translateX(-100%)')
    : 'translateX(0)';

  return (
    <aside
      suppressHydrationWarning
      className="pattern-bg-midnight"
      style={{
        width: `${w}px`,
        height: '100vh',
        position: 'fixed',
        left: 0, top: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        background: 'rgba(13,27,62,0.97)',
        borderRight: '1px solid rgba(201,168,76,0.22)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        transform,
        transition: 'transform 0.28s ease, width 0.28s ease',
        overflow: 'hidden',
      }}
    >
      {/* ── Logo ── */}
      <div style={{
        padding: isIconOnly ? '18px 0' : '18px 16px',
        borderBottom: '1px solid rgba(201,168,76,0.10)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: isIconOnly ? 'center' : 'flex-start',
        gap: '11px',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', inset: 0,
          background: 'radial-gradient(ellipse at 30% 50%, rgba(201,168,76,0.05) 0%, transparent 70%)',
          pointerEvents: 'none',
        }}/>
        <MandalaLogo size={36} />
        {!isIconOnly && (
          <div>
            <div style={{ fontFamily: 'var(--font-arabic)', fontSize: '17px', fontWeight: 600, color: '#C9A84C', letterSpacing: '0.04em', lineHeight: 1.1, direction: 'rtl' }}>المستشار</div>
            <div style={{ fontSize: '8px', fontWeight: 600, color: 'rgba(201,168,76,0.75)', letterSpacing: '0.22em', marginTop: '2px' }}>Al Moustachaar</div>
          </div>
        )}

        {/* Mobile close button */}
        {isMobile && (
          <button
            onClick={onMobileClose}
            style={{
              marginLeft: 'auto', flexShrink: 0,
              width: 30, height: 30, borderRadius: 8,
              background: 'rgba(201,168,76,0.08)',
              border: '1px solid rgba(201,168,76,0.25)',
              color: 'rgba(201,168,76,0.90)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              cursor: 'pointer', padding: 0,
            }}
          >
            <IconClose />
          </button>
        )}
      </div>

      {/* Header border element */}
      <div className="header-border-element" />

      {/* ── New Chat CTA ── */}
      <div style={{ padding: isIconOnly ? '12px 8px 6px' : '12px 10px 6px' }}>
        <Link href="/chat" style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: isIconOnly ? 'center' : 'flex-start',
          gap: '10px',
          padding: isIconOnly ? '10px 0' : '10px 14px',
          borderRadius: '20px',
          background: 'linear-gradient(90deg, rgba(201,168,76,0.20) 0%, rgba(201,168,76,0.10) 100%)',
          border: '1px solid rgba(201,168,76,0.40)',
          textDecoration: 'none',
          transition: 'all 0.2s',
        }}>
          <div style={{
            width: 24, height: 24, borderRadius: 7,
            background: 'linear-gradient(135deg, #C9A84C, #A07830)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '17px', color: '#03071A', fontWeight: 700, flexShrink: 0, lineHeight: 1,
          }}>+</div>
          {!isIconOnly && (
            <span style={{ fontSize: '13px', fontWeight: 500, color: 'rgba(255,255,255,0.95)', fontFamily: 'var(--font-body)', whiteSpace: 'nowrap' }}>
              Nouveau chat
            </span>
          )}
        </Link>
      </div>

      {/* ── Nav ── */}
      <nav style={{
        flex: 1,
        padding: isIconOnly ? '4px 8px' : '4px 10px',
        display: 'flex', flexDirection: 'column', gap: '2px',
        overflowY: 'auto', overflowX: 'hidden',
      }}>
        {NAV.map((item) => {
          const active = path.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={isIconOnly ? item.label : undefined}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: isIconOnly ? 'center' : 'flex-start',
                gap: '11px',
                padding: isIconOnly ? '10px 0' : '9px 12px',
                borderRadius: '9px',
                textDecoration: 'none',
                transition: 'all 0.18s ease',
                background: active
                  ? 'linear-gradient(90deg, rgba(201,168,76,0.16) 0%, rgba(201,168,76,0.07) 100%)'
                  : 'rgba(255,255,255,0.02)',
                border: active ? '1px solid rgba(201,168,76,0.32)' : '1px solid transparent',
                color: active ? '#FAF0D0' : 'rgba(220,200,155,0.92)',
              }}
            >
              <div style={{
                width: 28, height: 28, borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                flexShrink: 0,
                color: active ? '#C9A84C' : 'rgba(220,200,155,0.80)',
              }}>
                {item.icon}
              </div>
              {!isIconOnly && (
                <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: active ? 500 : 400, whiteSpace: 'nowrap' }}>
                  {item.label}
                </span>
              )}
              {active && !isIconOnly && (
                <div style={{
                  marginLeft: 'auto', width: 5, height: 5, borderRadius: '50%',
                  background: '#C9A84C', boxShadow: '0 0 8px rgba(201,168,76,0.70)', flexShrink: 0,
                }}/>
              )}
            </Link>
          );
        })}

        {/* ── Admin section (only shown to admins) ── */}
        {profile?.role === 'admin' && (
          <>
            {!isIconOnly && (
              <div style={{ fontSize: '9.5px', fontWeight: 600, color: 'rgba(201,168,76,0.65)', letterSpacing: '0.14em', padding: '10px 12px 4px', marginTop: '4px' }}>
                ADMIN
              </div>
            )}
            {isIconOnly && <div style={{ margin: '6px 8px', height: '1px', background: 'rgba(201,168,76,0.10)' }} />}
            {NAV_ADMIN.map((item) => {
              const active = path.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={isIconOnly ? item.label : undefined}
                  style={{
                    display: 'flex', alignItems: 'center',
                    justifyContent: isIconOnly ? 'center' : 'flex-start',
                    gap: '11px',
                    padding: isIconOnly ? '10px 0' : '9px 12px',
                    borderRadius: '9px', textDecoration: 'none',
                    transition: 'all 0.18s ease',
                    background: active
                      ? 'linear-gradient(90deg, rgba(99,102,241,0.16) 0%, rgba(99,102,241,0.07) 100%)'
                      : 'rgba(255,255,255,0.02)',
                    border: active ? '1px solid rgba(99,102,241,0.32)' : '1px solid transparent',
                    color: active ? '#E0E7FF' : 'rgba(165,180,252,0.60)',
                  }}
                >
                  <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color: active ? '#818CF8' : 'rgba(165,180,252,0.45)' }}>
                    {item.icon}
                  </div>
                  {!isIconOnly && (
                    <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', fontWeight: active ? 500 : 400, whiteSpace: 'nowrap' }}>
                      {item.label}
                    </span>
                  )}
                  {active && !isIconOnly && (
                    <div style={{ marginLeft: 'auto', width: 5, height: 5, borderRadius: '50%', background: '#818CF8', boxShadow: '0 0 8px rgba(99,102,241,0.70)', flexShrink: 0 }}/>
                  )}
                </Link>
              );
            })}
          </>
        )}
      </nav>

      {/* Sub-header border */}
      <div className="sub-header-border" style={{ margin: '0 10px' }} />

      {/* ── Bottom ── */}
      <div style={{ padding: isIconOnly ? '8px 8px 10px' : '8px 10px 12px', display: 'flex', flexDirection: 'column', gap: '2px' }}>
        <Link href="/admin/upload"
          title={isIconOnly ? 'Paramètres' : undefined}
          style={{
            display: 'flex', alignItems: 'center',
            justifyContent: isIconOnly ? 'center' : 'flex-start',
            gap: '11px',
            padding: isIconOnly ? '10px 0' : '9px 12px',
            borderRadius: '9px', textDecoration: 'none',
            color: 'rgba(201,168,76,0.70)', border: '1px solid transparent',
            transition: 'all 0.18s',
          }}
          onMouseEnter={e => {
            (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.06)';
            (e.currentTarget as HTMLElement).style.color = 'rgba(201,168,76,0.80)';
          }}
          onMouseLeave={e => {
            (e.currentTarget as HTMLElement).style.background = 'transparent';
            (e.currentTarget as HTMLElement).style.color = 'rgba(201,168,76,0.70)';
          }}
        >
          <div style={{ width: 28, height: 28, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            <IconSettings />
          </div>
          {!isIconOnly && <span style={{ fontSize: '13px', fontFamily: 'var(--font-body)', whiteSpace: 'nowrap' }}>Paramètres</span>}
        </Link>

        {/* User card */}
        <div style={{
          display: 'flex', alignItems: 'center',
          justifyContent: isIconOnly ? 'center' : 'flex-start',
          gap: '10px',
          padding: isIconOnly ? '8px 0' : '8px 10px',
          borderRadius: '10px',
          background: 'rgba(201,168,76,0.05)',
          border: '1px solid rgba(201,168,76,0.12)',
          marginTop: '4px',
        }}>
          <div className="icon-frame-square" style={{ width: 30, height: 30, flexShrink: 0 }}>
            <span style={{ fontSize: '10px', color: '#C9A84C', fontWeight: 700 }}>{initials}</span>
          </div>
          {!isIconOnly && (
            <>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '12px', color: 'rgba(250,247,238,0.98)', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{displayName}</div>
                <div style={{ fontSize: '10px', color: 'rgba(201,168,76,0.80)', marginTop: '1px', letterSpacing: '0.04em' }}>{displayFirm}</div>
              </div>
              <button
                onClick={handleSignOut}
                title="Se déconnecter"
                style={{
                  flexShrink: 0, width: 26, height: 26, borderRadius: '7px', cursor: 'pointer',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  color: 'rgba(201,168,76,0.70)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  transition: 'all 0.15s', padding: 0,
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#EF4444'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.30)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(201,168,76,0.70)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.08)'; }}
              >
                <IconLogout />
              </button>
            </>
          )}
        </div>
      </div>

      {/* collapse chevron removed — burger button in AppShell handles this */}
    </aside>
  );
}
