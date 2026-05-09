'use client';

import { useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import ChatHeader from './chat-header';
import MessageBubble from './message-bubble';
import MessageInput from './message-input';

interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface ChatWindowProps {
  conversationId: string;
  clientName: string;
  messages: Message[];
  onSend: (text: string) => void;
  sending?: boolean;
  mode: 'agent' | 'human';
  onToggleMode: (mode: 'agent' | 'human') => void;
}

function groupMessages(messages: Message[]): { message: Message; grouped: boolean }[] {
  const result: { message: Message; grouped: boolean }[] = [];
  for (let i = 0; i < messages.length; i++) {
    const prev = messages[i - 1];
    const grouped = prev !== undefined && prev.role === messages[i].role;
    result.push({ message: messages[i], grouped });
  }
  return result;
}

export default function ChatWindow({
  conversationId,
  clientName,
  messages,
  onSend,
  sending,
  mode,
  onToggleMode,
}: ChatWindowProps) {
  const { t } = useTranslation();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const grouped = groupMessages(messages);

  return (
    <div
      style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minWidth: 0,
      }}
    >
      <ChatHeader clientName={clientName} mode={mode} onToggleMode={onToggleMode} />

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          overflowX: 'hidden',
          padding: '16px 0',
          background: '#f8fafc',
        }}
      >
        {messages.length === 0 ? (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: '#94a3b8',
              fontSize: '13px',
              fontWeight: 500,
            }}
          >
            {t('messages.start_conversation', 'Démarrez la conversation')}
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {grouped.map(({ message: msg, grouped }) => (
              <MessageBubble
                key={msg.id}
                content={msg.content}
                role={msg.role}
                createdAt={msg.created_at}
                isGrouped={grouped}
              />
            ))}
          </AnimatePresence>
        )}
        <div ref={messagesEndRef} />
      </div>

      <MessageInput onSend={onSend} disabled={sending} />
    </div>
  );
}
