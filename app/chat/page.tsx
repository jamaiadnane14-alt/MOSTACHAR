'use client';
import { useState, useRef, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell';
import { useChat } from '@/hooks/useChat';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG, QUICK_PROMPTS } from '@/lib/api';
import type { Message } from '@/lib/types';

// ── CITATION CARD ─────────────────────────────────────────────
function CitationCard({ law, article, relevance }: { law: string; article: string; relevance: string }) {
  return (
    <div style={{
      background: 'rgba(37,99,235,0.05)',
      border: '1px solid rgba(37,99,235,0.15)',
      borderRadius: '8px',
      padding: '10px 14px',
      marginTop: '8px',
      fontSize: '12px',
    }}>
      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginBottom: '4px' }}>
        <span style={{ color: '#2563EB', fontWeight: 600 }}>{article}</span>
        <span style={{ color: 'rgba(15,23,42,0.25)', fontSize: '10px' }}>•</span>
        <span style={{ color: 'rgba(15,23,42,0.55)', fontFamily: 'var(--font-mono)', fontSize: '11px' }}>{law}</span>
      </div>
      <p style={{ color: 'rgba(15,23,42,0.50)', lineHeight: 1.5, fontSize: '11px' }}>{relevance}</p>
    </div>
  );
}

// ── MESSAGE BUBBLE ────────────────────────────────────────────
function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';

  if (msg.loading) {
    return (
      <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
        <div style={{
          width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
          background: 'rgba(37,99,235,0.08)', border: '1px solid rgba(37,99,235,0.18)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px',
        }}>⚖</div>
        <div style={{
          background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(12px)',
          border: '1px solid rgba(15,23,42,0.08)', borderRadius: '4px 16px 16px 16px',
          padding: '14px 18px', display: 'flex', gap: '6px', alignItems: 'center',
        }}>
          {[0,1,2].map(i => (
            <div key={i} className="typing-dot" style={{
              width: '6px', height: '6px', borderRadius: '50%',
              background: '#2563EB', animationDelay: `${i * 0.2}s`,
            }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', gap: '12px', alignItems: 'flex-start',
      flexDirection: isUser ? 'row-reverse' : 'row',
      animation: 'fadeUp 0.3s ease forwards',
    }}>
      {/* Avatar */}
      <div style={{
        width: '32px', height: '32px', borderRadius: '50%', flexShrink: 0,
        background: isUser ? 'rgba(249,115,22,0.10)' : 'rgba(37,99,235,0.08)',
        border: `1px solid ${isUser ? 'rgba(249,115,22,0.22)' : 'rgba(37,99,235,0.18)'}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: '13px', color: isUser ? '#F97316' : '#2563EB',
      }}>
        {isUser ? '⊙' : '⚖'}
      </div>

      {/* Content */}
      <div style={{ maxWidth: '75%', display: 'flex', flexDirection: 'column', gap: '6px' }}>
        <div style={{
          background: isUser ? 'rgba(249,115,22,0.08)' : 'rgba(255,255,255,0.70)',
          backdropFilter: 'blur(16px)',
          border: `1px solid ${isUser ? 'rgba(249,115,22,0.18)' : 'rgba(15,23,42,0.08)'}`,
          borderRadius: isUser ? '16px 4px 16px 16px' : '4px 16px 16px 16px',
          padding: '14px 18px',
        }}>
          <p style={{
            fontSize: '14px', lineHeight: '1.7', color: 'var(--white)',
            whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)',
          }}>{msg.content}</p>
        </div>

        {/* Metadata badges */}
        {msg.metadata && !isUser && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingLeft: '2px' }}>
            {msg.metadata.domain && (() => {
              const d = DOMAIN_CONFIG[msg.metadata.domain!];
              return (
                <span style={{
                  fontSize: '11px', padding: '3px 8px', borderRadius: '20px',
                  background: `${d.color}12`, border: `1px solid ${d.color}28`,
                  color: d.color, fontWeight: 500,
                }}>{d.emoji} {d.label}</span>
              );
            })()}
            {msg.metadata.confidence && (() => {
              const c = CONFIDENCE_CONFIG[msg.metadata.confidence!];
              return (
                <span style={{
                  fontSize: '11px', padding: '3px 8px', borderRadius: '20px',
                  background: c.bg, border: `1px solid ${c.color}28`,
                  color: c.color, fontWeight: 500,
                }}>◈ {c.label}</span>
              );
            })()}
            {msg.metadata.rag_used !== undefined && (
              <span style={{
                fontSize: '11px', padding: '3px 8px', borderRadius: '20px',
                background: 'rgba(37,99,235,0.06)', border: '1px solid rgba(37,99,235,0.15)',
                color: '#2563EB', fontWeight: 500,
              }}>◫ RAG {msg.metadata.rag_used ? 'actif' : 'inactif'}</span>
            )}
            {msg.metadata.escalation && (
              <span style={{
                fontSize: '11px', padding: '3px 8px', borderRadius: '20px',
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)',
                color: '#EF4444', fontWeight: 600,
              }}>🚨 Escalade recommandée</span>
            )}
          </div>
        )}

        <span style={{ fontSize: '10px', color: 'rgba(15,23,42,0.30)', paddingLeft: '2px' }}>
          {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

// ── CHAT PAGE ─────────────────────────────────────────────────
export default function ChatPage() {
  const { messages, loading, language, setLanguage, sendMessage, clearChat, bottomRef } = useChat();
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const isEmpty = messages.length === 0;

  const handleSend = () => {
    if (!input.trim() || loading) return;
    sendMessage(input.trim());
    setInput('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleResize = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 160) + 'px';
  };

  return (
    <AppShell>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>

        {/* Header */}
        <header style={{
          padding: '20px 32px', display: 'flex', alignItems: 'center',
          justifyContent: 'space-between', flexShrink: 0,
          borderBottom: '1px solid rgba(15,23,42,0.06)',
          background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(12px)',
        }}>
          <div>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '22px', fontWeight: 400, color: 'var(--white)', letterSpacing: '0.02em' }}>
              Assistant Juridique
            </h1>
            <p style={{ fontSize: '12px', color: 'rgba(15,23,42,0.45)', marginTop: '2px' }}>
              Basé sur le droit marocain · {messages.filter(m => m.role === 'user').length} question{messages.filter(m => m.role === 'user').length !== 1 ? 's' : ''} ce session
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            {/* Language toggle */}
            <div style={{
              display: 'flex', background: 'rgba(15,23,42,0.03)',
              border: '1px solid rgba(15,23,42,0.08)', borderRadius: '8px', padding: '3px',
            }}>
              {(['fr', 'ar'] as const).map(lang => (
                <button key={lang} onClick={() => setLanguage(lang)} style={{
                  padding: '5px 12px', borderRadius: '6px', cursor: 'pointer',
                  fontSize: '12px', fontWeight: 500, transition: 'all 0.2s',
                  background: language === lang ? 'rgba(37,99,235,0.10)' : 'transparent',
                  color: language === lang ? '#2563EB' : 'rgba(15,23,42,0.40)',
                  border: language === lang ? '1px solid rgba(37,99,235,0.20)' : '1px solid transparent',
                }}>{lang === 'fr' ? 'Français' : 'العربية'}</button>
              ))}
            </div>
            {messages.length > 0 && (
              <button onClick={clearChat} style={{
                padding: '6px 14px', borderRadius: '8px', border: '1px solid rgba(15,23,42,0.08)',
                background: 'rgba(15,23,42,0.03)', color: 'rgba(15,23,42,0.50)',
                fontSize: '12px', cursor: 'pointer',
              }}>Effacer</button>
            )}
          </div>
        </header>

        {/* Messages area */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Empty state */}
          {isEmpty && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '32px', paddingTop: '60px' }}>
              <div style={{ textAlign: 'center' }}>
                <div style={{
                  width: '72px', height: '72px', margin: '0 auto 20px',
                  background: 'rgba(37,99,235,0.06)', border: '1px solid rgba(37,99,235,0.15)',
                  borderRadius: '20px', display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '32px', boxShadow: '0 4px 24px rgba(37,99,235,0.08)',
                }}>⚖</div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: 'var(--white)', marginBottom: '8px' }}>
                  Posez votre question juridique
                </h2>
                <p style={{ fontSize: '14px', color: 'rgba(15,23,42,0.50)', maxWidth: '420px', lineHeight: 1.6 }}>
                  Le système analysera votre question, interrogera les textes de loi marocains et vous répondra avec des citations précises.
                </p>
              </div>

              {/* Quick prompts */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', maxWidth: '640px' }}>
                {QUICK_PROMPTS.map((p, i) => (
                  <button key={i} onClick={() => sendMessage(p.question)} style={{
                    padding: '8px 16px', borderRadius: '20px',
                    background: 'rgba(255,255,255,0.70)', border: '1px solid rgba(15,23,42,0.08)',
                    color: 'rgba(15,23,42,0.60)', fontSize: '12px', cursor: 'pointer',
                    transition: 'all 0.2s', fontFamily: 'var(--font-body)',
                    boxShadow: '0 1px 4px rgba(15,23,42,0.04)',
                  }}
                  onMouseEnter={e => { (e.target as HTMLElement).style.background = 'rgba(37,99,235,0.06)'; (e.target as HTMLElement).style.borderColor = 'rgba(37,99,235,0.20)'; (e.target as HTMLElement).style.color = '#2563EB'; }}
                  onMouseLeave={e => { (e.target as HTMLElement).style.background = 'rgba(255,255,255,0.70)'; (e.target as HTMLElement).style.borderColor = 'rgba(15,23,42,0.08)'; (e.target as HTMLElement).style.color = 'rgba(15,23,42,0.60)'; }}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
          <div ref={bottomRef} />
        </div>

        {/* Input bar */}
        <div style={{
          padding: '20px 32px 28px', flexShrink: 0,
          background: 'rgba(255,255,255,0.75)', backdropFilter: 'blur(16px)',
          borderTop: '1px solid rgba(15,23,42,0.06)',
        }}>
          <div style={{
            display: 'flex', gap: '12px', alignItems: 'flex-end',
            background: 'rgba(255,255,255,0.85)', backdropFilter: 'blur(20px)',
            border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px',
            padding: '12px 16px',
            boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
            transition: 'box-shadow 0.3s',
          }}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); handleResize(); }}
              onKeyDown={handleKey}
              placeholder={language === 'ar' ? 'اطرح سؤالك القانوني...' : 'Posez votre question juridique...'}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              rows={1}
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                color: 'var(--white)', fontSize: '14px', fontFamily: language === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                lineHeight: 1.6, resize: 'none', minHeight: '24px', maxHeight: '160px',
              }}
            />
            <button onClick={handleSend} disabled={!input.trim() || loading} style={{
              width: '40px', height: '40px', borderRadius: '10px', border: 'none',
              background: input.trim() && !loading ? 'linear-gradient(135deg, #2563EB, #06B6D4)' : 'rgba(15,23,42,0.06)',
              color: input.trim() && !loading ? '#ffffff' : 'rgba(15,23,42,0.25)',
              cursor: input.trim() && !loading ? 'pointer' : 'default',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '16px', flexShrink: 0, transition: 'all 0.2s',
              boxShadow: input.trim() && !loading ? '0 4px 16px rgba(37,99,235,0.25)' : 'none',
            }}>➤</button>
          </div>
          <p style={{ fontSize: '11px', color: 'rgba(15,23,42,0.30)', textAlign: 'center', marginTop: '10px' }}>
            À titre informatif uniquement · Consultez un avocat pour votre situation spécifique
          </p>
        </div>
      </div>
    </AppShell>
  );
}
