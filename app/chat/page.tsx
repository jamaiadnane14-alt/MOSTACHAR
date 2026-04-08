'use client';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import AppShell      from '@/components/layout/AppShell';
import ChatContainer from '@/components/chat/ChatContainer';
import ChatInput     from '@/components/chat/ChatInput';
import CategoryBar   from '@/components/layout/CategoryBar';
import { useChat }   from '@/hooks/useChat';

export default function ChatPage() {
  const { t } = useTranslation();
  const { messages, loading, sendMessage, bottomRef } = useChat();
  const [input,     setInput]     = useState('');
  const [activeTab, setActiveTab] = useState(0);

  const handleSend = () => {
    if (!input.trim() || loading) return;
    sendMessage(input.trim());
    setInput('');
  };

  return (
    <AppShell>
      <ChatContainer
        messages={messages}
        onChipClick={sendMessage}
        bottomRef={bottomRef}
      />

      <ChatInput
        value={input}
        onChange={setInput}
        onSend={handleSend}
        loading={loading}
      />

      <CategoryBar active={activeTab} onChange={setActiveTab} />

      <div style={{ height: 16 }} />
    </AppShell>
  );
}
