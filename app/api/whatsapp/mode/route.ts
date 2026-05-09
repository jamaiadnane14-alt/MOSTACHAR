import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      conversation_id?: string;
      mode?: 'agent' | 'human';
    } | null;

    const conversationId = typeof body?.conversation_id === 'string' ? body.conversation_id : '';
    const mode = body?.mode === 'human' ? 'human' : body?.mode === 'agent' ? 'agent' : '';

    if (!conversationId || !mode) {
      return NextResponse.json({ error: 'conversation_id and mode are required.' }, { status: 400 });
    }

    const supabase = createServerClient();
    const { error } = await supabase
      .from('whatsapp_conversations')
      .update({ mode })
      .eq('id', conversationId);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected mode error.';
    console.error('[whatsapp-mode] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
