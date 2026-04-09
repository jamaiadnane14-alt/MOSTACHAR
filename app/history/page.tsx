'use client';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { useConversations } from '@/hooks/useConversations';
import type { Conversation } from '@/lib/types';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer, slideInRight } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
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

function ConvRow({ conv, onResume, onDelete }: { conv: Conversation; onResume: () => void; onDelete: () => void }) {
  const { t } = useTranslation();
  return (
    <motion.div variants={fadeUp} style={{
      padding: '14px 20px',
      borderBottom: '1px solid rgba(212,175,55,0.08)',
      display: 'flex', alignItems: 'center', gap: '14px',
      transition: 'background 0.15s', cursor: 'pointer',
      position: 'relative', overflow: 'hidden'
    }}
    className="group"
    onMouseEnter={e  => (e.currentTarget as HTMLElement).style.background = 'rgba(212,175,55,0.04)'}
    onMouseLeave={e  => (e.currentTarget as HTMLElement).style.background = 'transparent'}
    onClick={onResume}
    >
      {/* Icon */}
      <motion.div className="animate-bob" style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: 'radial-gradient(circle at 35% 35%, rgba(201,168,76,0.18) 0%, rgba(13,27,62,0.92) 100%)',
        border: '1px solid rgba(201,168,76,0.28)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '14px',
      }}>⚖</motion.div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          fontSize: '13.5px', fontWeight: 500, color: '#e8ecf2',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          marginBottom: '3px',
        }}>{conv.title}</p>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '10.5px', color: 'rgba(201,168,76,0.70)' }}>
            {conv.message_count} message{conv.message_count !== 1 ? 's' : ''}
          </span>
          <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.30)' }}>·</span>
          <span style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.50)' }}>
            <TimeAgo date={conv.updated_at} />
          </span>
          {conv.language === 'ar' && (
            <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', background: 'rgba(201,168,76,0.10)', color: 'rgba(201,168,76,0.70)', border: '1px solid rgba(201,168,76,0.20)' }}>ع</span>
          )}
        </div>
        {conv.last_message && (
          <p style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.45)', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {conv.last_message}
          </p>
        )}
      </div>

      {/* Actions */}
      <motion.div variants={slideInRight} initial="hidden" whileHover="visible" style={{ display: 'flex', gap: '6px', flexShrink: 0, opacity: 1 /* the slide effect could be more tailored here */ }} onClick={e => e.stopPropagation()}>
        <button onClick={onResume} style={{
          padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '11.5px',
          background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.28)',
          color: '#C9A84C', fontWeight: 500, transition: 'all 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.22)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.12)'; }}
        >{t('history.resume', 'Reprendre')}</button>
        <button onClick={onDelete} style={{
          width: 28, height: 28, borderRadius: '7px', cursor: 'pointer',
          background: 'rgba(22,34,54,0.60)', border: '1px solid rgba(255,255,255,0.12)',
          color: 'rgba(255,255,255,0.45)', fontSize: '13px', display: 'flex',
          alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#EF4444'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.30)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(255,255,255,0.35)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(255,255,255,0.12)'; }}
        >✕</button>
      </motion.div>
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
      <div className="page-shell" style={{ background: 'transparent', color: '#f0f4f8' }}>

        {/* Header */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '28px' }}>
          <AnimatedTitle text={t('history.title', 'Historique')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 400, letterSpacing: '0.04em', marginBottom: '6px' }} />
          <p style={{ fontSize: '12.5px', color: 'rgba(212,175,55,0.55)' }}>
            {t('history.savedConversations', '{{count}} conversations sauvegardées', { count: conversations.length })}
          </p>
        </motion.div>

        {/* New chat CTA */}
        <button onClick={() => router.push('/chat')} style={{
          display: 'flex', alignItems: 'center', gap: '10px',
          padding: '11px 20px', borderRadius: '20px', cursor: 'pointer',
          background: 'linear-gradient(90deg, rgba(201,168,76,0.20) 0%, rgba(201,168,76,0.10) 100%)',
          border: '1px solid rgba(201,168,76,0.40)', marginBottom: '24px',
          color: '#C9A84C', fontSize: '13.5px', fontWeight: 500,
          fontFamily: 'var(--font-body)', transition: 'all 0.2s',
        }}
        onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.28)'}
        onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'linear-gradient(90deg, rgba(201,168,76,0.20) 0%, rgba(201,168,76,0.10) 100%)'}
        >
          <span style={{ fontSize: '18px', lineHeight: 1 }}>+</span>
          {t('history.newConversation', 'Nouvelle conversation')}
        </button>

        {/* List */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: 'rgba(22,34,54,0.70)',
          border: '1px solid rgba(201,168,76,0.12)',
          borderRadius: '16px',
          backdropFilter: 'blur(20px)',
          boxShadow: '0 2px 12px rgba(201,168,76,0.06)',
          overflow: 'hidden',
        }}>
          {loading && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(201,168,76,0.45)', fontSize: '13px' }}>
              Chargement…
            </div>
          )}
          {error && (
            <div style={{ padding: '20px 24px', color: '#D4900A', fontSize: '13px' }}>
              ⚠ {error}
            </div>
          )}
          {!loading && !error && conversations.length === 0 && (
            <div style={{ padding: '48px', textAlign: 'center' }}>
              <div style={{ fontSize: '32px', marginBottom: '12px', opacity: 0.4 }}>⚖</div>
              <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '13px' }}>{t('history.noConversations', 'Aucune conversation sauvegardée')}</p>
              <p style={{ color: 'rgba(201,168,76,0.40)', fontSize: '12px', marginTop: '4px' }}>Commencez une nouvelle consultation pour la voir ici</p>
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
