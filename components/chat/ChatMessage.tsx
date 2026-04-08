import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ScalesOfJustice from '@/components/icons/ScalesOfJustice';
import LegalRefTags, { type LegalRef } from '@/components/chat/LegalRefTags';
import type { Message } from '@/lib/types';
import { motion } from 'framer-motion';
import { slideInLeft, slideInRight } from '@/lib/animations';
/* Map citation data to LegalRef variants */
function citationsToRefs(msg: Message): LegalRef[] {
  if (!msg.cited_articles || msg.cited_articles.length === 0) return [];
  return msg.cited_articles.map((c, i) => ({
    text: `${c.law} ${c.article}`,
    variant: (i === 0 ? 'primary' : i % 2 === 0 ? 'secondary' : 'outline') as LegalRef['variant'],
  }));
}

function UserAvatar() {
  return (
    <div style={{
      width: 36, height: 36, borderRadius: 12, flexShrink: 0,
      background: 'linear-gradient(135deg, #c9a84c, #a88632)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#0f1a30" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </div>
  );
}

function AssistantAvatar() {
  return (
    <div style={{
      width: 36, height: 36, borderRadius: 12, flexShrink: 0,
      background: 'linear-gradient(135deg, #1a2744, #253a5e)',
      border: '1px solid rgba(201,168,76,0.3)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
    }}>
      <ScalesOfJustice size={20} />
    </div>
  );
}

export default function ChatMessage({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';

  /* Loading indicator */
  if (msg.loading) {
    return (
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', alignSelf: 'flex-start' }}>
        <AssistantAvatar />
        <div style={{
          background: 'rgba(22,34,54,0.85)', backdropFilter: 'blur(16px)',
          border: '1px solid rgba(201,168,76,0.15)', borderRadius: '4px 18px 18px 18px',
          padding: '16px 22px', display: 'flex', gap: 6, alignItems: 'center',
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
  }

  const refs = citationsToRefs(msg);

  return (
    <motion.div
      variants={isUser ? slideInRight : slideInLeft}
      initial="hidden"
      animate="visible"
      className="chat-msg"
      style={{
        display: 'flex', gap: 14, maxWidth: 760,
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        flexDirection: isUser ? 'row-reverse' : 'row',
      }}
    >
      {isUser ? <UserAvatar /> : <AssistantAvatar />}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
        {isUser ? (
          /* User bubble — navy gradient */
          <div style={{
            padding: '16px 22px', lineHeight: 1.65, fontSize: 14.5,
            borderRadius: '18px 4px 18px 18px',
            background: 'linear-gradient(135deg, #1a2744, #253a5e)',
            color: '#fff',
            border: '1px solid rgba(201,168,76,0.2)',
            boxShadow: '0 4px 20px rgba(26,39,68,0.2)',
            fontFamily: "'DM Sans', sans-serif",
            whiteSpace: 'pre-wrap',
          }}>
            {msg.content}
          </div>
        ) : (
          /* Assistant bubble — glassmorphism */
          <div style={{
            padding: '16px 22px', lineHeight: 1.65, fontSize: 14.5,
            borderRadius: '4px 18px 18px 18px',
            background: '#e6e0d6', backdropFilter: 'blur(16px)',
            WebkitBackdropFilter: 'blur(16px)',
            border: '1px solid rgba(201,168,76,0.10)',
            color: '#1a2744',
            boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
            fontFamily: "'DM Sans', sans-serif",
          }}>
            <div className="markdown-ai">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
            </div>
            <LegalRefTags refs={refs} />
          </div>
        )}

        <span style={{
          fontSize: 10, color: 'rgba(255,255,255,0.35)',
          marginTop: 4, paddingLeft: isUser ? 0 : 4,
          alignSelf: isUser ? 'flex-end' : 'flex-start',
          fontFamily: "'DM Sans', sans-serif",
        }}>
          {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}
