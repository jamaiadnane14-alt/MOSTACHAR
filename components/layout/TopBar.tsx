'use client';
import { useState, useEffect } from 'react';
import { Plus, Clock, Inbox, Bot } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { listAdminHandoffs } from '@/lib/case-management';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import { useTranslation } from 'react-i18next';

const INBOX_HREF = '/admin/inbox';

const GOLD_SHADOW = '0 0 6px rgba(201,168,76,1), 0 0 16px rgba(201,168,76,0.75), 0 0 32px rgba(201,168,76,0.45)';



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
  const { t } = useTranslation();
  const [unread, setUnread] = useState(0);
  const isInboxRoute = !!pathname?.startsWith(INBOX_HREF);
  const visibleUnread = isInboxRoute ? 0 : unread;

  const BASE_NAV = [
    { icon: <Plus  size={18} strokeWidth={1.8} />, label: t('nav.newChat', 'Nouveau chat'), href: '/chat' },
    { icon: <Clock size={18} strokeWidth={1.8} />, label: t('nav.history', 'Historique'),   href: '/history' },
  ];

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
    if (isInboxRoute) {
      localStorage.setItem(LS_KEY, new Date().toISOString());
    }
  }, [isInboxRoute]);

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
            background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
            color: active ? '#e4cf8e' : 'rgba(255,255,255,0.85)',
            fontSize: 13, fontFamily: "'Inter', sans-serif", fontWeight: 500,
            textDecoration: 'none', transition: 'all 0.25s',
            border: active ? '1px solid rgba(255,255,255,0.12)' : '1px solid transparent',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'rgba(255,255,255,0.06)'; el.style.color = 'rgba(255,255,255,0.85)'; }
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'transparent'; el.style.color = 'rgba(255,255,255,0.85)'; }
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
            background: active ? 'rgba(255,255,255,0.08)' : 'transparent',
            color: active ? '#e4cf8e' : 'rgba(255,255,255,0.85)',
            fontSize: 13, fontFamily: "'Inter', sans-serif", fontWeight: 500,
            textDecoration: 'none', transition: 'all 0.25s',
            border: active ? '1px solid rgba(255,255,255,0.12)' : '1px solid transparent',
            position: 'relative',
          }}
          onMouseEnter={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'rgba(255,255,255,0.06)'; el.style.color = 'rgba(255,255,255,0.85)'; }
          }}
          onMouseLeave={e => {
            const el = e.currentTarget as HTMLAnchorElement;
            if (!active) { el.style.background = 'transparent'; el.style.color = 'rgba(255,255,255,0.85)'; }
          }}
          >
            <span style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
              <Inbox size={18} strokeWidth={1.8} />
              {visibleUnread > 0 && (
                <span style={{ position: 'absolute', top: -6, right: -8 }}>
                  {visibleUnread <= 9 ? <PulseDot /> : <Badge count={visibleUnread} />}
                </span>
              )}
            </span>
            {t('nav.inbox', 'Inbox')}
            {visibleUnread > 9 && <Badge count={visibleUnread} />}
          </Link>
        );
      })()}
    </nav>
  );
}

function AssistantBtn() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const active = !!pathname?.startsWith('/admin/assistant');

  return (
    <Link
      href="/admin/assistant"
      title={t('nav.assistant', 'Assistant interne')}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '7px 14px', borderRadius: 8,
        border: `1px solid ${active ? 'rgba(201,168,76,0.50)' : 'rgba(255,255,255,0.10)'}`,
        background: active ? 'rgba(201,168,76,0.18)' : 'rgba(255,255,255,0.05)',
        color: active ? '#e4cf8e' : 'rgba(255,255,255,0.75)',
        fontSize: 13, fontFamily: "'Inter', sans-serif", fontWeight: 500,
        textDecoration: 'none', transition: 'all 0.25s',
        boxShadow: active ? '0 0 16px rgba(201,168,76,0.20)' : 'none',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLAnchorElement;
        el.style.background = 'rgba(201,168,76,0.15)';
        el.style.color = '#e4cf8e';
        el.style.borderColor = 'rgba(201,168,76,0.40)';
        el.style.boxShadow = '0 0 16px rgba(201,168,76,0.18)';
      }}
      onMouseLeave={(e) => {
        if (!active) {
          const el = e.currentTarget as HTMLAnchorElement;
          el.style.background = 'rgba(255,255,255,0.05)';
          el.style.color = 'rgba(255,255,255,0.75)';
          el.style.borderColor = 'rgba(255,255,255,0.10)';
          el.style.boxShadow = 'none';
        }
      }}
    >
      <Bot size={15} strokeWidth={1.8} />
      {t('nav.assistant', 'Assistant')}
    </Link>
  );
}

function RemindersBtn() {
  const pathname = usePathname();
  const { t } = useTranslation();
  const active = !!pathname?.startsWith('/admin/reminders');

  return (
    <Link
      href="/admin/reminders"
      title={t('nav.reminders', 'Gestion des rappels')}
      style={{
        display: 'flex', alignItems: 'center', gap: 6,
        padding: '7px 14px', borderRadius: 8,
        border: `1px solid ${active ? 'rgba(201,168,76,0.40)' : 'rgba(255,255,255,0.10)'}`,
        background: active ? 'rgba(201,168,76,0.12)' : 'rgba(255,255,255,0.05)',
        color: active ? '#e4cf8e' : 'rgba(255,255,255,0.75)',
        fontSize: 13, fontFamily: "'Inter', sans-serif", fontWeight: 500,
        textDecoration: 'none', transition: 'all 0.25s',
        boxShadow: active ? '0 0 16px rgba(201,168,76,0.12)' : 'none',
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLAnchorElement;
        el.style.background = 'rgba(201,168,76,0.10)';
        el.style.color = '#e4cf8e';
        el.style.borderColor = 'rgba(201,168,76,0.35)';
      }}
      onMouseLeave={(e) => {
        if (!active) {
          const el = e.currentTarget as HTMLAnchorElement;
          el.style.background = 'rgba(255,255,255,0.05)';
          el.style.color = 'rgba(255,255,255,0.75)';
          el.style.borderColor = 'rgba(255,255,255,0.10)';
          el.style.boxShadow = 'none';
        }
      }}
    >
      <Clock size={15} strokeWidth={1.8} />
      {t('nav.reminders', 'Rappels')}
    </Link>
  );
}

function UserPill() {
  const router = useRouter();
  const { profile } = useAuth();
  const { t } = useTranslation();

  const displayName = profile?.full_name?.trim() || profile?.email || 'Admin';
  const initials = displayName
    .split(' ')
    .map((w: string) => w[0]?.toUpperCase() ?? '')
    .slice(0, 2)
    .join('');

  const handleSignOut = async () => {
    await signOut();
    router.push('/login');
  };

  return (
    <button
      onClick={handleSignOut}
      title={t('nav.logout', 'Se déconnecter')}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '6px 8px 6px 16px', borderRadius: 40,
        border: '1px solid rgba(255,255,255,0.10)',
        background: 'rgba(255,255,255,0.05)',
        cursor: 'pointer', transition: 'all 0.25s',
        backdropFilter: 'blur(12px)',
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.borderColor = 'rgba(255,255,255,0.20)';
        el.style.background = 'rgba(255,255,255,0.08)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.borderColor = 'rgba(255,255,255,0.10)';
        el.style.background = 'rgba(255,255,255,0.05)';
      }}
    >
      <span style={{
        fontSize: 13, color: 'rgba(255,255,255,0.80)', fontWeight: 500,
        fontFamily: "'Inter', sans-serif",
        maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
      }}>
        {displayName}
      </span>
      <div style={{
        width: 32, height: 32, borderRadius: '50%',
        background: 'linear-gradient(135deg, #c9a84c, #a88632)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <span style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: 13, fontWeight: 700, color: '#080c14',
        }}>
          {initials || 'A'}
        </span>
      </div>
    </button>
  );
}

export default function TopBar() {
  return (
    <header
      style={{
        gridColumn: '1 / -1',
        gridRow: '1',
        height: 64,
        background: 'rgba(12,22,40,0.75)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 28px',
        position: 'relative',
        zIndex: 10,
        flexShrink: 0,
      }}
    >
      {/* Subtle gold accent line at bottom */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0, height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(201,168,76,0.35), transparent)',
      }} />

      {/* ── Logo ── */}
      <Link href="/chat" style={{ display: 'flex', alignItems: 'center', textDecoration: 'none', flexShrink: 0 }}>
        <img
          src="/images/app-logo.svg"
          alt="Al Moustachaar"
          style={{ height: 54, width: 'auto', display: 'block' }}
        />
      </Link>

      {/* ── Center nav ── */}
      <NavItems />

      {/* ── Right side ── */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <AssistantBtn />
        <RemindersBtn />
        <UserPill />
      </div>
    </header>
  );
}
