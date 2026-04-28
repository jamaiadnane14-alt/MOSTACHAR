'use client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/hooks/useAuth';
import { useConversations } from '@/hooks/useConversations';
import { signOut } from '@/lib/auth';
import type { Conversation } from '@/lib/types';

function timeAgo(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60)    return 'à l\'instant';
  if (diff < 3600)  return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function ClientHistoryPage() {
  const router  = useRouter();
  const { t } = useTranslation();
  const { user, profile } = useAuth();
  const { conversations, loading, remove } = useConversations();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials    = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const handleSignOut = async () => { await signOut(); router.push('/client/login'); };

  return (
    <div style={{ minHeight: '100vh', background: 'transparent', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header */}
      <header style={{
        padding: isMobile ? '10px 12px' : '0 20px', minHeight: 56,
        background: 'rgba(22,34,54,0.70)', borderBottom: '1px solid rgba(201,168,76,0.20)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        gap: isMobile ? 8 : 12, flexWrap: isMobile ? 'wrap' : 'nowrap',
        position: 'sticky', top: 0, zIndex: 10,
        boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <Image
            src="/images/app-logo.svg"
            alt="Al Moustachaar"
            width={6528}
            height={2724}
            priority
            style={{ height: 46, width: 'auto', display: 'block' }}
          />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          <button
            onClick={() => router.push('/client/chat')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: '#C9A84C', border: 'none',
              color: '#fff', fontSize: isMobile ? '11.5px' : '12.5px', fontWeight: 600,
            }}
          >
            {t('clientNav.newConsultation', '+ Nouvelle consultation')}
          </button>
          <button
            onClick={() => router.push('/client/inbox')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: 'transparent', border: '1px solid rgba(201,168,76,0.20)',
              color: '#fff', fontSize: isMobile ? '11.5px' : '12.5px', fontWeight: 500,
            }}
          >
            {t('clientNav.lawyerInbox', 'Inbox avocat')}
          </button>
          <button
            onClick={() => router.push('/client/chat?suivi=1')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: 'transparent', border: '1px solid rgba(201,168,76,0.20)',
              color: '#fff', fontSize: isMobile ? '11.5px' : '12.5px', fontWeight: 500,
            }}
          >
            {t('clientNav.followUp', 'Suivi')}
          </button>
          <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#C9A84C', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', fontWeight: 700 }}>{initials}</div>
          <button onClick={handleSignOut} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.45)', padding: '4px' }} title="Se déconnecter">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </header>

      {/* Content */}
      <div style={{ maxWidth: 720, margin: '0 auto', padding: '32px 16px' }}>
        <div style={{ marginBottom: '24px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#e8ecf2', marginBottom: '4px' }}>{t('clientNav.myConsultations', 'Mes consultations')}</h1>
          <p style={{ fontSize: '13px', color: '#fff' }}>
            {t('history.savedConversations', { count: conversations.length })}
          </p>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '48px', fontSize: '14px' }}>{t('clientNav.loading', 'Chargement…')}</div>
        )}

        {!loading && conversations.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px 16px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚖️</div>
            <p style={{ color: '#fff', fontSize: '14px', marginBottom: '20px' }}>{t('clientNav.noConsultations', "Vous n'avez pas encore de consultations sauvegardées")}</p>
            <button
              onClick={() => router.push('/client/chat')}
              style={{
                padding: '10px 24px', borderRadius: '10px', cursor: 'pointer',
                background: '#C9A84C', border: 'none', color: '#fff',
                fontSize: '14px', fontWeight: 600,
              }}
            >
              {t('clientNav.startConsultation', 'Commencer une consultation')}
            </button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {conversations.map((conv: Conversation) => (
            <div
              key={conv.id}
              onClick={() => router.push(`/client/chat?conversation=${conv.id}`)}
              style={{
                background: 'rgba(22,34,54,0.70)', borderRadius: '12px', padding: '16px 18px',
                border: '1px solid rgba(201,168,76,0.20)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '14px',
                transition: 'border-color 0.15s, box-shadow 0.15s',
                boxShadow: '0 1px 4px rgba(0,0,0,0.04)',
              }}
              onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = '#C9A84C'; el.style.boxShadow = '0 2px 12px rgba(201,168,76,0.12)'; }}
              onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.borderColor = 'rgba(201,168,76,0.20)'; el.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'; }}
            >
              <div style={{
                width: 40, height: 40, borderRadius: '10px', flexShrink: 0,
                background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.25)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px',
              }}>⚖️</div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <p style={{ fontSize: '14px', fontWeight: 500, color: '#e8ecf2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '3px' }}>
                  {conv.title}
                </p>
                <div style={{ display: 'flex', gap: '10px', fontSize: '12px', color: 'rgba(255,255,255,0.45)' }}>
                  <span>{conv.message_count} message{conv.message_count !== 1 ? 's' : ''}</span>
                  <span>·</span>
                  <span>{timeAgo(conv.updated_at)}</span>
                </div>
                {conv.last_message && (
                  <p style={{ fontSize: '12px', color: 'rgba(255,255,255,0.45)', marginTop: '3px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {conv.last_message}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }} onClick={e => e.stopPropagation()}>
                <button
                  onClick={() => router.push(`/client/chat?conversation=${conv.id}`)}
                  style={{
                    padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
                    background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.30)',
                    color: '#92701A', fontSize: '12px', fontWeight: 500, transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.22)'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = 'rgba(201,168,76,0.10)'; }}
                >
                  {t('clientNav.resume', 'Reprendre')}
                </button>
                <button
                  onClick={() => remove(conv.id)}
                  title="Supprimer"
                  style={{
                    width: 30, height: 30, borderRadius: '8px', cursor: 'pointer',
                    background: 'none', border: '1px solid rgba(201,168,76,0.20)',
                    color: 'rgba(201,168,76,0.40)', fontSize: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    transition: 'all 0.15s',
                  }}
                  onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#EF4444'; (e.currentTarget as HTMLElement).style.borderColor = '#FECACA'; }}
                  onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'rgba(201,168,76,0.40)'; (e.currentTarget as HTMLElement).style.borderColor = 'rgba(201,168,76,0.20)'; }}
                >
                  ✕
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
