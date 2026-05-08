'use client';

import { motion } from 'framer-motion';

interface MessageBubbleProps {
  content: string;
  role: 'user' | 'assistant';
  createdAt: string;
  isGrouped?: boolean;
}

function formatMessageTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

export default function MessageBubble({ content, role, createdAt, isGrouped }: MessageBubbleProps) {
  const isUser = role === 'user';

  return (
    <motion.div
      style={{
        display: 'flex',
        justifyContent: isUser ? 'flex-start' : 'flex-end',
        padding: isGrouped ? '2px 20px' : '4px 20px',
      }}
      initial={{ opacity: 0, y: 12, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <div
        style={{
          maxWidth: '70%',
          background: isUser
            ? '#f1f5f9'
            : 'linear-gradient(135deg, #1e3a8a, #1e40af)',
          borderRadius: isUser ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
          padding: '10px 16px',
          boxShadow: isUser
            ? '0 1px 2px rgba(0,0,0,0.04)'
            : '0 2px 8px rgba(30, 58, 138, 0.25)',
        }}
      >
        <p
          style={{
            margin: 0,
            fontSize: '14px',
            lineHeight: 1.5,
            color: isUser ? '#334155' : '#fff',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
          }}
        >
          {content}
        </p>
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            marginTop: '4px',
          }}
        >
          <span
            style={{
              fontSize: '10px',
              color: isUser ? '#94a3b8' : 'rgba(255,255,255,0.7)',
            }}
          >
            {formatMessageTime(createdAt)}
          </span>
        </div>
      </div>
    </motion.div>
  );
}
