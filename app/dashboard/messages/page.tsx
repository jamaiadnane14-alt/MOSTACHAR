'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { PostgrestError } from '@supabase/supabase-js';
import { getBrowserClient } from '@/lib/supabase-browser';
import { useAuth } from '@/hooks/useAuth';
import AppShell from '@/components/layout/AppShell';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { fadeUp, staggerContainer } from '@/lib/animations';
import ConversationsSidebar from '@/components/messages/conversations-sidebar';
import ChatWindow from '@/components/messages/chat-window';
import EmptyState from '@/components/messages/empty-state';

interface WhatsAppUser {
  full_name: string | null;
  phone: string | null;
}

interface Conversation {
  id: string;
  wa_user_id: string;
  title: string;
  last_message: string | null;
  updated_at: string;
  message_count: number;
  mode: 'agent' | 'human' | null;
  whatsapp_users: WhatsAppUser | null;
}

interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export default function MessagesPage() {
  const { t } = useTranslation();
  const { user, loading: authLoading } = useAuth();
  const supabase = getBrowserClient();

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [convLoading, setConvLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const channelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    if (authLoading || !user) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setConvLoading(true);

    supabase
      .from('whatsapp_conversations')
      .select('id, wa_user_id, title, last_message, updated_at, message_count, mode, whatsapp_users(full_name, phone)')
      .order('updated_at', { ascending: false })
      .then((result: { data: unknown; error: PostgrestError | null }) => {
        if (result.error) {
          console.error('[messages] conversation list error:', result.error);
        }
        if (!result.error && result.data) {
          setConversations(result.data as Conversation[]);
        }
        setConvLoading(false);
      });
  }, [user, authLoading, supabase]);

  const loadMessages = useCallback(
    (convId: string) => {
      setMessages([]);
      supabase
        .from('whatsapp_messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true })
        .then((result: { data: unknown; error: PostgrestError | null }) => {
          if (result.error) {
            console.error('[messages] message load error:', result.error);
          }
          if (!result.error && result.data) {
            setMessages(result.data as Message[]);
          }
        });
    },
    [supabase]
  );

  useEffect(() => {
    if (!activeConv) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadMessages(activeConv.id);

    const channel = supabase
      .channel(`wa-messages:${activeConv.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'whatsapp_messages',
          filter: `conversation_id=eq.${activeConv.id}`,
        },
        (payload: { new: Record<string, unknown> }) => {
          const newMsg = payload.new as unknown as Message;
          setMessages((prev) => {
            if (prev.some((m) => m.id === newMsg.id)) return prev;
            return [...prev, newMsg];
          });
          setConversations((prev) =>
            prev.map((c) =>
              c.id === activeConv.id
                ? { ...c, last_message: newMsg.content, updated_at: newMsg.created_at }
                : c
            )
          );
        }
      )
      .subscribe();

    channelRef.current = channel;

    return () => {
      supabase.removeChannel(channel);
      channelRef.current = null;
    };
  }, [activeConv, supabase, loadMessages]);

  const handleSelectConv = useCallback((conv: Conversation) => {
    setActiveConv({ ...conv, mode: conv.mode ?? 'agent' });
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      if (!activeConv) return;
      setSending(true);

      const response = await fetch('/api/whatsapp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: activeConv.id,
          text,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[messages] send message error:', response.status, errorText);
      }

      if (response.ok) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === activeConv.id
              ? { ...c, last_message: text, updated_at: new Date().toISOString() }
              : c
          )
        );
      }

      setSending(false);
    },
    [activeConv]
  );

  const handleToggleMode = useCallback(
    async (mode: 'agent' | 'human') => {
      if (!activeConv) return;
      const response = await fetch('/api/whatsapp/mode', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conversation_id: activeConv.id,
          mode,
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('[messages] toggle mode error:', response.status, errorText);
        return;
      }

      setActiveConv((prev) => (prev ? { ...prev, mode } : null));
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConv.id ? { ...c, mode } : c
        )
      );
    },
    [activeConv]
  );

  const clientName =
    activeConv?.whatsapp_users?.full_name ||
    activeConv?.whatsapp_users?.phone ||
    activeConv?.title ||
    t('messages.client', 'Client');

  return (
    <AppShell>
      <div
        style={{
          display: 'flex',
          height: '100%',
          overflow: 'hidden',
          position: 'relative',
          transformStyle: 'preserve-3d',
          perspective: '1200px',
        }}
      >
        <div
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '32px 48px',
            transformStyle: 'preserve-3d',
          }}
          className="chat-scroll"
        >
          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            style={{
              maxWidth: 1200,
              margin: '0 auto',
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
              transformStyle: 'preserve-3d',
            }}
          >
            <motion.div
              variants={fadeUp}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 16,
                transform: 'translateZ(40px)',
              }}
            >
              <motion.div
                animate={{ rotateZ: [0, 5, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                style={{
                  width: 48,
                  height: 48,
                  borderRadius: 14,
                  background: 'rgba(30, 58, 138, 0.08)',
                  display: 'grid',
                  placeItems: 'center',
                  border: '1px solid rgba(30, 58, 138, 0.15)',
                  boxShadow: '0 8px 24px rgba(30,58,138,0.1)',
                }}
              >
                <MessageCircle size={28} color="#1e3a8a" />
              </motion.div>
              <AnimatedTitle
                text={t('messages.page_title', 'Messagerie')}
                style={{
                  fontSize: '2.5rem',
                  fontFamily: "'Playfair Display', serif",
                  fontWeight: 700,
                  color: '#1e293b',
                }}
              />
            </motion.div>

            <div
              style={{
                background: 'rgba(255, 255, 255, 0.8)',
                backdropFilter: 'blur(30px)',
                borderRadius: 32,
                border: '1px solid rgba(255,255,255,0.4)',
                padding: 0,
                boxShadow: '0 40px 100px rgba(0,0,0,0.06)',
                transformStyle: 'preserve-3d',
                transform: 'translateZ(20px)',
                overflow: 'hidden',
                display: 'flex',
                height: '600px',
              }}
            >
              <ConversationsSidebar
                conversations={conversations}
                activeId={activeConv?.id ?? null}
                onSelect={handleSelectConv}
                loading={convLoading}
              />

              {activeConv ? (
                <ChatWindow
                  clientName={clientName}
                  messages={messages}
                  onSend={handleSend}
                  sending={sending}
                  mode={activeConv.mode || 'agent'}
                  onToggleMode={handleToggleMode}
                />
              ) : (
                <EmptyState />
              )}
            </div>
          </motion.div>
          <div style={{ height: 60 }} />
        </div>
      </div>
    </AppShell>
  );
}
