import { getBrowserClient } from './supabase-browser';
import type { Conversation, Message, Language } from './types';

interface ConversationMessageRow {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  metadata: Message['metadata'] | null;
  cited_articles: Message['cited_articles'] | null;
  created_at: string;
}

// Create a new blank conversation row, return its UUID
export async function createConversation(language: Language): Promise<string> {
  const db = getBrowserClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) {
    throw new Error('Utilisateur non authentifie.');
  }

  const { data, error } = await db
    .from('conversations')
    .insert({ language, title: 'Nouvelle conversation', user_id: user.id })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

// Set a human-readable title from the first user message
export async function setConversationTitle(id: string, title: string): Promise<void> {
  const db = getBrowserClient();
  await db.from('conversations').update({ title }).eq('id', id);
}

// Persist a single message (user or assistant)
export async function persistMessage(conversationId: string, msg: Message): Promise<void> {
  const db = getBrowserClient();
  await db.from('conversation_messages').insert({
    conversation_id: conversationId,
    role:            msg.role,
    content:         msg.content,
    metadata:        msg.metadata   ?? null,
    cited_articles:  msg.cited_articles ?? null,
  });
}

// Load a full conversation + all its messages
export async function loadConversation(id: string): Promise<{ language: Language; messages: Message[] }> {
  const db = getBrowserClient();

  const { data: conv, error: ce } = await db
    .from('conversations')
    .select('language')
    .eq('id', id)
    .single();
  if (ce) throw ce;

  const { data: rows, error: me } = await db
    .from('conversation_messages')
    .select('id, role, content, metadata, cited_articles, created_at')
    .eq('conversation_id', id)
    .order('created_at', { ascending: true });
  if (me) throw me;

  const messages: Message[] = ((rows ?? []) as ConversationMessageRow[]).map((r: ConversationMessageRow) => ({
    id:             r.id,
    role:           r.role,
    content:        r.content,
    metadata:       r.metadata   ?? undefined,
    cited_articles: r.cited_articles ?? undefined,
    timestamp:      new Date(r.created_at),
  }));

  return { language: conv.language as Language, messages };
}

// List the 50 most-recently-updated conversations for the current user
export async function listConversations(): Promise<Conversation[]> {
  const db = getBrowserClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return [];

  const { data, error } = await db
    .from('conversations')
    .select('id, title, language, message_count, last_message, created_at, updated_at')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false })
    .limit(50);
  if (error) throw error;
  return (data ?? []) as Conversation[];
}

// Hard-delete a conversation (cascades to messages)
export async function deleteConversation(id: string): Promise<void> {
  const db = getBrowserClient();
  await db.from('conversations').delete().eq('id', id);
}
