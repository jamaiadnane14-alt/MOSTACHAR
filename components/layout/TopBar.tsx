'use client';
import { useState, useEffect } from 'react';
import { Plus, Clock, Inbox, Star } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ScalesOfJustice from '@/components/icons/ScalesOfJustice';
import { listAdminHandoffs } from '@/lib/case-management';

const INBOX_HREF = '/admin/inbox';

const GOLD_SHADOW = '0 0 6px rgba(201,168,76,1), 0 0 16px rgba(201,168,76,0.75), 0 0 32px rgba(201,168,76,0.45)';

const BASE_NAV = [
  { icon: <Plus  size={18} strokeWidth={1.8} />, label: 'Nouveau chat', href: '/chat' },
  { icon: <Clock size={18} strokeWidth={1.8} />, label: 'Historique',   href: '/history' },
  { icon: <Star  size={18} strokeWidth={1.8} />, label: 'Favoris',      href: '/favorites' },
];

/** Pulsing red dot */
function PulseDot() {
  return (
    <span style={{ position: 'relative', display: 'inline-flex' }}>
      <span style={{
        position: 'absolute', inset: 0, borderRadius: '50%',
        background: '#ef4444', opacity: 0.6,
        animation: 'ping 1.2s cubic-bezier(0,0,0.2,1) infinite',
      }} />
      <span style={{
        width: 8, height: 8, borderRadius: '50%', background: '#ef4444',
        display: 'block',
      }} />
    </span>
  );
}

/** Badge showing count (capped at 99) */
function Badge({ count }: { count: number }) {
  return (
    <span style={{
      minWidth: 18, height: 18, borderRadius: 9,
      background: '#ef4444', color: '#fff',
      fontSize: 10, fontWeight: 700, lineHeight: '18px',
      padding: '0 5px', textAlign: 'center',
      fontFamily: "'DM Sans', sans-serif",
    }}>
      {count > 99 ? '99+' : count}
    </span>
  );
}

const LS_KEY = 'inbox_last_seen';

function NavItems() {
  const pathname = usePathname();
  const [unread, setUnread] = useState(0);

  const computeUnread = (rows: { requested_at: string }[]) => {
    const raw = localStorage.getItem(LS_KEY);
    const lastSeen = raw ? new Date(raw) : null;
    return lastSeen
      ? rows.filter(r => new Date(r.requested_at) > lastSeen).length
      : rows.length;
  };

  const fetchCount = async () => {
    try {
      const rows = await listAdminHandoffs(['requested']);
      setUnread(computeUnread(rows));
    } catch {
      // silently ignore — no badge on error
    }
  };

  /* Poll every 5 s */
  useEffect(() => {
    let cancelled = false;
    const run = () => { if (!cancelled) fetchCount(); };
    run();
    const id = setInterval(run, 5000);
    return () => { cancelled = true; clearInterval(id); };
  }, []);

  /* Clear badge when already on the inbox page */
  useEffect(() => {
    if (pathname?.startsWith(INBOX_HREF)) {
      localStorage.setItem(LS_KEY, new Date().toISOString());
      setUnread(0);
    }
  }, [pathname]);

  const markSeen = () => {
    localStorage.setItem(LS_KEY, new Date().toISOString());
    setUnread(0);
  };

  return (
    <nav className="topbar-nav" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {/* Regular nav items */}
      {BASE_NAV.map((item) => {
        const active = pathname === item.href || (item.href !== '/chat' && pathname?.startsWith(item.href));
        return (
          <Link key={item.href} href={item.href} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 8,
            background: active ? 'rgba(201,168,76,0.12)' : 'transparent',
            color: active ? '#e4cf8e' : 'rgba(255,255,255,0.6)',
            fontSize: 13, fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
            textDecoration: 'none', transition: 'all 0.25s',
            borderBottom: active ? '1px solid rgba(201,168,76,0.4)' : '1px solid transparent',
            textShadow: GOLD_SHADOW,
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'rgba(255,255,255,0.08)'; el.style.color = 'rgba(255,255,255,0.9)'; }
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'transparent'; el.style.color = 'rgba(255,255,255,0.6)'; }
          }}
          >
            {item.icon}
            {item.label}
          </Link>
        );
      })}

      {/* Inbox — with live notification badge */}
      {(() => {
        const active = pathname?.startsWith(INBOX_HREF);
        return (
          <Link href={INBOX_HREF} onClick={markSeen} style={{
            display: 'flex', alignItems: 'center', gap: 7,
            padding: '8px 16px', borderRadius: 8,
            background: active ? 'rgba(201,168,76,0.12)' : 'transparent',
            color: active ? '#e4cf8e' : 'rgba(255,255,255,0.6)',
            fontSize: 13, fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
            textDecoration: 'none', transition: 'all 0.25s',
            borderBottom: active ? '1px solid rgba(201,168,76,0.4)' : '1px solid transparent',
            position: 'relative', textShadow: GOLD_SHADOW,
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'rgba(255,255,255,0.08)'; el.style.color = 'rgba(255,255,255,0.9)'; }
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'transparent'; el.style.color = 'rgba(255,255,255,0.6)'; }
          }}
          >
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <Inbox size={18} strokeWidth={1.8} />
              {unread > 0 && (
                <span style={{ position: 'absolute', top: -6, right: -8 }}>
                  {unread <= 9 ? <PulseDot /> : <Badge count={unread} />}
                </span>
              )}
            </span>
            Inbox
            {unread > 9 && <Badge count={unread} />}
          </Link>
        );
      })()}
    </nav>
  );
}

export default function TopBar() {
  return (
    <header
      style={{
        gridColumn: '1 / -1',
        gridRow: '1',
        height: 64,
        background: 'linear-gradient(135deg, #0f1a30 0%, #1a2744 60%, #253a5e 100%)',
        borderBottom: '1px solid rgba(201,168,76,0.3)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'relative',
        zIndex: 10,
        flexShrink: 0,
      }}
    >
      {/* Gold accent line at bottom */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 1,
        background: 'linear-gradient(90deg, transparent, #c9a84c, transparent)',
      }} />

      {/* ── Logo ── */}
      <Link href="/chat" style={{ display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer', textDecoration: 'none' }}>
        <ScalesOfJustice size={38} />
        <div>
          <div style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 18, fontWeight: 700, color: '#c9a84c',
            letterSpacing: '2px', lineHeight: 1.1,
            textShadow: GOLD_SHADOW,
          }}>
            AL MOUSTACHAAR
          </div>
          <div style={{
            fontFamily: "'Cormorant Garamond', serif",
            fontSize: 11, color: '#e4cf8e',
            letterSpacing: '4px', textTransform: 'uppercase',
            opacity: 0.8, lineHeight: 1,
            textShadow: GOLD_SHADOW,
          }}>
            المستشار القانوني
          </div>
        </div>
      </Link>

      {/* ── Center nav ── */}
      <NavItems />

      {/* ── User pill ── */}
      <button style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '6px 8px 6px 16px', borderRadius: 40,
        border: '1px solid rgba(201,168,76,0.25)',
        background: 'rgba(255,255,255,0.06)',
        cursor: 'pointer', transition: 'all 0.25s',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.borderColor = '#c9a84c';
        el.style.background = 'rgba(201,168,76,0.08)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.borderColor = 'rgba(201,168,76,0.25)';
        el.style.background = 'rgba(255,255,255,0.06)';
      }}
      >
        <span style={{
          fontSize: 13, color: '#e4cf8e', fontWeight: 500,
          fontFamily: "'DM Sans', sans-serif",
          textShadow: GOLD_SHADOW,
        }}>Admin</span>
        <div style={{
          width: 32, height: 32, borderRadius: '50%',
          background: 'linear-gradient(135deg, #c9a84c, #a88632)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 13, fontWeight: 700, color: '#0f1a30',
            textShadow: '0 0 6px rgba(201,168,76,1), 0 0 14px rgba(201,168,76,0.70)',
          }}>CJ</span>
        </div>
      </button>
    </header>
  );
}
