import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import ScalesOfJustice from '@/components/icons/ScalesOfJustice';
import LegalRefTags, { type LegalRef } from '@/components/chat/LegalRefTags';
import type { Message } from '@/lib/types';
import { motion } from 'framer-motion';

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
    <motion.div 
      whileHover={{ scale: 1.05 }}
      style={{
        width: 30, height: 30, borderRadius: 9, flexShrink: 0,
        background: 'linear-gradient(135deg, #c9a84c, #a88632)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 2px 8px rgba(201,168,76,0.26)',
      }}
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    </motion.div>
  );
}

function AssistantAvatar() {
  return (
    <motion.div 
      whileHover={{ scale: 1.05 }}
      style={{
        width: 30, height: 30, borderRadius: 9, flexShrink: 0,
        background: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
        border: '1px solid rgba(255,255,255,0.1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        boxShadow: '0 2px 8px rgba(30,58,138,0.2)',
      }}
    >
      <ScalesOfJustice size={16} color="#fff" />
    </motion.div>
  );
}

export default function ChatMessage({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user';
  const refs = citationsToRefs(msg);

  /* Loading indicator */
  if (msg.loading) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ display: 'flex', gap: 10, alignItems: 'flex-start', alignSelf: 'flex-start', marginBottom: 10 }}
      >
        <AssistantAvatar />
        <div style={{
          background: 'rgba(255, 255, 255, 0.8)', backdropFilter: 'blur(12px)',
          border: '1px solid rgba(0,0,0,0.05)', borderRadius: '4px 14px 14px 14px',
          padding: '10px 14px', display: 'flex', gap: 6, alignItems: 'center',
          boxShadow: '0 5px 14px rgba(0,0,0,0.03)',
        }}>
          {[0,1,2].map(i => (
            <motion.div 
              key={i} 
              animate={{ y: [0, -6, 0] }}
              transition={{ duration: 0.6, repeat: Infinity, delay: i * 0.15 }}
              style={{ width: 6, height: 6, borderRadius: '50%', background: '#1e3a8a' }} 
            />
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ 
        duration: 0.35,
        ease: [0.16, 1, 0.3, 1],
      }}
      className="chat-msg"
      style={{
        display: 'flex', gap: 10, maxWidth: '78%',
        alignSelf: isUser ? 'flex-end' : 'flex-start',
        flexDirection: isUser ? 'row-reverse' : 'row',
        marginBottom: 10,
      }}
    >
      {isUser ? <UserAvatar /> : <AssistantAvatar />}

      <div style={{ 
        display: 'flex', 
        flexDirection: 'column', 
        gap: 0,
      }}>
        {isUser ? (
          <motion.div 
            whileHover={{ y: -1, boxShadow: '0 8px 18px rgba(30, 58, 138, 0.16)' }}
            style={{
              padding: '10px 14px', lineHeight: 1.5, fontSize: 13.5,
              borderRadius: '16px 4px 16px 16px',
              background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
              color: '#fff',
              boxShadow: '0 6px 14px rgba(30, 58, 138, 0.12)',
              fontFamily: "'DM Sans', sans-serif",
              whiteSpace: 'pre-wrap',
            }}
          >
            {msg.content}
          </motion.div>
        ) : (
          <motion.div 
            whileHover={{ y: -1, boxShadow: '0 8px 18px rgba(0,0,0,0.06)' }}
            style={{
              padding: '12px 14px', lineHeight: 1.55, fontSize: 13.5,
              borderRadius: '4px 16px 16px 16px',
              background: 'rgba(255, 255, 255, 0.9)',
              backdropFilter: 'blur(10px)',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='100'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100' height='100' filter='url(%23noise)' opacity='0.02'/%3E%3C/svg%3E")`,
              color: '#1e293b',
              boxShadow: '0 6px 14px rgba(0,0,0,0.04), inset 0 0 0 1px rgba(255,255,255,0.6)',
              fontFamily: "'DM Sans', sans-serif",
              position: 'relative', overflow: 'hidden',
            }}
          >
            <div style={{
              position: 'absolute', top: 0, left: 0, width: 3, height: '100%',
              background: 'linear-gradient(to bottom, #c9a84c, #1e3a8a)'
            }} />
            
            <div className="markdown-ai">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{msg.content}</ReactMarkdown>
            </div>
            <LegalRefTags refs={refs} />
          </motion.div>
        )}

        <span style={{
          fontSize: 10, color: 'rgba(0,0,0,0.3)',
          marginTop: 4, paddingLeft: isUser ? 0 : 3,
          alignSelf: isUser ? 'flex-end' : 'flex-start',
          fontFamily: "'DM Sans', sans-serif",
        }}>
          {msg.timestamp.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
}
