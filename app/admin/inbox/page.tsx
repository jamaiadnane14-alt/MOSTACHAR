'use client';
import { useEffect, useState } from 'react';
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

function getStatusFilters(t: (key: string, fallback: string) => string): Array<{ value: 'all' | HandoffStatus; label: string }> {
  return [
    { value: 'all', label: t('inbox.filters.all', 'Toutes') },
    { value: 'requested', label: t('inbox.filters.new', 'Nouvelles') },
    { value: 'in_review', label: t('inbox.filters.inProgress', 'En cours') },
    { value: 'resolved', label: t('inbox.filters.processed', 'Traitées') },
    { value: 'closed', label: t('inbox.filters.closed', 'Clôturées') },
  ];
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function AdminInboxPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [items, setItems] = useState<AdminHandoffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | HandoffStatus>('all');

  const load = async (silent = false) => {
    if (!silent) setLoading(true);
    else setSyncing(true);
    try {
      const rows = await listAdminHandoffs(statusFilter === 'all' ? undefined : [statusFilter]);
      setItems(rows);
      setLastSync(new Date());
    } finally {
      setLoading(false);
      setSyncing(false);
    }
  };

  /* Mark all current messages as seen whenever this page is open */
  useEffect(() => {
    localStorage.setItem('inbox_last_seen', new Date().toISOString());
  }, []);

  /* Initial load + filter changes */
  useEffect(() => {
    load(false).catch(() => setLoading(false));
  }, [statusFilter]);

  /* 5 s auto-refresh (silent — no loading spinner) */
  useEffect(() => {
    const id = setInterval(() => {
      load(true).catch(() => setSyncing(false));
    }, 5000);
    return () => clearInterval(id);
  }, [statusFilter]);

  const changeStatus = async (id: string, status: HandoffStatus) => {
    setSavingId(id);
    try {
      await updateHandoffStatus(id, status);
      setItems(prev => prev.map(item => (item.id === id ? { ...item, status } : item)));
    } finally {
      setSavingId(null);
    }
  };

  return (
    <AppShell>
      <div className="page-shell">
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div>
            <AnimatedTitle text={t('inbox.title', 'Inbox avocat')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 400, letterSpacing: '0.04em', marginBottom: '4px' }} />
            <p style={{ fontSize: '12.5px', color: 'rgba(201,168,76,0.55)', display: 'flex', alignItems: 'center', gap: 6 }}>
              {t('inbox.subtitle', 'Demandes de suivi client en attente de traitement')}
              {syncing && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'rgba(201,168,76,0.45)' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                    style={{ animation: 'spin 0.8s linear infinite' }}>
                    <path d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                  Synchronisation…
                </span>
              )}
              {!syncing && lastSync && (
                <span style={{ fontSize: 11, color: 'rgba(201,168,76,0.35)' }}>
                  · Mis à jour {lastSync.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                </span>
              )}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            {getStatusFilters(t).map(filter => (
              <button
                key={filter.value}
                onClick={() => setStatusFilter(filter.value)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: `1px solid ${statusFilter === filter.value ? 'rgba(201,168,76,0.45)' : 'rgba(201,168,76,0.18)'}`,
                  background: statusFilter === filter.value ? 'rgba(201,168,76,0.18)' : 'rgba(22,34,54,0.60)',
                  color: statusFilter === filter.value ? '#C9A84C' : 'rgba(255,255,255,0.85)',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'all 0.15s',
                }}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </motion.div>

        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: 'rgba(22,34,54,0.70)',
          border: '1px solid rgba(201,168,76,0.12)',
          borderRadius: '16px',
          backdropFilter: 'blur(20px)',
          overflow: 'hidden',
        }}>
          {loading && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(201,168,76,0.45)' }}>
              {t('clientInbox.loading', 'Chargement…')}
            </div>
          )}

          {!loading && items.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(13,27,62,0.45)' }}>
              {t('clientInbox.noRequests', 'Aucune demande pour ce filtre.')}
            </div>
          )}

          {!loading && items.map((item, index) => (
            <motion.div
              variants={fadeUp}
              key={item.id}
              style={{
                padding: '16px 18px',
                borderBottom: index < items.length - 1 ? '1px solid rgba(201,168,76,0.08)' : 'none',
                display: 'grid',
                gridTemplateColumns: '1.6fr 1fr auto',
                gap: '14px',
                alignItems: 'center',
                transition: 'background 0.15s',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(212,175,55,0.04)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
            >
              <div style={{ minWidth: 0 }}>
                <p style={{ fontSize: '13px', color: '#e8ecf2', fontWeight: 600, marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.client_name || 'Client'} • {item.conversation_title || 'Conversation'}
                </p>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.50)', marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {item.client_email || 'Email non renseigné'} {item.client_phone ? `• ${item.client_phone}` : ''}
                </p>
                <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.70)', marginBottom: '6px' }}>
                  {item.reason}
                </p>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '11px', borderRadius: '99px', padding: '2px 8px', background: item.priority === 'urgent' ? 'rgba(220,38,38,0.18)' : 'rgba(201,168,76,0.18)', color: item.priority === 'urgent' ? '#FCA5A5' : '#C9A84C' }}>
                    {item.priority === 'urgent' ? t('inbox.status.urgent', 'Urgente') : t('inbox.status.normal', 'Normale')}
                  </span>
                  <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)' }}>
                    {formatDate(item.requested_at)}
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                <select
                  value={item.status}
                  disabled={savingId === item.id}
                  onChange={e => changeStatus(item.id, e.target.value as HandoffStatus)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(201,168,76,0.20)',
                    background: 'rgba(22,34,54,0.80)',
                    color: '#e8ecf2',
                    fontSize: '12px',
                    outline: 'none',
                  }}
                >
                  <option value="requested">{t('inbox.status.requested', 'Demandée')}</option>
                  <option value="in_review">{t('inbox.filters.inProgress', 'En cours')}</option>
                  <option value="resolved">Traitée</option>
                  <option value="closed">Clôturée</option>
                </select>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  onClick={() => router.push(`/admin/users/${item.client_id}`)}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid rgba(201,168,76,0.28)',
                    background: 'rgba(201,168,76,0.12)',
                    color: '#C9A84C',
                    fontSize: '12px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {t('inbox.openClient', 'Ouvrir le client')}
                </button>
              </div>
            </motion.div>
          ))}
        </motion.div>
      </div>
    </AppShell>
  );
}
