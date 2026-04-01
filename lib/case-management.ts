import { getBrowserClient } from './supabase-browser';

export type HandoffPriority = 'normal' | 'urgent';
export type HandoffStatus = 'requested' | 'in_review' | 'resolved' | 'closed';
export type CaseStatus = 'new' | 'follow_up' | 'in_review' | 'waiting_client' | 'resolved';

export interface ConversationHandoff {
  id: string;
  conversation_id: string;
  client_id: string;
  reason: string;
  priority: HandoffPriority;
  status: HandoffStatus;
  requested_at: string;
  updated_at: string;
}

export interface AdminHandoffItem {
  id: string;
  conversation_id: string;
  client_id: string;
  reason: string;
  priority: HandoffPriority;
  status: HandoffStatus;
  requested_at: string;
  updated_at: string;
  conversation_title: string;
  last_message: string | null;
  conversation_updated_at: string;
  client_name: string | null;
  client_email: string | null;
  client_phone: string | null;
  preferred_language: 'fr' | 'ar' | null;
}

export interface ClientHandoffItem {
  id: string;
  conversation_id: string;
  reason: string;
  priority: HandoffPriority;
  status: HandoffStatus;
  requested_at: string;
  updated_at: string;
  conversation_title: string | null;
  last_message: string | null;
  conversation_updated_at: string | null;
}

export interface ConversationCaseNote {
  conversation_id: string;
  case_status: CaseStatus;
  private_note: string | null;
  updated_at: string;
}

export async function requestLawyerHandoff(
  conversationId: string,
  reason: string,
  priority: HandoffPriority = 'normal'
): Promise<{ ok: boolean; message: string; status?: HandoffStatus }> {
  const db = getBrowserClient();
  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return { ok: false, message: 'Veuillez préciser votre demande.' };
  }

  const { data: authData } = await db.auth.getUser();
  if (!authData.user) {
    return { ok: false, message: 'Vous devez être connecté.' };
  }

  const { error: insertError } = await db.from('conversation_handoffs').insert({
    conversation_id: conversationId,
    client_id: authData.user.id,
    reason: trimmedReason,
    priority,
    status: 'requested',
  });

  if (!insertError) {
    return { ok: true, message: 'Votre demande a été transmise à votre avocat.', status: 'requested' };
  }

  if ((insertError as { code?: string }).code === '23505') {
    const { data: existing, error: existingError } = await db
      .from('conversation_handoffs')
      .select('id, status')
      .eq('conversation_id', conversationId)
      .single();

    if (existingError || !existing) {
      return { ok: false, message: 'Impossible de mettre à jour la demande.' };
    }

    const currentStatus = existing.status as HandoffStatus;
    if (currentStatus !== 'requested') {
      return {
        ok: false,
        message: 'Une demande existe déjà pour cette conversation et est en cours de traitement.',
        status: currentStatus,
      };
    }

    const { error: updateError } = await db
      .from('conversation_handoffs')
      .update({ reason: trimmedReason, priority })
      .eq('conversation_id', conversationId)
      .eq('client_id', authData.user.id)
      .eq('status', 'requested');

    if (updateError) {
      return { ok: false, message: 'Impossible de mettre à jour la demande.' };
    }

    return { ok: true, message: 'Votre demande a été mise à jour.', status: 'requested' };
  }

  return { ok: false, message: 'Impossible d\'envoyer la demande actuellement.' };
}

export async function getConversationHandoff(conversationId: string): Promise<ConversationHandoff | null> {
  const db = getBrowserClient();
  const { data, error } = await db
    .from('conversation_handoffs')
    .select('*')
    .eq('conversation_id', conversationId)
    .single();

  if (error) {
    if ((error as { code?: string }).code === 'PGRST116') return null;
    throw error;
  }

  return data as ConversationHandoff;
}

export async function listConversationHandoffs(
  conversationIds: string[]
): Promise<Record<string, ConversationHandoff>> {
  if (conversationIds.length === 0) return {};

  const db = getBrowserClient();
  const { data, error } = await db
    .from('conversation_handoffs')
    .select('*')
    .in('conversation_id', conversationIds);

  if (error) throw error;

  const rows = (data ?? []) as ConversationHandoff[];
  const byConversation: Record<string, ConversationHandoff> = {};

  for (const handoff of rows) {
    byConversation[handoff.conversation_id] = handoff;
  }

  return byConversation;
}

export async function listAdminHandoffs(statuses?: HandoffStatus[]): Promise<AdminHandoffItem[]> {
  const db = getBrowserClient();
  let query = db.from('admin_handoff_inbox').select('*').order('requested_at', { ascending: false });

  if (statuses && statuses.length > 0) {
    query = query.in('status', statuses);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as AdminHandoffItem[];
}

export async function listClientHandoffs(): Promise<ClientHandoffItem[]> {
  const db = getBrowserClient();
  const { data, error } = await db
    .from('conversation_handoffs')
    .select(
      'id, conversation_id, reason, priority, status, requested_at, updated_at, conversations(title, last_message, updated_at)'
    )
    .order('requested_at', { ascending: false });

  if (error) throw error;

  const rows = (data ?? []) as Array<{
    id: string;
    conversation_id: string;
    reason: string;
    priority: HandoffPriority;
    status: HandoffStatus;
    requested_at: string;
    updated_at: string;
    conversations?: { title: string | null; last_message: string | null; updated_at: string | null } | null;
  }>;

  return rows.map(row => ({
    id: row.id,
    conversation_id: row.conversation_id,
    reason: row.reason,
    priority: row.priority,
    status: row.status,
    requested_at: row.requested_at,
    updated_at: row.updated_at,
    conversation_title: row.conversations?.title ?? null,
    last_message: row.conversations?.last_message ?? null,
    conversation_updated_at: row.conversations?.updated_at ?? null,
  }));
}

export async function updateHandoffStatus(id: string, status: HandoffStatus): Promise<void> {
  const db = getBrowserClient();
  const { error } = await db.from('conversation_handoffs').update({ status }).eq('id', id);
  if (error) throw error;
}

export async function getConversationCaseNote(conversationId: string): Promise<ConversationCaseNote | null> {
  const db = getBrowserClient();
  const { data, error } = await db
    .from('conversation_case_notes')
    .select('conversation_id, case_status, private_note, updated_at')
    .eq('conversation_id', conversationId)
    .single();

  if (error) {
    if ((error as { code?: string }).code === 'PGRST116') return null;
    throw error;
  }

  return data as ConversationCaseNote;
}

export async function saveConversationCaseNote(
  conversationId: string,
  caseStatus: CaseStatus,
  privateNote: string
): Promise<void> {
  const db = getBrowserClient();
  const { data: authData } = await db.auth.getUser();

  const { error } = await db.from('conversation_case_notes').upsert(
    {
      conversation_id: conversationId,
      case_status: caseStatus,
      private_note: privateNote.trim() || null,
      updated_by: authData.user?.id ?? null,
    },
    { onConflict: 'conversation_id' }
  );

  if (error) throw error;
}
