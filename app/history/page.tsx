'use client';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { useConversations } from '@/hooks/useConversations';
import type { Conversation } from '@/lib/types';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { ChevronRight, History, MessageSquare, Plus, Trash2 } from 'lucide-react';

function TimeAgo({ date }: { date: string }) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return <>-</>;
  return (
    <>
      {d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}{' '}
      {d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
    </>
  );
}

function shortTimeAgo(date: string) {
  const d = new Date(date);
  if (Number.isNaN(d.getTime())) return '—';
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60) return 'à l\'instant';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function ConvRow({ conv, onResume, onDelete }: { conv: Conversation; onResume: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  const messageCountLabel = `${conv.message_count} ${conv.message_count > 1 ? 'messages' : 'message'}`;

  return (
    <motion.div
      variants={fadeUp}
      whileHover={{ backgroundColor: 'rgba(30,58,138,0.03)' }}
      style={{
      padding: '18px 22px',
      borderBottom: '1px solid rgba(0,0,0,0.04)',
      display: 'grid',
      gridTemplateColumns: '1fr auto',
      alignItems: 'center',
      gap: '16px',
      transition: 'background 0.15s',
      cursor: 'pointer',
      position: 'relative',
      overflow: 'hidden',
    }}
    onMouseEnter={e  => (e.currentTarget as HTMLElement).style.background = 'rgba(30,58,138,0.03)'}
    onMouseLeave={e  => (e.currentTarget as HTMLElement).style.background = 'transparent'}
    onClick={onResume}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0 }}>
        <div style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          flexShrink: 0,
          background: 'rgba(30,58,138,0.07)',
          border: '1px solid rgba(30,58,138,0.15)',
          display: 'grid',
          placeItems: 'center',
        }}>
          <MessageSquare size={18} color="#1e3a8a" />
        </div>

        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{
            fontSize: '14px',
            fontWeight: 700,
            color: '#1e293b',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            marginBottom: '3px',
          }}>{conv.title}</p>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#1e3a8a', fontWeight: 700 }}>
              {messageCountLabel}
            </span>
            <span style={{ fontSize: '10px', color: '#cbd5e1' }}>•</span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>
              {shortTimeAgo(conv.updated_at)}
            </span>
            {conv.language === 'ar' && (
              <span style={{
                fontSize: '10px',
                padding: '2px 7px',
                borderRadius: 999,
                background: 'rgba(30,58,138,0.08)',
                color: '#1e3a8a',
                border: '1px solid rgba(30,58,138,0.15)',
                fontWeight: 700,
              }}>ع</span>
            )}
            <span style={{ fontSize: '11px', color: '#94a3b8' }}>
              <TimeAgo date={conv.updated_at} />
            </span>
          </div>
          {conv.last_message && (
            <p style={{
              fontSize: '12px',
              color: '#64748b',
              marginTop: '4px',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}>
              {conv.last_message}
            </p>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <button
          onClick={e => {
            e.stopPropagation();
            onResume();
          }}
          style={{
            padding: '8px 12px',
            borderRadius: '9px',
            cursor: 'pointer',
            fontSize: '12px',
            background: 'rgba(30,58,138,0.08)',
            border: '1px solid rgba(30,58,138,0.18)',
            color: '#1e3a8a',
            fontWeight: 700,
            transition: 'all 0.15s',
          }}
        >
          {t('history.resume', 'Reprendre')}
        </button>
        <button
          onClick={e => {
            e.stopPropagation();
            onDelete();
          }}
          title="Supprimer"
          style={{
            width: 30,
            height: 30,
            borderRadius: '8px',
            cursor: 'pointer',
            background: 'rgba(239,68,68,0.08)',
            border: '1px solid rgba(239,68,68,0.18)',
            color: '#b91c1c',
            display: 'grid',
            placeItems: 'center',
            transition: 'all 0.15s',
          }}
        >
          <Trash2 size={14} />
        </button>
        <ChevronRight size={16} color="#94a3b8" />
      </div>
    </motion.div>
  );
}

export default function HistoryPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { conversations, loading, error, remove } = useConversations();

  const resume = (id: string) => router.push(`/chat?conversation=${id}`);

  return (
    <AppShell>
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>

        {/* Header */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          style={{ marginBottom: '24px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: 14 }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30,58,138,0.05)', display: 'grid', placeItems: 'center' }}>
                <History size={18} color="#1e3a8a" />
              </div>
              <AnimatedTitle text={t('history.title', 'Historique')} style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
            </div>
            <p style={{ fontSize: '14px', color: '#64748b' }}>
              {t('history.savedConversations', '{{count}} conversations sauvegardées', { count: conversations.length })}
            </p>
          </div>

          {/* New chat CTA */}
          <button onClick={() => router.push('/chat')} style={{
            display: 'inline-flex', alignItems: 'center', gap: '8px',
            padding: '10px 16px', borderRadius: '10px', cursor: 'pointer',
            background: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
            border: 'none',
            color: '#fff', fontSize: '12.5px', fontWeight: 700,
            boxShadow: '0 10px 24px rgba(30,58,138,0.18)',
          }}>
            <Plus size={15} />
            {t('history.newConversation', 'Nouvelle conversation')}
          </button>
        </motion.div>

        {error && (
          <div style={{
            marginBottom: 14,
            padding: '12px 14px',
            borderRadius: 12,
            border: '1px solid rgba(239,68,68,0.2)',
            background: 'rgba(239,68,68,0.08)',
            color: '#b91c1c',
            fontSize: '13px',
          }}>
            {error}
          </div>
        )}

        {/* List */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: 'rgba(255,255,255,0.8)',
          border: '1px solid rgba(0,0,0,0.05)',
          borderRadius: '24px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
          overflow: 'hidden',
        }}>
          {loading && (
            <div style={{ padding: '56px', textAlign: 'center', color: '#94a3b8', fontSize: '13px' }}>
              Chargement…
            </div>
          )}

          {!loading && !error && conversations.length === 0 && (
            <div style={{ padding: '56px', textAlign: 'center' }}>
              <div style={{ marginBottom: '12px', display: 'grid', placeItems: 'center' }}>
                <History size={30} color="#cbd5e1" />
              </div>
              <p style={{ color: '#64748b', fontSize: '13px' }}>{t('history.noConversations', 'Aucune conversation sauvegardée')}</p>
              <p style={{ color: '#94a3b8', fontSize: '12px', marginTop: '5px' }}>Commencez une nouvelle consultation pour la voir ici</p>
            </div>
          )}

          {conversations.map(conv => (
            <ConvRow
              key={conv.id}
              conv={conv}
              onResume={() => resume(conv.id)}
              onDelete={() => remove(conv.id)}
            />
          ))}
        </motion.div>

      </div>
    </AppShell>
  );
}
