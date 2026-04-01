'use client';
import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useChat } from '@/hooks/useChat';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import {
  getConversationHandoff,
  requestLawyerHandoff,
  type HandoffPriority,
  type HandoffStatus,
} from '@/lib/case-management';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG } from '@/lib/api';
import type { Message } from '@/lib/types';

const QUICK_PROMPTS = [
  { label: 'Licenciement',   question: 'Quelles sont les conditions légales pour un licenciement au Maroc ?' },
  { label: 'Divorce',        question: 'Quels sont mes droits en cas de divorce selon la Moudawwana ?' },
  { label: 'Loyer impayé',   question: 'Que faire si mon locataire ne paie pas son loyer au Maroc ?' },
  { label: 'Créer une SARL', question: 'Quelles sont les étapes pour créer une SARL au Maroc ?' },
];

function SendIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
    </svg>
  );
}

function TypingDots() {
  return (
    <div style={{ display: 'flex', gap: '4px', alignItems: 'center', padding: '4px 2px' }}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{
          width: 7, height: 7, borderRadius: '50%', background: '#C9A84C',
          display: 'inline-block',
          animation: 'client-bounce 1.2s ease-in-out infinite',
          animationDelay: `${i * 0.18}s`,
        }}/>
      ))}
    </div>
  );
}

export default function ClientChatPage() {
  const router  = useRouter();
  const { user, profile } = useAuth();
  const { messages, loading, convLoading, conversationId, sendMessage, clearChat, bottomRef } = useChat();
  const [input, setInput] = useState('');
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffReason, setHandoffReason] = useState('');
  const [handoffPriority, setHandoffPriority] = useState<HandoffPriority>('normal');
  const [handoffSubmitting, setHandoffSubmitting] = useState(false);
  const [handoffStatus, setHandoffStatus] = useState<HandoffStatus | null>(null);
  const [handoffMessage, setHandoffMessage] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!conversationId) {
      setHandoffStatus(null);
      setHandoffMessage('');
      return;
    }

    getConversationHandoff(conversationId)
      .then(data => setHandoffStatus(data?.status ?? null))
      .catch(() => setHandoffStatus(null));
  }, [conversationId]);

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = '44px';
    await sendMessage(q);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (el) { el.style.height = '44px'; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }
  };

  const handleSignOut = async () => { await signOut(); router.push('/client/login'); };

  const handoffLabel: Record<HandoffStatus, string> = {
    requested: 'Demande avocat: en attente',
    in_review: 'Demande avocat: en cours',
    resolved: 'Demande avocat: traitée',
    closed: 'Demande avocat: clôturée',
  };

  const submitHandoff = async () => {
    if (!conversationId) {
      setHandoffMessage('Envoyez un premier message pour créer la conversation.');
      return;
    }

    setHandoffSubmitting(true);
    try {
      const result = await requestLawyerHandoff(conversationId, handoffReason, handoffPriority);
      setHandoffMessage(result.message);
      if (result.ok) {
        setHandoffStatus(result.status ?? 'requested');
        setHandoffOpen(false);
        setHandoffReason('');
        setHandoffPriority('normal');
      }
    } finally {
      setHandoffSubmitting(false);
    }
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials    = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) : 'U';

  return (
    <div style={{ minHeight: '100vh', background: '#F9F7F2', display: 'flex', flexDirection: 'column', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <style>{`
        @keyframes client-bounce {
          0%,80%,100% { transform: translateY(0); opacity: 0.4; }
          40%          { transform: translateY(-6px); opacity: 1; }
        }
        .client-msg-ai { background: #fff; border: 1px solid #E5E7EB; border-radius: 4px 16px 16px 16px; }
        .client-msg-user { background: #C9A84C; border-radius: 16px 4px 16px 16px; }
        .client-quick-btn:hover { background: #C9A84C !important; color: #fff !important; border-color: #C9A84C !important; }
        .client-send:hover { background: #B8943E !important; }
        .client-new-chat:hover { background: #F3F0E8 !important; }
      `}</style>

      {/* ── Header ── */}
      <header style={{
        padding: '0 20px', height: 56,
        background: '#fff', borderBottom: '1px solid #E5E7EB',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 10,
        boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '20px', fontWeight: 700, color: '#1a1a2e', direction: 'rtl' }}>المستشار</span>
          <span style={{ fontSize: '10px', color: '#9CA3AF', letterSpacing: '0.16em', background: '#F3F4F6', padding: '2px 8px', borderRadius: '4px' }}>JURIDIQUE</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {handoffStatus && (
            <span style={{
              fontSize: '11px',
              color: handoffStatus === 'resolved' || handoffStatus === 'closed' ? '#0F766E' : '#9A6D00',
              background: handoffStatus === 'resolved' || handoffStatus === 'closed' ? '#D1FAE5' : '#FEF3C7',
              border: `1px solid ${handoffStatus === 'resolved' || handoffStatus === 'closed' ? '#A7F3D0' : '#FDE68A'}`,
              borderRadius: '999px',
              padding: '3px 10px',
              fontWeight: 600,
              whiteSpace: 'nowrap',
            }}>
              {handoffLabel[handoffStatus]}
            </span>
          )}
          {messages.length > 0 && (
            <button
              onClick={clearChat}
              className="client-new-chat"
              style={{
                padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
                background: '#F9F7F2', border: '1px solid #E5E7EB',
                color: '#6B7280', fontSize: '12.5px', fontWeight: 500, transition: 'background 0.15s',
              }}
            >
              + Nouvelle consultation
            </button>
          )}
          <button
            onClick={() => router.push('/client/history')}
            style={{
              padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: '#F9F7F2', border: '1px solid #E5E7EB',
              color: '#6B7280', fontSize: '12.5px', fontWeight: 500,
            }}
          >
            Historique
          </button>
          <button
            onClick={() => router.push('/client/inbox')}
            style={{
              padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
              background: '#F9F7F2', border: '1px solid #E5E7EB',
              color: '#6B7280', fontSize: '12.5px', fontWeight: 500,
            }}
          >
            Inbox avocat
          </button>
          {/* User avatar + logout */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: 32, height: 32, borderRadius: '50%',
              background: '#C9A84C', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', fontWeight: 700,
            }}>{initials}</div>
            <button onClick={handleSignOut} style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: '#9CA3AF', fontSize: '12px', padding: '4px',
            }} title="Se déconnecter">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </button>
          </div>
        </div>
      </header>

      {/* ── Messages ── */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '24px 16px' }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>

          {convLoading && (
            <div style={{ textAlign: 'center', color: '#9CA3AF', fontSize: '13px', padding: '40px' }}>
              Chargement de la conversation…
            </div>
          )}

          {/* Empty state */}
          {!convLoading && messages.length === 0 && (
            <div style={{ textAlign: 'center', padding: '48px 16px' }}>
              <div style={{ fontSize: '42px', marginBottom: '12px' }}>⚖️</div>
              <h2 style={{ fontSize: '20px', fontWeight: 600, color: '#111827', marginBottom: '8px' }}>
                Bonjour{displayName ? `, ${displayName.split(' ')[0]}` : ''} 👋
              </h2>
              <p style={{ fontSize: '14px', color: '#6B7280', maxWidth: 400, margin: '0 auto 28px', lineHeight: 1.6 }}>
                Posez votre question juridique en français ou en arabe. Je vous répondrai sur la base du droit marocain.
              </p>
              {/* Quick prompts */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
                {QUICK_PROMPTS.map((p, i) => (
                  <button
                    key={i}
                    className="client-quick-btn"
                    onClick={() => { setInput(p.question); textareaRef.current?.focus(); }}
                    style={{
                      padding: '8px 16px', borderRadius: '20px', cursor: 'pointer',
                      background: '#fff', border: '1.5px solid #E5E7EB',
                      color: '#374151', fontSize: '13px', fontWeight: 500,
                      transition: 'all 0.15s',
                    }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Message list */}
          {messages.map((msg: Message) => (
            <div key={msg.id} style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
            }}>
              <div style={{ maxWidth: '80%' }}>
                {msg.loading ? (
                  <div className="client-msg-ai" style={{ padding: '14px 18px' }}>
                    <TypingDots />
                  </div>
                ) : msg.role === 'user' ? (
                  <div className="client-msg-user" style={{ padding: '12px 16px', color: '#fff', fontSize: '14px', lineHeight: 1.6 }}>
                    {msg.content}
                  </div>
                ) : (
                  <div>
                    <div className="client-msg-ai" style={{ padding: '16px 18px' }}>
                      {/* Metadata bar */}
                      {msg.metadata && (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
                          {msg.metadata.domain && (
                            <span style={{
                              fontSize: '11px', fontWeight: 600, padding: '2px 9px', borderRadius: '5px',
                              background: `${DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.color ?? '#6B7280'}18`,
                              color: DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.color ?? '#6B7280',
                            }}>
                              {DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.label ?? msg.metadata.domain}
                            </span>
                          )}
                          {msg.metadata.confidence && (
                            <span style={{
                              fontSize: '11px', padding: '2px 9px', borderRadius: '5px',
                              background: CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.bg,
                              color: CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.color,
                            }}>
                              {CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.label}
                            </span>
                          )}
                        </div>
                      )}
                      {/* Content */}
                      <div style={{ fontSize: '14px', lineHeight: 1.7, color: '#111827' }} className="client-markdown">
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                      </div>
                      {/* Citations */}
                      {msg.cited_articles && msg.cited_articles.length > 0 && (
                        <div style={{ marginTop: '10px', display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          {msg.cited_articles.map((a, i) => (
                            <span key={i} style={{
                              padding: '3px 10px', borderRadius: '20px', fontSize: '11px', fontWeight: 500,
                              background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.30)', color: '#92701A',
                            }}>{`${a.law} ${a.article}`.trim()}</span>
                          ))}
                        </div>
                      )}
                    </div>
                    {/* Feedback */}
                    <div style={{ display: 'flex', gap: '6px', marginTop: '6px', paddingLeft: '4px' }}>
                      {[{ icon: '👍', label: 'Utile' }, { icon: '👎', label: 'À améliorer' }].map(({ icon, label }) => (
                        <button key={label} title={label} style={{
                          background: 'none', border: '1px solid #E5E7EB', borderRadius: '6px',
                          padding: '3px 8px', cursor: 'pointer', fontSize: '12px',
                          color: '#9CA3AF', transition: 'all 0.15s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = '#C9A84C'; e.currentTarget.style.color = '#C9A84C'; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = '#E5E7EB'; e.currentTarget.style.color = '#9CA3AF'; }}
                        >{icon}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ))}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input bar ── */}
      <div style={{
        padding: '12px 16px 20px',
        background: '#fff', borderTop: '1px solid #E5E7EB',
        boxShadow: '0 -4px 16px rgba(0,0,0,0.04)',
      }}>
        <div style={{ maxWidth: 720, margin: '0 auto', display: 'flex', gap: '10px', alignItems: 'flex-end' }}>
          <textarea
            ref={textareaRef}
            value={input}
            onChange={e => { setInput(e.target.value); adjustHeight(); }}
            onKeyDown={handleKey}
            placeholder="Posez votre question juridique…"
            rows={1}
            style={{
              flex: 1, padding: '11px 16px', resize: 'none', overflowY: 'hidden',
              border: '1.5px solid #E5E7EB', borderRadius: '12px',
              fontSize: '14px', color: '#111827', outline: 'none',
              fontFamily: 'system-ui, -apple-system, sans-serif', lineHeight: 1.5,
              transition: 'border-color 0.2s', minHeight: '44px',
              background: '#F9F7F2',
            }}
            onFocus={e => (e.target.style.borderColor = '#C9A84C')}
            onBlur={e  => (e.target.style.borderColor = '#E5E7EB')}
          />
          <button
            onClick={handleSend}
            disabled={loading || !input.trim()}
            className="client-send"
            style={{
              width: 44, height: 44, borderRadius: '12px', flexShrink: 0,
              background: loading || !input.trim() ? '#D1D5DB' : '#C9A84C',
              border: 'none', cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
              color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
              transition: 'background 0.2s',
            }}
          >
            <SendIcon />
          </button>
        </div>
        <p style={{ textAlign: 'center', fontSize: '11px', color: '#C9A84C', marginTop: '8px', maxWidth: 720, margin: '8px auto 0' }}>
          Les réponses sont basées sur le droit marocain en vigueur. Consultez un avocat pour des conseils personnalisés.
        </p>

        <div style={{ maxWidth: 720, margin: '8px auto 0', display: 'flex', justifyContent: 'center' }}>
          <button
            onClick={() => setHandoffOpen(true)}
            disabled={!conversationId || handoffSubmitting}
            style={{
              padding: '8px 14px',
              borderRadius: '10px',
              border: '1px solid #E5E7EB',
              background: !conversationId ? '#F3F4F6' : '#FFF',
              color: !conversationId ? '#9CA3AF' : '#9A6D00',
              fontSize: '12.5px',
              fontWeight: 600,
              cursor: !conversationId || handoffSubmitting ? 'not-allowed' : 'pointer',
            }}
          >
            Demander un suivi avec l'avocat
          </button>
        </div>

        {handoffMessage && (
          <p style={{ textAlign: 'center', fontSize: '12px', color: '#6B7280', marginTop: '6px', maxWidth: 720, margin: '6px auto 0' }}>
            {handoffMessage}
          </p>
        )}
      </div>

      {handoffOpen && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.45)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 50,
          padding: '16px',
        }}>
          <div style={{
            width: '100%',
            maxWidth: '500px',
            background: '#fff',
            borderRadius: '14px',
            border: '1px solid #E5E7EB',
            boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
            padding: '18px',
          }}>
            <h3 style={{ fontSize: '16px', color: '#111827', marginBottom: '6px' }}>
              Demande de suivi avocat
            </h3>
            <p style={{ fontSize: '12.5px', color: '#6B7280', marginBottom: '12px' }}>
              Décrivez brièvement pourquoi vous souhaitez un suivi humain.
            </p>

            <div style={{ marginBottom: '10px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                Priorité
              </label>
              <select
                value={handoffPriority}
                onChange={e => setHandoffPriority(e.target.value as HandoffPriority)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  border: '1px solid #E5E7EB',
                  borderRadius: '9px',
                  fontSize: '13px',
                  color: '#111827',
                  background: '#fff',
                }}
              >
                <option value="normal">Normale</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#374151', marginBottom: '6px' }}>
                Motif
              </label>
              <textarea
                value={handoffReason}
                onChange={e => setHandoffReason(e.target.value)}
                placeholder="Exemple: j'ai un délai court pour agir et j'ai besoin d'une validation avocat."
                rows={4}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  padding: '10px 12px',
                  border: '1px solid #E5E7EB',
                  borderRadius: '10px',
                  fontSize: '13px',
                  color: '#111827',
                  resize: 'vertical',
                }}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '14px' }}>
              <button
                onClick={() => setHandoffOpen(false)}
                style={{
                  padding: '8px 12px',
                  borderRadius: '9px',
                  border: '1px solid #E5E7EB',
                  background: '#fff',
                  color: '#6B7280',
                  fontSize: '12.5px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                Annuler
              </button>
              <button
                onClick={submitHandoff}
                disabled={handoffSubmitting || !handoffReason.trim()}
                style={{
                  padding: '8px 12px',
                  borderRadius: '9px',
                  border: 'none',
                  background: handoffSubmitting || !handoffReason.trim() ? '#D1D5DB' : '#C9A84C',
                  color: '#fff',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: handoffSubmitting || !handoffReason.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                {handoffSubmitting ? 'Envoi…' : 'Envoyer la demande'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
