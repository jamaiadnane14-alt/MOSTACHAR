'use client';
import { useRef } from 'react';
import ChatMessage from '@/components/chat/ChatMessage';
import WelcomeBlock from '@/components/chat/WelcomeBlock';
import type { Message } from '@/lib/types';

interface ChatContainerProps {
  messages: Message[];
  onChipClick: (text: string) => void;
  bottomRef: React.RefObject<HTMLDivElement>;
}

export default function ChatContainer({ messages, onChipClick, bottomRef }: ChatContainerProps) {
  const hasMessages = messages.length > 0;

  return (
    <div
      style={{
        flex: 1, overflowY: 'auto',
        padding: '40px 60px 20px',
        display: 'flex', flexDirection: 'column', gap: 24,
      }}
      className="chat-scroll"
    >
      {/* Welcome block — shown when no messages */}
      {!hasMessages && <WelcomeBlock onChipClick={onChipClick} />}

      {/* Message list */}
      {messages.map(msg => (
        <ChatMessage key={msg.id} msg={msg} />
      ))}

      <div ref={bottomRef} style={{ height: 1 }} />
    </div>
  );
}
