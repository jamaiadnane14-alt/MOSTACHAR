import type { AgentInput, AgentResult } from '../types';
import { createServerClient } from '@/lib/supabase-server';

export async function handleHandoff(input: AgentInput): Promise<AgentResult> {
  const supabase = createServerClient();

  const { data: conversation, error: conversationError } = await supabase
    .from('conversations')
    .insert({
      user_id: input.userId,
      title: `Demande avocat ${input.channel === 'whatsapp' ? 'WhatsApp' : 'Web'}`,
      language: 'fr',
    })
    .select('id')
    .single();

  if (conversationError || !conversation?.id) {
    return { text: 'Nous avons rencontre un probleme pour ouvrir votre demande.' };
  }

  const { error } = await supabase.from('conversation_handoffs').insert({
    conversation_id: conversation.id,
    client_id: input.userId,
    reason: input.message,
    priority: 'urgent',
    status: 'requested',
  });

  if (error) {
    return { text: 'Nous avons rencontre un probleme pour transmettre votre demande.' };
  }

  return { text: 'Votre demande a ete transmise a un avocat.' };
}
