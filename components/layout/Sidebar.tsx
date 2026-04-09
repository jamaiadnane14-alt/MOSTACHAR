'use client';
import { MessageSquare, FileText, Grid2x2, Users, Settings, Calendar } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';



function SidebarBtn({
  icon, href, label, active,
}: {
  icon: React.ReactNode; href: string; label: string; active: boolean;
}) {
  const { t } = useTranslation();
  return (
    <Link href={href} title={label} style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      {/* Active indicator bar on left edge */}
      {active && (
        <motion.span 
          layoutId="sidebar-active"
          style={{
            position: 'absolute', left: -1, top: '50%', transform: 'translateY(-50%)',
            width: 3, height: 22, borderRadius: '0 4px 4px 0',
            background: 'linear-gradient(180deg, #D4AF37, #f5d060)',
            zIndex: 10
          }} 
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
        />
      )}
      <div
        style={{
          width: 46, height: 46, borderRadius: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: active ? 'rgba(201,168,76,0.15)' : 'transparent',
          border: active ? '1px solid rgba(201,168,76,0.25)' : '1px solid transparent',
          color: active ? '#c9a84c' : 'rgba(255,255,255,0.75)',
          transition: 'all 0.25s', cursor: 'pointer',
          boxShadow: active ? '0 0 12px rgba(201,168,76,0.15)' : 'none',
        }}
        onMouseEnter={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'rgba(255,255,255,0.06)';
            el.style.color = 'rgba(255,255,255,0.80)';
            el.style.borderColor = 'rgba(255,255,255,0.10)';
          }
        }}
        onMouseLeave={e => {
          if (!active) {
            const el = e.currentTarget as HTMLDivElement;
            el.style.background = 'transparent';
            el.style.color = 'rgba(255,255,255,0.75)';
            el.style.borderColor = 'transparent';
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
    { icon: <MessageSquare size={22} strokeWidth={1.8} />, href: '/chat',             label: t('sidebar.chat', 'Chat') },
    { icon: <FileText      size={22} strokeWidth={1.8} />, href: '/laws',             label: t('sidebar.documents', 'Documents') },
    { icon: <Grid2x2       size={22} strokeWidth={1.8} />, href: '/dashboard',        label: t('sidebar.dashboard', 'Tableau de bord') },
    { icon: <Users         size={22} strokeWidth={1.8} />, href: '/admin/users',      label: t('sidebar.users', 'Utilisateurs') },
    { icon: <Calendar      size={22} strokeWidth={1.8} />, href: '/admin/availability', label: t('sidebar.availability', 'Disponibilités') },
  ];

  const BOTTOM_ITEMS = [
    { icon: <Settings size={22} strokeWidth={1.8} />, href: '/settings', label: t('sidebar.settings', 'Paramètres') },
  ];

  return (
    <aside
      style={{
        gridColumn: '1', gridRow: '2',
        width: 72, height: '100%',
        background: 'rgba(12,22,40,0.65)',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        borderRight: '1px solid rgba(255,255,255,0.06)',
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
