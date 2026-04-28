'use client';
import { useState, useCallback, useRef, useEffect } from 'react';
import type { Message, Language } from '@/lib/types';
import { sendLegalQuery } from '@/lib/api';
import {
  createConversation,
  setConversationTitle,
  persistMessage,
  loadConversation,
} from '@/lib/conversations';

type ResponseWithCitations = {
  cited_articles?: Message['cited_articles'];
};

export function useChat(initialConversationId?: string) {
  const [messages,       setMessages]       = useState<Message[]>([]);
  const [loading,        setLoading]        = useState(false);
  const [convLoading,    setConvLoading]    = useState(false);
  const [language,       setLanguage]       = useState<Language>('fr');
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId ?? null);
  const isFirstMessage                      = useRef(true);
  const bottomRef                           = useRef<HTMLDivElement>(null);

  // On mount: read ?conversation=ID from URL (client-only, avoids Suspense requirement)
  useEffect(() => {
    if (initialConversationId) return;          // caller already provided an id
    const params = new URLSearchParams(window.location.search);
    const id = params.get('conversation');
    if (!id) return;

    setConvLoading(true);
    loadConversation(id)
      .then(({ language: lang, messages: msgs }) => {
        setConversationId(id);
        setLanguage(lang);
        setMessages(msgs);
        isFirstMessage.current = msgs.length === 0;
      })
      .catch(err => console.error('[useChat] load failed:', err))
      .finally(() => setConvLoading(false));
  }, [initialConversationId]);

  const scrollToBottom = () =>
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);

  const sendMessage = useCallback(async (question: string) => {
    if (!question.trim() || loading) return;

    const history: Array<{ role: 'user' | 'assistant'; content: string }> = messages
      .filter(msg => !msg.loading && (msg.role === 'user' || msg.role === 'assistant') && msg.content.trim())
      .slice(-8)
      .map(msg => ({
        role: msg.role === 'assistant' ? 'assistant' : 'user',
        content: msg.content,
      }));

    // ── 1. Ensure a conversation row exists ──────────────────────
    let convId = conversationId;
    if (!convId) {
      try {
        convId = await createConversation(language);
        setConversationId(convId);
        // Reflect ID in URL without a page navigation
        const url = new URL(window.location.href);
        url.searchParams.set('conversation', convId);
        window.history.replaceState(null, '', url.toString());
      } catch (e) {
        console.error('[useChat] create conversation failed:', e);
        const errorMsg: Message = {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: '⚠️ Impossible d\'ouvrir votre historique de conversation. Veuillez vous reconnecter.',
          timestamp: new Date(),
        };
        setMessages(prev => [...prev, errorMsg]);
        scrollToBottom();
        return;
      }
    }

    // ── 2. Build optimistic UI messages ─────────────────────────
    const userMsg: Message = {
      id: `u_${Date.now()}`, role: 'user', content: question, timestamp: new Date(),
    };
    const loadingMsg: Message = {
      id: `l_${Date.now()}`, role: 'assistant', content: '', timestamp: new Date(), loading: true,
    };

    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setLoading(true);
    scrollToBottom();

    // ── 3. Persist user message + set title on first turn ────────
    if (convId) {
      persistMessage(convId, userMsg).catch(console.error);
      if (isFirstMessage.current) {
        isFirstMessage.current = false;
        const title = question.length > 70 ? question.slice(0, 70) + '…' : question;
        setConversationTitle(convId, title).catch(console.error);
      }
    }

    // ── 4. Call n8n backend ──────────────────────────────────────
    try {
      const res = await sendLegalQuery({
        question,
        session_id: convId ?? `sess_${Date.now()}`,
        language,
        channel: 'chat',
        history,
      });

      const assistantMsg: Message = {
        id:             `a_${Date.now()}`,
        role:           'assistant',
        content:        res.response || 'Aucune réponse reçue.',
        metadata:       res.metadata,
        cited_articles: Array.isArray((res as ResponseWithCitations).cited_articles)
          ? (res as ResponseWithCitations).cited_articles
          : undefined,
        timestamp:      new Date(),
      };

      setMessages(prev => [...prev.slice(0, -1), assistantMsg]);

      if (convId) persistMessage(convId, assistantMsg).catch(console.error);
    } catch {
      const errorMsg: Message = {
        id: `e_${Date.now()}`, role: 'assistant',
        content: '⚠️ Erreur de connexion. Vérifiez que le serveur n8n est actif.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev.slice(0, -1), errorMsg]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  }, [loading, conversationId, language, messages]);

  const clearChat = useCallback(() => {
    setMessages([]);
    setConversationId(null);
    isFirstMessage.current = true;
    const url = new URL(window.location.href);
    url.searchParams.delete('conversation');
    window.history.replaceState(null, '', url.toString());
  }, []);

  return {
    messages,
    loading,
    convLoading,
    conversationId,
    language,
    setLanguage,
    sendMessage,
    clearChat,
    bottomRef,
  };
}
