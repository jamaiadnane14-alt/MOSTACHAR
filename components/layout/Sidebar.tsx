'use client';
import { MessageSquare, Search, FileText, Grid2x2, BarChart2, Users, Settings, Bot } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const TOP_ITEMS = [
  { icon: <MessageSquare size={22} strokeWidth={1.8} />, href: '/chat',      label: 'Chat' },
  { icon: <Search        size={22} strokeWidth={1.8} />, href: '/search',    label: 'Recherche' },
  { icon: <FileText      size={22} strokeWidth={1.8} />, href: '/laws',      label: 'Documents' },
  { icon: <Grid2x2       size={22} strokeWidth={1.8} />, href: '/dashboard',       label: 'Tableau de bord' },
  { icon: <Users         size={22} strokeWidth={1.8} />, href: '/admin/users',     label: 'Utilisateurs' },
  { icon: <BarChart2     size={22} strokeWidth={1.8} />, href: '/admin/analytics', label: 'Analytiques' },
  { icon: <Bot           size={22} strokeWidth={1.8} />, href: '/admin/assistant', label: 'Assistant' },
];

const BOTTOM_ITEMS = [
  { icon: <Settings size={22} strokeWidth={1.8} />, href: '/settings', label: 'Paramètres' },
];

function SidebarBtn({
  icon, href, label, active,
}: {
  icon: React.ReactNode; href: string; label: string; active: boolean;
}) {
  return (
    <Link href={href} title={label} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Gold active bar on left edge */}
      {active && (
        <span style={{
          position: 'absolute', left: -1, top: '50%', transform: 'translateY(-50%)',
          width: 3, height: 22, borderRadius: '0 4px 4px 0', background: '#c9a84c',
        }} />
      )}
      <div
        style={{
          width: 46, height: 46, borderRadius: 14,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: active ? 'rgba(201,168,76,0.15)' : 'transparent',
          color: active ? '#c9a84c' : 'rgba(255,255,255,0.4)',
          transition: 'all 0.25s', cursor: 'pointer',
        }}
        onMouseEnter={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'rgba(201,168,76,0.1)';
            el.style.color = '#e4cf8e';
          }
        }}
        onMouseLeave={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'transparent';
            el.style.color = 'rgba(255,255,255,0.4)';
          }
        }}
      >
        {icon}
      </div>
    </Link>
  );
}

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <aside
      style={{
        gridColumn: '1', gridRow: '2',
        width: 72, height: '100%',
        background: 'linear-gradient(180deg, #0f1a30 0%, #1a2744 100%)',
        borderRight: '1px solid rgba(201,168,76,0.15)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', paddingTop: 18, gap: 8,
        position: 'relative', zIndex: 5, flexShrink: 0,
      }}
      className="app-sidebar"
    >
      {TOP_ITEMS.map(item => (
        <SidebarBtn key={item.href} {...item} active={!!pathname?.startsWith(item.href)} />
      ))}

      <div style={{ flex: 1 }} />

      {BOTTOM_ITEMS.map(item => (
        <SidebarBtn key={item.href} {...item} active={!!pathname?.startsWith(item.href)} />
      ))}
      <div style={{ height: 8 }} />
    </aside>
  );
}
