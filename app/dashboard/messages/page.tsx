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

interface ClientProfile {
  full_name: string | null;
  email: string | null;
}

interface Conversation {
  id: string;
  user_id: string;
  title: string;
  last_message: string | null;
  updated_at: string;
  message_count: number;
  profiles: ClientProfile;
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

    setConvLoading(true);

    (async () => {
      // Step 1: Fetch conversations (no embedded join — FK points to auth.users, not profiles)
      const { data: convRows, error: convError } = await supabase
        .from('conversations')
        .select('id, user_id, title, last_message, updated_at, message_count')
        .order('updated_at', { ascending: false });

      if (convError || !convRows) {
        setConvLoading(false);
        return;
      }

      // Step 2: Batch-fetch profiles for the user_ids
      const userIds = [...new Set(convRows.map((c: { user_id: string }) => c.user_id))];
      let profileMap: Record<string, ClientProfile> = {};

      if (userIds.length > 0) {
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, full_name, email')
          .in('id', userIds);

        if (profiles) {
          profileMap = Object.fromEntries(
            profiles.map((p: { id: string; full_name: string | null; email: string | null }) => [
              p.id,
              { full_name: p.full_name, email: p.email },
            ])
          );
        }
      }

      // Step 3: Merge profiles into conversations
      const merged = convRows.map((c: Record<string, unknown>) => ({
        ...c,
        profiles: profileMap[c.user_id as string] || { full_name: null, email: null },
      })) as unknown as Conversation[];

      setConversations(merged);
      setConvLoading(false);
    })();
  }, [user, authLoading, supabase]);

  const loadMessages = useCallback(
    (convId: string) => {
      setMessages([]);
      supabase
        .from('conversation_messages')
        .select('*')
        .eq('conversation_id', convId)
        .order('created_at', { ascending: true })
        .then((result: { data: unknown; error: PostgrestError | null }) => {
          if (!result.error && result.data) {
            setMessages(result.data as Message[]);
          }
        });
    },
    [supabase]
  );

  useEffect(() => {
    if (!activeConv) return;
    loadMessages(activeConv.id);

    const channel = supabase
      .channel(`messages:${activeConv.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'conversation_messages',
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
  }, [activeConv?.id, supabase, loadMessages]);

  const handleSelectConv = useCallback((conv: Conversation) => {
    setActiveConv(conv);
  }, []);

  const handleSend = useCallback(
    async (text: string) => {
      if (!activeConv || !user) return;
      setSending(true);

      const newMsg = {
        conversation_id: activeConv.id,
        role: 'assistant' as const,
        content: text,
      };

      const { error } = await supabase.from('conversation_messages').insert(newMsg);

      if (!error) {
        await supabase
          .from('conversations')
          .update({ last_message: text, updated_at: new Date().toISOString() })
          .eq('id', activeConv.id);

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
    [activeConv, user, supabase]
  );

  const clientName =
    activeConv?.profiles?.full_name || activeConv?.title || t('messages.client', 'Client');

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

            <motion.div
              variants={fadeUp}
              whileHover={{ rotateX: 1, rotateY: -0.5 }}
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
                  conversationId={activeConv.id}
                  clientName={clientName}
                  messages={messages}
                  onSend={handleSend}
                  sending={sending}
                />
              ) : (
                <EmptyState />
              )}
            </motion.div>
          </motion.div>
          <div style={{ height: 60 }} />
        </div>
      </div>
    </AppShell>
  );
}
