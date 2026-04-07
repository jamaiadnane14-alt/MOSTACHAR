'use client';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { useConversations } from '@/hooks/useConversations';
import type { Conversation } from '@/lib/types';

function TimeAgo({ date }: { date: string }) {
  const d    = new Date(date);
  const diff = (Date.now() - d.getTime()) / 1000;
  if (diff < 60)    return <>À l&apos;instant</>;
  if (diff < 3600)  return <>{Math.floor(diff / 60)} min</>;
  if (diff < 86400) return <>{Math.floor(diff / 3600)}h</>;
  return <>{d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' })}</>;
}

function ConvRow({ conv, onResume, onDelete }: { conv: Conversation; onResume: () => void; onDelete: () => void }) {
  return (
    <div style={{
      padding: '14px 20px',
      borderBottom: '1px solid rgba(201,168,76,0.08)',
      display: 'flex', alignItems: 'center', gap: '14px',
      transition: 'background 0.15s', cursor: 'pointer',
    }}
    onMouseEnter={e  => (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.04)'}
    onMouseLeave={e  => (e.currentTarget as HTMLElement).style.background = 'transparent'}
    onClick={onResume}
    >
      {/* Icon */}
      <div style={{
        width: 38, height: 38, borderRadius: '50%', flexShrink: 0,
        background: 'radial-gradient(circle at 35% 35%, rgba(201,168,76,0.18) 0%, rgba(13,27,62,0.92) 100%)',
        border: '1px solid rgba(201,168,76,0.28)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '14px',
      }}>⚖</div>

      {/* Text */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{
          fontSize: '13.5px', fontWeight: 500, color: '#0D1B3E',
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
          marginBottom: '3px',
        }}>{conv.title}</p>
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <span style={{ fontSize: '10.5px', color: 'rgba(201,168,76,0.70)' }}>
            {conv.message_count} message{conv.message_count !== 1 ? 's' : ''}
          </span>
          <span style={{ fontSize: '10px', color: 'rgba(13,27,62,0.30)' }}>·</span>
          <span style={{ fontSize: '10.5px', color: 'rgba(13,27,62,0.50)' }}>
            <TimeAgo date={conv.updated_at} />
          </span>
          {conv.language === 'ar' && (
            <span style={{ fontSize: '10px', padding: '1px 6px', borderRadius: '4px', background: 'rgba(201,168,76,0.10)', color: 'rgba(201,168,76,0.70)', border: '1px solid rgba(201,168,76,0.20)' }}>ع</span>
          )}
        </div>
        {conv.last_message && (
          <p style={{ fontSize: '11.5px', color: 'rgba(13,27,62,0.45)', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {conv.last_message}
          </p>
        )}
      </div>

      {/* Actions */}
      <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
        <button onClick={onResume} style={{
          padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '11.5px',
          background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.28)',
          color: '#C9A84C', fontWeight: 500, transition: 'all 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.22)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.12)'; }}
        >Reprendre</button>
        <button onClick={onDelete} style={{
          width: 28, height: 28, borderRadius: '7px', cursor: 'pointer',
          background: 'rgba(13,27,62,0.05)', border: '1px solid rgba(13,27,62,0.12)',
          color: 'rgba(13,27,62,0.35)', fontSize: '13px', display: 'flex',
          alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s',
        }}
        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#EF4444'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(239,68,68,0.30)'; }}
        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(13,27,62,0.35)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(13,27,62,0.12)'; }}
        >✕</button>
      </div>
    </div>
  );
}

export default function HistoryPage() {
  const router = useRouter();
  const { conversations, loading, error, remove } = useConversations();

  const resume = (id: string) => router.push(`/chat?conversation=${id}`);

  return (
    <AppShell>
      <div className="page-shell" style={{ background: 'transparent', color: '#0D1B3E' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '26px', fontWeight: 400, color: '#0D1B3E', letterSpacing: '0.04em', marginBottom: '6px' }}>
            Historique
          </h1>
          <p style={{ fontSize: '12.5px', color: 'rgba(201,168,76,0.55)' }}>
            {conversations.length} conversation{conversations.length !== 1 ? 's' : ''} sauvegardée{conversations.length !== 1 ? 's' : ''}
          </p>
        </div>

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
          Nouvelle conversation
        </button>

        {/* List */}
        <div style={{
          background: 'rgba(255,255,255,0.82)',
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
              <p style={{ color: 'rgba(13,27,62,0.45)', fontSize: '13px' }}>Aucune conversation sauvegardée</p>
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
        </div>

      </div>
    </AppShell>
  );
}
