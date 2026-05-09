import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => null)) as {
      conversation_id?: string;
      text?: string;
    } | null;

    const conversationId = typeof body?.conversation_id === 'string' ? body.conversation_id : '';
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!conversationId || !text) {
      return NextResponse.json({ error: 'conversation_id and text are required.' }, { status: 400 });
    }

    const supabase = createServerClient();
    const { data: convo } = await supabase
      .from('whatsapp_conversations')
      .select('id, wa_user_id')
      .eq('id', conversationId)
      .single();

    if (!convo?.wa_user_id) {
      return NextResponse.json({ error: 'Conversation not found.' }, { status: 404 });
    }

    const { data: waUser } = await supabase
      .from('whatsapp_users')
      .select('phone')
      .eq('id', convo.wa_user_id)
      .single();

    if (!waUser?.phone) {
      return NextResponse.json({ error: 'WhatsApp user not found.' }, { status: 404 });
    }

    const token = process.env.WHATSAPP_TOKEN;
    const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

    if (!token || !phoneNumberId) {
      return NextResponse.json({ error: 'Missing WhatsApp API configuration.' }, { status: 500 });
    }

    async function fetchWithTimeoutAndRetries(input: RequestInfo, init: RequestInit = {},
      timeout = 30000, retries = 2) {
      for (let attempt = 0; attempt <= retries; attempt++) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        try {
          const res = await fetch(input, { ...init, signal: controller.signal });
          clearTimeout(id);
          return res;
        } catch (e) {
          clearTimeout(id);
          const isLast = attempt === retries;
          console.error(`[whatsapp-send] fetch attempt ${attempt + 1} failed:`, e);
          if (isLast) throw e;
          // exponential backoff before retrying
          const backoff = 500 * Math.pow(2, attempt);
          await new Promise((r) => setTimeout(r, backoff));
        }
      }
      throw new Error('Failed to fetch after retries');
    }

    const url = `https://graph.facebook.com/v19.0/${phoneNumberId}/messages`;
    const response = await fetchWithTimeoutAndRetries(url, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: waUser.phone,
        text: { body: text },
      }),
    }, 30000, 2);

    if (!response.ok) {
      const bodyText = await response.text().catch(() => '[unable to read response body]');
      console.error('[whatsapp-send] Graph API responded with non-OK:', response.status, bodyText);
      return NextResponse.json({ error: bodyText }, { status: 502 });
    }

    await supabase.from('whatsapp_messages').insert({
      conversation_id: conversationId,
      role: 'assistant',
      content: text,
    });

    await supabase
      .from('whatsapp_conversations')
      .update({ last_message: text, updated_at: new Date().toISOString() })
      .eq('id', conversationId);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected send error.';
    console.error('[whatsapp-send] Error:', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
