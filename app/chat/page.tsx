'use client';
import { useEffect, useState } from 'react';
import AppShell      from '@/components/layout/AppShell';
import ChatContainer from '@/components/chat/ChatContainer';
import ChatInput     from '@/components/chat/ChatInput';
import CategoryBar   from '@/components/layout/CategoryBar';
import { useChat }   from '@/hooks/useChat';

export default function ChatPage() {
  const { messages, loading, sendMessage, bottomRef } = useChat();
  const [input,     setInput]     = useState('');
  const [activeTab, setActiveTab] = useState(0);

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  const handleSend = () => {
    if (!input.trim() || loading) return;
    sendMessage(input.trim());
    setInput('');
  };

  return (
    <AppShell>
      <div style={{ 
        flex: 1, 
        display: 'flex', 
        flexDirection: 'column', 
        width: '100%',
        height: '100%',
        minHeight: 0,
        overflow: 'hidden',
        maxWidth: '980px',
        margin: '0 auto',
      }}>
        <ChatContainer
          messages={messages}
          onChipClick={sendMessage}
          bottomRef={bottomRef}
        />

        <div style={{ flexShrink: 0 }}>
          <ChatInput
            value={input}
            onChange={setInput}
            onSend={handleSend}
            loading={loading}
          />

          <div style={{ marginTop: -2 }}>
             <CategoryBar active={activeTab} onChange={setActiveTab} />
          </div>
        </div>
      </div>
    </AppShell>
  );
}

