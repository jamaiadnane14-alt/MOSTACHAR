'use client';
import { MessageSquare, FileText, Grid2x2, Users, Settings, Calendar, MessageCircle } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

function SidebarBtn({
  icon, href, label, active,
}: {
  icon: React.ReactNode; href: string; label: string; active: boolean;
}) {
  return (
    <Link href={href} title={label} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
      {/* Active indicator bar */}
      {active && (
        <motion.span 
          layoutId="sidebar-active"
          style={{
            position: 'absolute', left: 0, top: '50%', transform: 'translateY(-50%)',
            width: 4, height: 24, borderRadius: '0 4px 4px 0',
            background: '#1e3a8a',
            zIndex: 10
          }} 
        />
      )}
      <div
        style={{
          width: 44, height: 44, borderRadius: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: active ? 'rgba(30, 58, 138, 0.08)' : 'transparent',
          color: active ? '#1e3a8a' : '#64748b',
          transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)', cursor: 'pointer',
        }}
        onMouseEnter={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'rgba(0, 0, 0, 0.03)';
            el.style.color = '#1e293b';
          }
        }}
        onMouseLeave={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'transparent';
            el.style.color = '#64748b';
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
  const { t } = useTranslation();

  const TOP_ITEMS = [
    { icon: <MessageSquare size={20} strokeWidth={2.2} />, href: '/chat',                label: t('sidebar.chat', 'Chat') },
    { icon: <MessageCircle size={20} strokeWidth={2.2} />, href: '/dashboard/messages',  label: t('sidebar.messages', 'Messagerie') },
    { icon: <FileText      size={20} strokeWidth={2.2} />, href: '/laws',                label: t('sidebar.documents', 'Documents') },
    { icon: <Grid2x2       size={20} strokeWidth={2.2} />, href: '/dashboard',           label: t('sidebar.dashboard', 'Tableau de bord') },
    { icon: <Users         size={20} strokeWidth={2.2} />, href: '/admin/users',         label: t('sidebar.users', 'Utilisateurs') },
    { icon: <Calendar      size={20} strokeWidth={2.2} />, href: '/admin/availability',  label: t('sidebar.availability', 'Disponibilités') },
  ];

  const BOTTOM_ITEMS = [
    { icon: <Settings size={20} strokeWidth={2.2} />, href: '/settings', label: t('sidebar.settings', 'Paramètres') },
  ];

  return (
    <aside
      style={{
        gridColumn: '1', gridRow: '2',
        width: 72, height: '100%',
        background: 'rgba(255, 255, 255, 0.65)',
        backdropFilter: 'blur(32px) saturate(180%)',
        WebkitBackdropFilter: 'blur(32px) saturate(180%)',
        borderRight: '1px solid rgba(0, 0, 0, 0.05)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', paddingTop: 20, gap: 10,
        position: 'relative', zIndex: 5, flexShrink: 0,
      }}
      className="app-sidebar"
    >
      <div style={{
        position: 'absolute', inset: 0, zIndex: -1, opacity: 0.02, pointerEvents: 'none',
        backgroundImage: `url("data:image/svg+xml,%3Csvg width='40' height='40' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M30 0l30 30-30 30-30-30z' fill='%231e3a8a' fill-opacity='0.4' fill-rule='evenodd'/%3E%3C/svg%3E")`,
      }} />

      {TOP_ITEMS.map(item => (
        <SidebarBtn key={item.href} {...item} active={!!pathname?.startsWith(item.href)} />
      ))}

      <div style={{ flex: 1 }} />

      {BOTTOM_ITEMS.map(item => (
        <SidebarBtn key={item.href} {...item} active={!!pathname?.startsWith(item.href)} />
      ))}
      <div style={{ height: 12 }} />
    </aside>
  );
}
