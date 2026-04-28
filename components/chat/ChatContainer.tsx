'use client';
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
        flex: 1,
        minHeight: 0,
        overflowY: hasMessages ? 'auto' : 'hidden',
        padding: hasMessages ? '16px 24px 8px' : '10px 18px',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
      className="chat-scroll"
    >
      {!hasMessages ? (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <WelcomeBlock onChipClick={onChipClick} />
        </div>
      ) : (
        messages.map(msg => (
          <ChatMessage key={msg.id} msg={msg} />
        ))
      )}

      <div ref={bottomRef} style={{ height: 1 }} />
    </div>
  );
}
