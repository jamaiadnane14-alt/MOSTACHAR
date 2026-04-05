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
import MarbleBackground from '@/components/layout/MarbleBackground';
import ScalesOfJustice from '@/components/icons/ScalesOfJustice';

/* ── gold glow shared with TopBar ── */
const GOLD_SHADOW = '0 0 6px rgba(201,168,76,1), 0 0 16px rgba(201,168,76,0.75), 0 0 32px rgba(201,168,76,0.45)';

const QUICK_PROMPTS = [
  { label: 'Licenciement',   question: 'Quelles sont les conditions légales pour un licenciement au Maroc ?' },
  { label: 'Divorce',        question: 'Quels sont mes droits en cas de divorce selon la Moudawwana ?' },
  { label: 'Loyer impayé',   question: 'Que faire si mon locataire ne paie pas son loyer au Maroc ?' },
  { label: 'Créer une SARL', question: 'Quelles sont les étapes pour créer une SARL au Maroc ?' },
];

const HANDOFF_LABEL: Record<HandoffStatus, string> = {
  requested: 'Avocat: en attente',
  in_review: 'Avocat: en cours',
  resolved:  'Avocat: traitée',
  closed:    'Avocat: clôturée',
};

/* ── tiny reusable nav button ── */
function NavBtn({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '6px 14px', borderRadius: 8, cursor: 'pointer',
        background: 'transparent', border: '1px solid rgba(201,168,76,0.25)',
        color: 'rgba(255,255,255,0.65)', fontSize: 12.5,
        fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
        transition: 'all 0.2s', textShadow: GOLD_SHADOW,
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.background = 'rgba(201,168,76,0.12)';
        el.style.borderColor = 'rgba(201,168,76,0.5)';
        el.style.color = '#e4cf8e';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLButtonElement;
        el.style.background = 'transparent';
        el.style.borderColor = 'rgba(201,168,76,0.25)';
        el.style.color = 'rgba(255,255,255,0.65)';
      }}
    >
      {label}
    </button>
  );
}

export default function ClientChatPage() {
  const router  = useRouter();
  const { user, profile } = useAuth();
  const { messages, loading, convLoading, conversationId, sendMessage, clearChat, bottomRef } = useChat();

  const [input,             setInput]             = useState('');
  const [inputFocused,      setInputFocused]      = useState(false);
  const [handoffOpen,       setHandoffOpen]       = useState(false);
  const [handoffReason,     setHandoffReason]     = useState('');
  const [handoffPriority,   setHandoffPriority]   = useState<HandoffPriority>('normal');
  const [handoffSubmitting, setHandoffSubmitting] = useState(false);
  const [handoffStatus,     setHandoffStatus]     = useState<HandoffStatus | null>(null);
  const [handoffMessage,    setHandoffMessage]    = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!conversationId) { setHandoffStatus(null); setHandoffMessage(''); return; }
    getConversationHandoff(conversationId)
      .then(data => setHandoffStatus(data?.status ?? null))
      .catch(() => setHandoffStatus(null));
  }, [conversationId]);

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
    await sendMessage(q);
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const adjustHeight = () => {
    const el = textareaRef.current;
    if (el) { el.style.height = 'auto'; el.style.height = `${Math.min(el.scrollHeight, 140)}px`; }
  };

  const handleSignOut = async () => { await signOut(); router.push('/client/login'); };

  const submitHandoff = async () => {
    if (!conversationId) { setHandoffMessage('Envoyez un premier message pour créer la conversation.'); return; }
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
    } finally { setHandoffSubmitting(false); }
  };

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials    = displayName
    ? displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)
    : 'U';

  const isResolved = handoffStatus === 'resolved' || handoffStatus === 'closed';

  return (
    <>
      <MarbleBackground />

      <div style={{
        position: 'relative', zIndex: 1,
        height: '100vh', display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>

        {/* ══ HEADER ══ */}
        <header style={{
          height: 64, flexShrink: 0,
          background: 'linear-gradient(135deg, #0f1a30 0%, #1a2744 60%, #253a5e 100%)',
          borderBottom: '1px solid rgba(201,168,76,0.3)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '0 28px', position: 'relative', zIndex: 10,
        }}>
          {/* gold accent line */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0, height: 1,
            background: 'linear-gradient(90deg, transparent, #c9a84c, transparent)',
          }} />

          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <ScalesOfJustice size={36} />
            <div>
              <div style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: 16, fontWeight: 700, color: '#c9a84c',
                letterSpacing: '2px', lineHeight: 1.1, textShadow: GOLD_SHADOW,
              }}>AL MOUSTACHAAR</div>
              <div style={{
                fontFamily: "'Cormorant Garamond', serif",
                fontSize: 10, color: '#e4cf8e', letterSpacing: '4px',
                textTransform: 'uppercase', opacity: 0.8, lineHeight: 1,
                textShadow: GOLD_SHADOW,
              }}>المستشار القانوني</div>
            </div>
          </div>

          {/* Right actions — same as before, restyled */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>

            {/* Handoff status badge */}
            {handoffStatus && (
              <span style={{
                fontSize: 11, fontWeight: 600, padding: '4px 12px',
                borderRadius: 999, whiteSpace: 'nowrap',
                background: isResolved ? 'rgba(16,185,129,0.15)' : 'rgba(201,168,76,0.15)',
                border: `1px solid ${isResolved ? 'rgba(16,185,129,0.4)' : 'rgba(201,168,76,0.4)'}`,
                color: isResolved ? '#34d399' : '#e4cf8e',
                fontFamily: "'DM Sans', sans-serif",
                textShadow: isResolved
                  ? '0 0 8px rgba(16,185,129,0.6)'
                  : '0 0 8px rgba(201,168,76,0.6)',
              }}>
                {HANDOFF_LABEL[handoffStatus]}
              </span>
            )}

            {messages.length > 0 && (
              <NavBtn label="+ Nouvelle consultation" onClick={clearChat} />
            )}
            <NavBtn label="Historique"   onClick={() => router.push('/client/history')} />
            <NavBtn label="Inbox avocat" onClick={() => router.push('/client/inbox')} />

            {/* User avatar + logout */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 4 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: 'linear-gradient(135deg, #c9a84c, #a88632)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>
                <span style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 12, fontWeight: 700, color: '#0f1a30',
                  textShadow: '0 0 6px rgba(201,168,76,1)',
                }}>{initials}</span>
              </div>
              <button
                onClick={handleSignOut}
                title="Se déconnecter"
                style={{
                  background: 'transparent', border: 'none', cursor: 'pointer',
                  color: 'rgba(255,255,255,0.4)', padding: 4, display: 'flex',
                  transition: 'color 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.color = '#e4cf8e')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(255,255,255,0.4)')}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                  <polyline points="16 17 21 12 16 7"/>
                  <line x1="21" y1="12" x2="9" y2="12"/>
                </svg>
              </button>
            </div>
          </div>
        </header>

        {/* ══ MESSAGES ══ */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px 24px 16px' }} className="chat-scroll">
          <div style={{ maxWidth: 740, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 20 }}>

            {convLoading && (
              <div style={{
                textAlign: 'center', color: 'rgba(201,168,76,0.55)',
                fontSize: 13, padding: '40px',
                fontFamily: "'DM Sans', sans-serif",
              }}>
                Chargement de la conversation…
              </div>
            )}

            {/* ── Empty / welcome state ── */}
            {!convLoading && messages.length === 0 && (
              <div style={{
                textAlign: 'center', padding: '48px 16px',
                animation: 'fadeUp 0.5s ease forwards',
              }}>
                <div className="scales-float" style={{ display: 'inline-block', marginBottom: 20 }}>
                  <ScalesOfJustice size={72} />
                </div>

                <h2 style={{
                  fontFamily: "'Playfair Display', serif",
                  fontSize: 28, fontWeight: 600, color: '#1a2744',
                  marginBottom: 6, lineHeight: 1.25,
                  textShadow: '0 0 8px rgba(201,168,76,0.95), 0 0 24px rgba(201,168,76,0.65), 0 0 48px rgba(201,168,76,0.35)',
                }}>
                  Bonjour{displayName ? `, ${displayName.split(' ')[0]}` : ''}&nbsp;👋
                </h2>
                <p style={{
                  fontFamily: "'Cormorant Garamond', serif",
                  fontSize: 16, color: '#5a5a5a',
                  maxWidth: 400, margin: '0 auto 28px', lineHeight: 1.6,
                  textShadow: '0 0 10px rgba(201,168,76,0.70), 0 0 24px rgba(201,168,76,0.40)',
                }}>
                  Posez votre question juridique en français ou en arabe. Je vous répondrai sur la base du droit marocain.
                </p>

                {/* Quick prompt chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, justifyContent: 'center' }}>
                  {QUICK_PROMPTS.map((p, i) => (
                    <button
                      key={i}
                      onClick={() => { setInput(p.question); textareaRef.current?.focus(); }}
                      style={{
                        padding: '10px 20px', borderRadius: 50, cursor: 'pointer',
                        background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(12px)',
                        border: '1px solid #d4ccc0', color: '#1a2744',
                        fontSize: 13, fontFamily: "'DM Sans', sans-serif", fontWeight: 500,
                        transition: 'all 0.25s', whiteSpace: 'nowrap',
                      }}
                      onMouseEnter={e => {
                        const el = e.currentTarget as HTMLButtonElement;
                        el.style.borderColor = '#c9a84c';
                        el.style.background = '#f5ecce';
                        el.style.transform = 'translateY(-2px)';
                        el.style.boxShadow = '0 6px 20px rgba(201,168,76,0.15)';
                      }}
                      onMouseLeave={e => {
                        const el = e.currentTarget as HTMLButtonElement;
                        el.style.borderColor = '#d4ccc0';
                        el.style.background = 'rgba(255,255,255,0.72)';
                        el.style.transform = 'translateY(0)';
                        el.style.boxShadow = 'none';
                      }}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* ── Message list ── */}
            {messages.map((msg: Message) => {
              const isUser = msg.role === 'user';

              /* Loading bubble */
              if (msg.loading) return (
                <div key={msg.id} style={{ display: 'flex', justifyContent: 'flex-start' }}>
                  <div style={{
                    padding: '14px 18px', borderRadius: '4px 18px 18px 18px',
                    background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(16px)',
                    border: '1px solid rgba(0,0,0,0.06)',
                    display: 'flex', gap: 5, alignItems: 'center',
                  }}>
                    {[0,1,2].map(i => (
                      <div key={i} className="typing-dot" style={{
                        width: 6, height: 6, borderRadius: '50%', background: '#c9a84c',
                        animationDelay: `${i * 0.2}s`,
                      }} />
                    ))}
                  </div>
                </div>
              );

              return (
                <div key={msg.id} style={{
                  display: 'flex',
                  justifyContent: isUser ? 'flex-end' : 'flex-start',
                  animation: 'fadeUp 0.3s ease forwards',
                }}>
                  <div style={{ maxWidth: '80%', display: 'flex', flexDirection: 'column', gap: 6 }}>

                    {isUser ? (
                      /* User bubble — navy gradient */
                      <div style={{
                        padding: '12px 18px', lineHeight: 1.65, fontSize: 14,
                        borderRadius: '18px 4px 18px 18px',
                        background: 'linear-gradient(135deg, #1a2744, #253a5e)',
                        color: '#fff', border: '1px solid rgba(201,168,76,0.2)',
                        boxShadow: '0 4px 20px rgba(26,39,68,0.2)',
                        fontFamily: "'DM Sans', sans-serif", whiteSpace: 'pre-wrap',
                      }}>
                        {msg.content}
                      </div>
                    ) : (
                      /* AI bubble — glassmorphism */
                      <div>
                        <div style={{
                          padding: '16px 18px', lineHeight: 1.7, fontSize: 14,
                          borderRadius: '4px 18px 18px 18px',
                          background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(16px)',
                          WebkitBackdropFilter: 'blur(16px)',
                          border: '1px solid rgba(0,0,0,0.06)',
                          boxShadow: '0 2px 12px rgba(0,0,0,0.04)',
                          color: '#1a1a1a', fontFamily: "'DM Sans', sans-serif",
                        }}>
                          {/* Metadata badges */}
                          {msg.metadata && (
                            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                              {msg.metadata.domain && (
                                <span style={{
                                  fontSize: 11, fontWeight: 600, padding: '2px 9px', borderRadius: 5,
                                  background: `${DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.color ?? '#6B7280'}18`,
                                  color: DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.color ?? '#6B7280',
                                  fontFamily: "'DM Sans', sans-serif",
                                }}>
                                  {DOMAIN_CONFIG[msg.metadata.domain as keyof typeof DOMAIN_CONFIG]?.label ?? msg.metadata.domain}
                                </span>
                              )}
                              {msg.metadata.confidence && (
                                <span style={{
                                  fontSize: 11, padding: '2px 9px', borderRadius: 5,
                                  background: CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.bg,
                                  color: CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.color,
                                  fontFamily: "'DM Sans', sans-serif",
                                }}>
                                  {CONFIDENCE_CONFIG[msg.metadata.confidence as keyof typeof CONFIDENCE_CONFIG]?.label}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Markdown content */}
                          <div className="markdown-ai">
                            <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
                          </div>

                          {/* Citations */}
                          {msg.cited_articles && msg.cited_articles.length > 0 && (
                            <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                              {msg.cited_articles.map((a, i) => (
                                <span key={i} style={{
                                  padding: '4px 12px', borderRadius: 50, fontSize: 11, fontWeight: 600,
                                  background: i === 0
                                    ? 'linear-gradient(135deg, #c9a84c, #b89530)'
                                    : i % 2 === 0
                                      ? '#1a2744'
                                      : 'transparent',
                                  border: i % 2 === 0
                                    ? '1px solid rgba(201,168,76,0.3)'
                                    : '1px solid #c9a84c',
                                  color: i === 0 ? '#0f1a30' : i % 2 === 0 ? '#e4cf8e' : '#1a2744',
                                  fontFamily: "'DM Sans', sans-serif",
                                  cursor: 'pointer', transition: 'all 0.2s',
                                }}>
                                  {`${a.law} ${a.article}`.trim()}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Feedback buttons — kept exactly as before */}
                        <div style={{ display: 'flex', gap: 6, marginTop: 6, paddingLeft: 4 }}>
                          {[{ icon: '👍', label: 'Utile' }, { icon: '👎', label: 'À améliorer' }].map(({ icon, label }) => (
                            <button key={label} title={label} style={{
                              background: 'rgba(255,255,255,0.60)', backdropFilter: 'blur(8px)',
                              border: '1px solid rgba(201,168,76,0.20)', borderRadius: 6,
                              padding: '3px 10px', cursor: 'pointer', fontSize: 12,
                              color: '#5a5a5a', transition: 'all 0.2s',
                              fontFamily: "'DM Sans', sans-serif",
                            }}
                            onMouseEnter={e => {
                              const el = e.currentTarget as HTMLButtonElement;
                              el.style.borderColor = '#c9a84c';
                              el.style.color = '#c9a84c';
                              el.style.background = 'rgba(201,168,76,0.08)';
                            }}
                            onMouseLeave={e => {
                              const el = e.currentTarget as HTMLButtonElement;
                              el.style.borderColor = 'rgba(201,168,76,0.20)';
                              el.style.color = '#5a5a5a';
                              el.style.background = 'rgba(255,255,255,0.60)';
                            }}
                            >{icon}</button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            <div ref={bottomRef} />
          </div>
        </div>

        {/* ══ INPUT AREA ══ */}
        <div style={{
          padding: '12px 24px 20px', flexShrink: 0,
          background: 'rgba(244,240,234,0.80)', backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(201,168,76,0.12)',
        }}>
          <div style={{ maxWidth: 740, margin: '0 auto' }}>

            {/* Input wrapper */}
            <div style={{
              display: 'flex', alignItems: 'flex-end', gap: 10,
              background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(20px)',
              border: `1.5px solid ${inputFocused ? '#c9a84c' : '#d4ccc0'}`,
              borderRadius: 20, padding: '10px 10px 10px 22px',
              boxShadow: inputFocused
                ? '0 4px 30px rgba(201,168,76,0.15), 0 0 0 3px rgba(201,168,76,0.08)'
                : '0 4px 24px rgba(0,0,0,0.04)',
              transition: 'border-color 0.3s, box-shadow 0.3s',
            }}>
              <textarea
                ref={textareaRef}
                value={input}
                onChange={e => { setInput(e.target.value); adjustHeight(); }}
                onKeyDown={handleKey}
                onFocus={() => setInputFocused(true)}
                onBlur={() => setInputFocused(false)}
                placeholder="Posez votre question juridique…"
                rows={1}
                style={{
                  flex: 1, border: 'none', background: 'transparent', outline: 'none',
                  fontSize: 15, fontFamily: "'DM Sans', sans-serif", color: '#1a1a1a',
                  lineHeight: 1.6, resize: 'none', minHeight: 24, maxHeight: 140, padding: 0,
                }}
              />
              <button
                onClick={handleSend}
                disabled={loading || !input.trim()}
                style={{
                  width: 42, height: 42, borderRadius: 14, border: 'none', flexShrink: 0,
                  background: loading || !input.trim()
                    ? 'rgba(201,168,76,0.35)'
                    : 'linear-gradient(135deg, #c9a84c, #a88632)',
                  cursor: loading || !input.trim() ? 'not-allowed' : 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 3px 12px rgba(201,168,76,0.15)', transition: 'all 0.25s',
                }}
                onMouseEnter={e => {
                  if (!loading && input.trim()) {
                    const el = e.currentTarget as HTMLButtonElement;
                    el.style.transform = 'translateY(-1px)';
                    el.style.boxShadow = '0 6px 20px rgba(201,168,76,0.35)';
                  }
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.transform = 'translateY(0)';
                  el.style.boxShadow = '0 3px 12px rgba(201,168,76,0.15)';
                }}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f1a30" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              </button>
            </div>

            {/* Disclaimer */}
            <p style={{
              textAlign: 'center', fontSize: 11,
              color: 'rgba(201,168,76,0.65)', marginTop: 8,
              fontFamily: "'DM Sans', sans-serif",
            }}>
              Les réponses sont basées sur le droit marocain en vigueur. Consultez un avocat pour des conseils personnalisés.
            </p>

            {/* Handoff request button */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 8 }}>
              <button
                onClick={() => setHandoffOpen(true)}
                disabled={!conversationId || handoffSubmitting}
                style={{
                  padding: '8px 18px', borderRadius: 10, cursor: !conversationId || handoffSubmitting ? 'not-allowed' : 'pointer',
                  background: !conversationId ? 'rgba(255,255,255,0.40)' : 'rgba(255,255,255,0.72)',
                  backdropFilter: 'blur(12px)',
                  border: `1px solid ${!conversationId ? 'rgba(201,168,76,0.10)' : 'rgba(201,168,76,0.30)'}`,
                  color: !conversationId ? 'rgba(201,168,76,0.35)' : '#a88632',
                  fontSize: 12.5, fontFamily: "'DM Sans', sans-serif", fontWeight: 600,
                  transition: 'all 0.25s',
                }}
                onMouseEnter={e => {
                  if (!conversationId || handoffSubmitting) return;
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.borderColor = '#c9a84c';
                  el.style.boxShadow = '0 4px 16px rgba(201,168,76,0.15)';
                }}
                onMouseLeave={e => {
                  const el = e.currentTarget as HTMLButtonElement;
                  el.style.borderColor = !conversationId ? 'rgba(201,168,76,0.10)' : 'rgba(201,168,76,0.30)';
                  el.style.boxShadow = 'none';
                }}
              >
                Demander un suivi avec l'avocat
              </button>
            </div>

            {handoffMessage && (
              <p style={{
                textAlign: 'center', fontSize: 12, marginTop: 6,
                color: 'rgba(90,90,90,0.7)', fontFamily: "'DM Sans', sans-serif",
              }}>
                {handoffMessage}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ══ HANDOFF MODAL — same actions, restyled ══ */}
      {handoffOpen && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: 50,
          background: 'rgba(15,26,48,0.65)', backdropFilter: 'blur(6px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}>
          <div style={{
            width: '100%', maxWidth: 500,
            background: 'rgba(255,255,255,0.88)', backdropFilter: 'blur(20px)',
            borderRadius: 18, border: '1px solid rgba(201,168,76,0.25)',
            boxShadow: '0 24px 60px rgba(15,26,48,0.30)', padding: 24,
          }}>
            <h3 style={{
              fontFamily: "'Playfair Display', serif",
              fontSize: 18, color: '#1a2744', marginBottom: 6,
              textShadow: '0 0 12px rgba(201,168,76,0.40)',
            }}>
              Demande de suivi avocat
            </h3>
            <p style={{
              fontSize: 13, color: '#5a5a5a', marginBottom: 16,
              fontFamily: "'DM Sans', sans-serif",
            }}>
              Décrivez brièvement pourquoi vous souhaitez un suivi humain.
            </p>

            {/* Priority */}
            <div style={{ marginBottom: 12 }}>
              <label style={{
                display: 'block', fontSize: 12, fontWeight: 600,
                color: '#1a2744', marginBottom: 6, fontFamily: "'DM Sans', sans-serif",
              }}>Priorité</label>
              <select
                value={handoffPriority}
                onChange={e => setHandoffPriority(e.target.value as HandoffPriority)}
                style={{
                  width: '100%', padding: '9px 12px',
                  border: '1.5px solid #d4ccc0', borderRadius: 10,
                  fontSize: 13, color: '#1a1a1a', background: 'rgba(255,255,255,0.80)',
                  fontFamily: "'DM Sans', sans-serif", outline: 'none',
                }}
              >
                <option value="normal">Normale</option>
                <option value="urgent">Urgente</option>
              </select>
            </div>

            {/* Reason */}
            <div>
              <label style={{
                display: 'block', fontSize: 12, fontWeight: 600,
                color: '#1a2744', marginBottom: 6, fontFamily: "'DM Sans', sans-serif",
              }}>Motif</label>
              <textarea
                value={handoffReason}
                onChange={e => setHandoffReason(e.target.value)}
                placeholder="Exemple: j'ai un délai court pour agir et j'ai besoin d'une validation avocat."
                rows={4}
                style={{
                  width: '100%', boxSizing: 'border-box', padding: '10px 14px',
                  border: '1.5px solid #d4ccc0', borderRadius: 10,
                  fontSize: 13, color: '#1a1a1a', resize: 'vertical',
                  background: 'rgba(255,255,255,0.80)', fontFamily: "'DM Sans', sans-serif",
                  outline: 'none',
                }}
                onFocus={e => (e.target.style.borderColor = '#c9a84c')}
                onBlur={e  => (e.target.style.borderColor = '#d4ccc0')}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
              <button
                onClick={() => setHandoffOpen(false)}
                style={{
                  padding: '9px 16px', borderRadius: 10,
                  border: '1px solid #d4ccc0', background: 'transparent',
                  color: '#5a5a5a', fontSize: 13, fontWeight: 600, cursor: 'pointer',
                  fontFamily: "'DM Sans', sans-serif", transition: 'all 0.2s',
                }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = '#c9a84c')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = '#d4ccc0')}
              >
                Annuler
              </button>
              <button
                onClick={submitHandoff}
                disabled={handoffSubmitting || !handoffReason.trim()}
                style={{
                  padding: '9px 16px', borderRadius: 10, border: 'none',
                  background: handoffSubmitting || !handoffReason.trim()
                    ? 'rgba(201,168,76,0.35)'
                    : 'linear-gradient(135deg, #c9a84c, #a88632)',
                  color: handoffSubmitting || !handoffReason.trim() ? 'rgba(255,255,255,0.5)' : '#0f1a30',
                  fontSize: 13, fontWeight: 700, cursor: handoffSubmitting || !handoffReason.trim() ? 'not-allowed' : 'pointer',
                  fontFamily: "'DM Sans', sans-serif", transition: 'all 0.25s',
                  boxShadow: '0 3px 12px rgba(201,168,76,0.20)',
                }}
              >
                {handoffSubmitting ? 'Envoi…' : 'Envoyer la demande'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
