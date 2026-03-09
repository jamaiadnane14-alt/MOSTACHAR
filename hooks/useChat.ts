'use client';
import { useState, useCallback, useRef } from 'react';
import type { Message, Language } from '@/lib/types';
import { sendLegalQuery } from '@/lib/api';

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading]   = useState(false);
  const [sessionId]             = useState(() => `sess_${Date.now()}`);
  const [language, setLanguage] = useState<Language>('fr');
  const bottomRef               = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
  };

  const sendMessage = useCallback(async (question: string) => {
    if (!question.trim() || loading) return;

    const userMsg: Message = {
      id: `u_${Date.now()}`, role: 'user', content: question, timestamp: new Date(),
    };
    const loadingMsg: Message = {
      id: `l_${Date.now()}`, role: 'assistant', content: '', timestamp: new Date(), loading: true,
    };

    setMessages(prev => [...prev, userMsg, loadingMsg]);
    setLoading(true);
    scrollToBottom();

    try {
      const res = await sendLegalQuery({ question, session_id: sessionId, language, channel: 'chat' });

      const assistantMsg: Message = {
        id:        `a_${Date.now()}`,
        role:      'assistant',
        content:   res.response || 'Aucune réponse reçue.',
        metadata:  res.metadata,
        timestamp: new Date(),
      };

      setMessages(prev => [...prev.slice(0, -1), assistantMsg]);
    } catch (err) {
      const errorMsg: Message = {
        id:        `e_${Date.now()}`,
        role:      'assistant',
        content:   '⚠️ Erreur de connexion. Vérifiez que le serveur n8n est actif.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev.slice(0, -1), errorMsg]);
    } finally {
      setLoading(false);
      scrollToBottom();
    }
  }, [loading, sessionId, language]);

  const clearChat = () => setMessages([]);

  return { messages, loading, sessionId, language, setLanguage, sendMessage, clearChat, bottomRef };
}
