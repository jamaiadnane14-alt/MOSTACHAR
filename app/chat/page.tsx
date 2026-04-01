'use client';
import { useState, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import AppShell from '@/components/layout/AppShell';
import { useChat } from '@/hooks/useChat';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG, QUICK_PROMPTS } from '@/lib/api';
import type { Message } from '@/lib/types';

const CATEGORY_TABS = [
  { label: 'Travail',     icon: '💼' },
  { label: 'Sociétés',   icon: '🏢' },
  { label: 'Immobilier', icon: '🏠' },
  { label: 'Famille',    icon: '⚖' },
  { label: 'Plus',       icon: '⊞' },
];

function CitationPill({ text, variant }: { text: string; variant: 'dark' | 'gold' }) {
  return (
    <span style={{
      display: 'inline-block', padding: '4px 11px', borderRadius: '20px',
      fontSize: '11px', fontWeight: 500, whiteSpace: 'nowrap',
      ...(variant === 'gold'
        ? { background: 'rgba(201,168,76,0.12)', border: '1px solid rgba(201,168,76,0.40)', color: '#C9A84C' }
        : { background: 'rgba(13,27,62,0.09)', border: '1px solid rgba(13,27,62,0.18)', color: '#1A2E6E' }),
    }}>{text}</span>
  );
}

function BubbleActions() {
  const actions = [
    { label: 'Copier', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg> },
    { label: 'Enregistrer', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg> },
    { label: 'Partager', icon: <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg> },
  ];
  return (
    <div style={{ display: 'flex', gap: '6px', paddingLeft: '2px', marginTop: '6px', flexWrap: 'wrap' }}>
      {actions.map(({ label, icon }, i) => (
        <button key={i} style={{
          display: 'flex', alignItems: 'center', gap: '5px',
          padding: '4px 10px', borderRadius: '20px',
          background: 'rgba(255,255,255,0.88)', border: '1px solid rgba(0,0,0,0.10)',
          color: '#374151', fontSize: '11.5px', fontWeight: 500,
          cursor: 'pointer', lineHeight: 1, transition: 'all 0.15s',
          fontFamily: 'var(--font-body)', boxShadow: '0 1px 4px rgba(0,0,0,0.10)',
        }}
        onMouseEnter={e => { e.currentTarget.style.background = '#C9A84C'; e.currentTarget.style.color = '#0D1B3E'; e.currentTarget.style.borderColor = 'transparent'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.88)'; e.currentTarget.style.color = '#374151'; e.currentTarget.style.borderColor = 'rgba(0,0,0,0.10)'; }}
        >{icon}<span>{label}</span></button>
      ))}
    </div>
  );
}

function ScalesIcon({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#C9A84C" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3v18"/><path d="M3 9h18"/><path d="M6 3h12"/><path d="M3 21h18"/>
      <path d="M6 9l-3 6a3 3 0 0 0 6 0L6 9z"/><path d="M18 9l-3 6a3 3 0 0 0 6 0L18 9z"/>
    </svg>
  );
}

function MessageBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';

  if (msg.loading) {
    return (
      <div style={{ display: 'flex', gap: '10px', alignItems: 'flex-start' }}>
        <div className="icon-frame-circle" style={{ width: '34px', height: '34px', flexShrink: 0 }}>
          <ScalesIcon size={16} />
        </div>
        <div style={{
          background: '#FFFFFF', border: '1px solid rgba(37,99,235,0.08)',
          borderLeft: '3px solid rgba(201,168,76,0.60)',
          borderRadius: '4px 16px 16px 16px', padding: '14px 18px',
          display: 'flex', gap: '6px', alignItems: 'center',
          boxShadow: '0 4px 20px rgba(37,99,235,0.06)',
        }}>
          {[0,1,2].map(i => (
            <div key={i} className="typing-dot" style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#C9A84C', animationDelay: `${i * 0.2}s` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{
      display: 'flex', gap: '10px', alignItems: 'flex-start',
      flexDirection: isUser ? 'row-reverse' : 'row',
      animation: 'fadeUp 0.3s ease forwards',
    }}>
      <div className="icon-frame-circle" style={{
        width: '34px', height: '34px', flexShrink: 0,
        background: isUser
          ? 'radial-gradient(circle at 35% 35%, rgba(201,168,76,0.20) 0%, rgba(13,27,62,0.92) 100%)'
          : 'radial-gradient(circle at 35% 35%, rgba(201,168,76,0.15) 0%, rgba(13,27,62,0.95) 100%)',
      }}>
        {isUser ? <span style={{ fontSize: '13px', color: '#C9A84C' }}>⊙</span> : <ScalesIcon size={15} />}
      </div>

      {/* className="msg-content" — max-width and flex layout defined in CSS */}
      <div className="msg-content">
        {isUser ? (
          <div style={{
            background: '#ffffff', border: '1px solid rgba(201,168,76,0.18)',
            borderRadius: '18px 10px 18px 18px', padding: '12px 16px',
            boxShadow: '0 4px 16px rgba(37,99,235,0.08), 0 1px 3px rgba(37,99,235,0.04)',
          }}>
            <p style={{ fontSize: '14px', lineHeight: '1.65', color: '#0D1B3E', whiteSpace: 'pre-wrap', fontFamily: 'var(--font-body)' }}>{msg.content}</p>
          </div>
        ) : (
          <div style={{
            background: '#FFFFFF', border: '1px solid rgba(37,99,235,0.08)',
            borderLeft: '3px solid rgba(201,168,76,0.65)',
            borderRadius: '12px 18px 18px 18px',
            padding: '14px 18px',
            boxShadow: '0 4px 16px rgba(37,99,235,0.06), 0 1px 4px rgba(37,99,235,0.04)',
          }}>
            <div className="markdown-ai">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
            </div>
          </div>
        )}

        {!isUser && <BubbleActions />}

        {msg.cited_articles && msg.cited_articles.length > 0 && !isUser && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingLeft: '2px' }}>
            {msg.cited_articles.map((c, i) => (
              <CitationPill key={i} text={`${c.law} ${c.article}`} variant={i === msg.cited_articles!.length - 1 ? 'gold' : 'dark'} />
            ))}
          </div>
        )}

        {msg.metadata && !isUser && (
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', paddingLeft: '2px' }}>
            {msg.metadata.domain && (() => {
              const d = DOMAIN_CONFIG[msg.metadata.domain!];
              return <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '20px', background: 'rgba(201,168,76,0.08)', border: '1px solid rgba(201,168,76,0.22)', color: '#C9A84C', fontWeight: 500 }}>{d.emoji} {d.label}</span>;
            })()}
            {msg.metadata.confidence && (() => {
              const c = CONFIDENCE_CONFIG[msg.metadata.confidence!];
              return <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '20px', background: c.bg, border: `1px solid ${c.color}28`, color: c.color, fontWeight: 500 }}>◈ {c.label}</span>;
            })()}
            {msg.metadata.escalation && (
              <span style={{ fontSize: '11px', padding: '3px 9px', borderRadius: '20px', background: 'rgba(212,144,10,0.12)', border: '1px solid rgba(212,144,10,0.35)', color: '#D4900A', fontWeight: 600 }}>⚠ Escalade recommandée</span>
            )}
          </div>
        )}

        <span style={{ fontSize: '10px', color: 'rgba(13,27,62,0.40)', paddingLeft: '2px' }}>
          {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
}

export default function ChatPage() {
  const { messages, loading, language, setLanguage, sendMessage, clearChat, bottomRef } = useChat();
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState(0);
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

        {/* ── Header — transparent, floats over bg ── */}
        <header style={{ flexShrink: 0, background: 'transparent', position: 'relative' }}>
          {/* padding + display/align/justify all defined in .chat-header-inner CSS class */}
          <div className="chat-header-inner">

            {/* Left */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
              <div className="chat-header-icon icon-frame-circle" style={{ width: '38px', height: '38px', flexShrink: 0 }}>
                <ScalesIcon size={18} />
              </div>
              <div style={{ minWidth: 0 }}>
                <h1 style={{
                  fontFamily: 'var(--font-display)', fontSize: '17px', fontWeight: 400,
                  color: '#0D1B3E', letterSpacing: '0.04em', lineHeight: 1.1,
                  textShadow: '0 1px 8px rgba(37,99,235,0.10)', whiteSpace: 'nowrap',
                  overflow: 'hidden', textOverflow: 'ellipsis',
                }}>Assistant Juridique</h1>
                {/* hidden on mobile via .chat-header-subtitle */}
                <p className="chat-header-subtitle" style={{ fontSize: '11px', color: 'rgba(201,168,76,0.80)', marginTop: '2px', letterSpacing: '0.02em' }}>
                  Droit marocain · {messages.filter(m => m.role === 'user').length} question{messages.filter(m => m.role === 'user').length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>

            {/* Right */}
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center', flexShrink: 0 }}>
              <div style={{
                display: 'flex', background: 'rgba(255,255,255,0.80)',
                border: '1px solid rgba(37,99,235,0.12)',
                borderRadius: '8px', padding: '3px', backdropFilter: 'blur(10px)',
              }}>
                {(['fr', 'ar'] as const).map(lang => (
                  <button key={lang} onClick={() => setLanguage(lang)} style={{
                    padding: '5px 10px', borderRadius: '6px', cursor: 'pointer',
                    fontSize: '12px', fontWeight: 500, transition: 'all 0.2s',
                    background: language === lang ? 'rgba(201,168,76,0.20)' : 'transparent',
                    color: language === lang ? '#C9A84C' : 'rgba(13,27,62,0.55)',
                    border: language === lang ? '1px solid rgba(201,168,76,0.35)' : '1px solid transparent',
                  }}>
                    <span className="lang-label-full">{lang === 'fr' ? 'Français' : 'العربية'}</span>
                    <span className="lang-label-short">{lang === 'fr' ? 'FR' : 'ع'}</span>
                  </button>
                ))}
              </div>
              {messages.length > 0 && (
                <button onClick={clearChat} style={{
                  padding: '6px 12px', borderRadius: '8px',
                  border: '1px solid rgba(37,99,235,0.12)',
                  background: 'rgba(255,255,255,0.80)',
                  color: 'rgba(13,27,62,0.55)', fontSize: '12px', cursor: 'pointer',
                  transition: 'all 0.2s', backdropFilter: 'blur(10px)', whiteSpace: 'nowrap',
                }}
                onMouseEnter={e => (e.currentTarget.style.color = '#C9A84C')}
                onMouseLeave={e => (e.currentTarget.style.color = 'rgba(13,27,62,0.55)')}
                >Effacer</button>
              )}
            </div>
          </div>
        </header>

        {/* ── Message canvas — padding defined in .chat-messages CSS ── */}
        <div className="chat-messages" style={{ background: 'transparent' }}>

          {isEmpty && (
            <div style={{
              flex: 1, display: 'flex', flexDirection: 'column',
              alignItems: 'center', justifyContent: 'center',
              gap: '20px', paddingTop: '16px', paddingBottom: '16px',
              animation: 'fadeUp 0.5s ease forwards',
            }}>
              <div className="scales-frame">
                <ScalesIcon size={34} />
              </div>

              <div style={{ textAlign: 'center', padding: '0 12px' }}>
                {/* font-size, font-family, etc all in .empty-title CSS */}
                <h2 className="empty-title">
                  Bonjour, comment puis-je vous aider&nbsp;?
                </h2>
                <p style={{ fontSize: '13px', color: 'rgba(13,27,62,0.55)', maxWidth: '400px', lineHeight: 1.65, margin: '0 auto' }}>
                  Posez votre question juridique. Je vous réponds avec références légales marocaines.
                </p>
              </div>

              <div style={{ width: '100%', maxWidth: '480px', height: '12px', position: 'relative', padding: '0 16px' }}>
                <svg viewBox="0 0 500 12" fill="none" style={{ width: '100%', height: '100%' }}>
                  <path d="M0 8 Q125 2 250 6 Q375 10 500 4" stroke="#C9A84C" strokeOpacity="0.30" strokeWidth="1.5" fill="none"/>
                  <path d="M0 10 Q125 4 250 8 Q375 12 500 6" stroke="#C9A84C" strokeOpacity="0.15" strokeWidth="1" fill="none"/>
                </svg>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center', maxWidth: '560px', padding: '0 8px' }}>
                {QUICK_PROMPTS.map((p, i) => (
                  <button key={i} onClick={() => sendMessage(p.question)} style={{
                    padding: '7px 14px', borderRadius: '20px',
                    background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.15)',
                    color: 'rgba(13,27,62,0.65)', fontSize: '12px', cursor: 'pointer',
                    transition: 'all 0.2s', fontFamily: 'var(--font-body)', backdropFilter: 'blur(8px)',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'rgba(201,168,76,0.18)'; e.currentTarget.style.borderColor = 'rgba(201,168,76,0.50)'; e.currentTarget.style.color = '#C9A84C'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.80)'; e.currentTarget.style.borderColor = 'rgba(37,99,235,0.15)'; e.currentTarget.style.color = 'rgba(13,27,62,0.65)'; }}
                  >{p.label}</button>
                ))}
              </div>
            </div>
          )}

          {messages.map(msg => <MessageBubble key={msg.id} msg={msg} />)}
          <div ref={bottomRef} />
        </div>

        {/* ── Input area — padding in .chat-input-area CSS ── */}
        <div className="chat-input-area" style={{
          background: 'rgba(248,250,255,0.92)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
          borderTop: '1px solid rgba(37,99,235,0.10)',
        }}>
          <div style={{
            display: 'flex', alignItems: 'center',
            background: '#ffffff', border: '1px solid rgba(201,168,76,0.20)',
            borderRadius: '12px', overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(37,99,235,0.08), 0 0 0 1px rgba(201,168,76,0.06)',
          }}>
            <textarea
              ref={textareaRef}
              value={input}
              onChange={e => { setInput(e.target.value); handleResize(); }}
              onKeyDown={handleKey}
              placeholder={language === 'ar' ? 'اطرح سؤالك القانوني...' : 'Posez une question...'}
              dir={language === 'ar' ? 'rtl' : 'ltr'}
              rows={1}
              style={{
                flex: 1, background: 'transparent', border: 'none', outline: 'none',
                color: '#0D1B3E', fontSize: '14px',
                fontFamily: language === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                lineHeight: 1.6, resize: 'none', minHeight: '24px', maxHeight: '160px',
                padding: '13px 16px',
              }}
            />
            <button onClick={handleSend} style={{
              width: '42px', height: '42px', borderRadius: '50%', border: 'none',
              background: '#1A2E6E', color: '#ffffff', cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              flexShrink: 0, margin: '6px', transition: 'background 0.2s',
            }}
            onMouseEnter={e => (e.currentTarget.style.background = '#C9A84C')}
            onMouseLeave={e => (e.currentTarget.style.background = '#1A2E6E')}
            >
              {input.trim()
                ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
              }
            </button>
          </div>

          {/* Category tabs — layout + scroll defined in .chat-tabs CSS */}
          <div className="chat-tabs">
            {CATEGORY_TABS.map((tab, i) => (
              <button key={i} onClick={() => setActiveTab(i)} style={{
                padding: '5px 12px', borderRadius: '8px', cursor: 'pointer',
                fontSize: '12px', fontFamily: 'var(--font-body)',
                fontWeight: 500, transition: 'all 0.2s', whiteSpace: 'nowrap',
                background: activeTab === i ? 'rgba(201,168,76,0.18)' : 'transparent',
                color: activeTab === i ? '#C9A84C' : 'rgba(13,27,62,0.55)',
                border: activeTab === i ? '1px solid rgba(201,168,76,0.30)' : '1px solid transparent',
                display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0,
              }}>
                <span style={{ fontSize: '12px' }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

      </div>
    </AppShell>
  );
}
