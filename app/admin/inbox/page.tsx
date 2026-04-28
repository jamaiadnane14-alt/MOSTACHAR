'use client';
import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import {
  listAdminHandoffs,
  updateHandoffStatus,
  type AdminHandoffItem,
  type HandoffStatus,
} from '@/lib/case-management';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { Inbox, RefreshCw, User } from 'lucide-react';

function getStatusFilters(t: (key: string, fallback: string) => string): Array<{ value: 'all' | HandoffStatus; label: string }> {
  return [
    { value: 'all', label: t('inbox.filters.all', 'Toutes') },
    { value: 'requested', label: t('inbox.filters.new', 'Nouvelles') },
    { value: 'in_review', label: t('inbox.filters.inProgress', 'En cours') },
    { value: 'resolved', label: t('inbox.filters.processed', 'Traitées') },
    { value: 'closed', label: t('inbox.filters.closed', 'Clôturées') },
  ];
}

const STATUS_THEME: Record<HandoffStatus, { bg: string; text: string }> = {
  requested: { bg: 'rgba(234, 179, 8, 0.08)',  text: '#854d0e' },
  in_review: { bg: 'rgba(59, 130, 246, 0.08)', text: '#1e40af' },
  resolved:  { bg: 'rgba(16, 185, 129, 0.08)', text: '#065f46' },
  closed:    { bg: 'rgba(100, 116, 139, 0.08)', text: '#475569' },
};

function formatDate(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export default function AdminInboxPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [items, setItems] = useState<AdminHandoffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | HandoffStatus>('all');

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true); else setSyncing(true);
    try {
      const rows = await listAdminHandoffs(statusFilter === 'all' ? undefined : [statusFilter]);
      setItems(rows);
    } finally { setLoading(false); setSyncing(false); }
  }, [statusFilter]);

  useEffect(() => { localStorage.setItem('inbox_last_seen', new Date().toISOString()); }, []);
  useEffect(() => { load(false).catch(() => setLoading(false)); }, [load]);
  useEffect(() => {
    const id = setInterval(() => { load(true).catch(() => setSyncing(false)); }, 5000);
    return () => clearInterval(id);
  }, [load]);

  const changeStatus = async (id: string, status: HandoffStatus) => {
    setSavingId(id);
    try {
      await updateHandoffStatus(id, status);
      setItems(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
    } finally { setSavingId(null); }
  };

  return (
    <AppShell>
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>
        
        {/* Header */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', transform: 'translateZ(20px)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30, 58, 138, 0.05)', display: 'grid', placeItems: 'center' }}>
                <Inbox size={18} color="#1e3a8a" />
              </div>
              <AnimatedTitle text={t('inbox.title', 'Inbox avocat')} style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
               <p style={{ fontSize: '14px', color: '#64748b' }}>Demandes de suivi client en attente de traitement.</p>
               {syncing && <RefreshCw size={12} className="animate-spin" color="#1e3a8a" />}
            </div>
          </div>

          <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 4, borderRadius: 12, gap: 2 }}>
            {getStatusFilters(t).map(filter => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                style={{
                  padding: '6px 14px', borderRadius: 9, cursor: 'pointer', border: 'none',
                  background: statusFilter === filter.value ? '#fff' : 'transparent',
                  color: statusFilter === filter.value ? '#1e3a8a' : '#64748b',
                  fontSize: '11px', fontWeight: 700, boxShadow: statusFilter === filter.value ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.2s',
                }}
              >
                {filter.label.toUpperCase()}
              </button>
            ))}
          </div>
        </motion.div>

        {/* Requests List */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: '#ffffff',
          border: '1px solid rgba(0,0,0,0.05)', borderRadius: '24px', 
          overflow: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
          transform: 'translateZ(10px)'
        }}>
          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>Chargement des demandes…</div>
          ) : items.length === 0 ? (
            <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>Aucune demande en attente.</div>
          ) : items.map((item) => (
            <motion.div
              key={item.id}
              variants={fadeUp}
              whileHover={{ backgroundColor: '#f8fafc' }}
              style={{
                padding: '24px 28px', borderBottom: '1px solid rgba(0,0,0,0.02)',
                display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '24px', alignItems: 'center',
                background: '#ffffff'
              }}
            >
              <div style={{ display: 'flex', gap: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 14, background: 'rgba(30,58,138,0.05)', display: 'grid', placeItems: 'center', flexShrink: 0 }}>
                  <User size={20} color="#1e3a8a" />
                </div>
                <div>
                  <div style={{ fontSize: '15px', fontWeight: 800, color: '#1e293b' }}>{item.client_name || 'Client'}</div>
                  <div style={{ fontSize: '12px', color: '#64748b', marginBottom: 8 }}>{item.conversation_title} • {formatDate(item.requested_at)}</div>
                  <p style={{ fontSize: '14px', color: '#334155', lineHeight: 1.5, background: '#fff', padding: '10px 14px', borderRadius: 10, border: '1px solid rgba(0,0,0,0.04)' }}>{item.reason}</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                   <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: 6, background: item.priority === 'urgent' ? 'rgba(239,68,68,0.08)' : 'rgba(30,58,138,0.08)', color: item.priority === 'urgent' ? '#ef4444' : '#1e3a8a' }}>
                     {item.priority.toUpperCase()}
                   </span>
                   <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 8px', borderRadius: 6, background: STATUS_THEME[item.status].bg, color: STATUS_THEME[item.status].text }}>
                     {item.status.toUpperCase()}
                   </span>
                </div>
                <select
                  value={item.status}
                  disabled={savingId === item.id}
                  onChange={e => changeStatus(item.id, e.target.value as HandoffStatus)}
                  style={{
                    padding: '8px 12px', borderRadius: 10, border: '1px solid rgba(0,0,0,0.08)',
                    background: '#fff', color: '#1e293b', fontSize: '13px', fontWeight: 600, outline: 'none'
                  }}
                >
                  <option value="requested">Nouvelle demande</option>
                  <option value="in_review">En cours de traitement</option>
                  <option value="resolved">Résolue</option>
                  <option value="closed">Clôturée</option>
                </select>
              </div>

              <div style={{ display: 'flex', gap: 10 }}>
                <button
                  onClick={() => router.push(`/admin/users/${item.client_id}`)}
                  style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #1e3a8a', background: 'transparent', color: '#1e3a8a', fontSize: '12px', fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#1e3a8a'; e.currentTarget.style.color = '#fff'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#1e3a8a'; }}
                >
                  Voir dossier
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </AppShell>
  );
}
