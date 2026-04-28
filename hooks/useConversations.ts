'use client';
import { useState, useEffect, useCallback } from 'react';
import type { Conversation } from '@/lib/types';
import { listConversations, deleteConversation } from '@/lib/conversations';

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [error,         setError]         = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listConversations();
      setConversations(data);
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Erreur de chargement';
      setError(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const remove = useCallback(async (id: string) => {
    await deleteConversation(id);
    setConversations(prev => prev.filter(c => c.id !== id));
  }, []);

  return { conversations, loading, error, refresh, remove };
}
