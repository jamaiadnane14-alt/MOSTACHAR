import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const AGENT_TIMEOUT_MS = 25000;
const MAX_WHATSAPP_RESPONSE_CHARS = 1000;

const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'lexia-maroc-verify';

type MessagePayload = {
  from: string;
  text?: string;
  image?: { id: string };
  document?: { id: string };
  type: string;
};

function extractMessage(body: unknown): MessagePayload | null {
  const payload = body as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{
            from?: string;
            type?: string;
            text?: { body?: string };
            image?: { id: string };
            document?: { id: string };
          }>;
        };
      }>;
    }>;
  };

  const raw = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!raw?.from) return null;

  const type = raw.type || 'text';

  if (type === 'text' && raw.text?.body) {
    return { from: raw.from, text: raw.text.body, type };
  }

  if (type === 'image') {
    return { from: raw.from, image: raw.image, type };
  }

  if (type === 'document') {
    return { from: raw.from, document: raw.document, type };
  }

  return null;
}

function normalizePhone(phone: string) {
  return phone.replace(/[^0-9]/g, '');
}

function formatWhatsAppResponse(text: string) {
  const withoutFences = text.replace(/```[\s\S]*?```/g, '').replace(/`([^`]+)`/g, '$1');
  const withoutHeadings = withoutFences.replace(/^#+\s*/gm, '');
  const withoutBold = withoutHeadings.replace(/\*\*(.*?)\*\*/g, '$1').replace(/__(.*?)__/g, '$1');
  const withoutBullets = withoutBold.replace(/^\s*[-*]\s+/gm, '- ');
  const compacted = withoutBullets.replace(/\n{3,}/g, '\n\n').trim();
  if (compacted.length <= MAX_WHATSAPP_RESPONSE_CHARS) return compacted;
  return `${compacted.slice(0, MAX_WHATSAPP_RESPONSE_CHARS - 3)}...`;
}

async function findOrCreateUserByPhone(phone: string) {
  const supabase = createServerClient();

  // 1. Check if a profile with this phone already exists
  const { data: existing, error: lookupError } = await supabase
    .from('profiles')
    .select('id, phone')
    .eq('phone', phone)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Phone lookup failed: ${lookupError.message}`);
  }

  if (existing?.id) return existing.id as string;

  // 2. No profile found — try to create a new auth user
  //    IMPORTANT: user_metadata fields are read by the handle_new_user() trigger.
  //    The DB requires: role in ('admin','client') and non-admin must have id_number (CIN constraint).
  const email = `wa-${phone}@temp.lexia`;
  let userId: string | null = null;

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email,
    email_confirm: true,
    user_metadata: {
      channel: 'whatsapp',
      phone,
      id_number: `WA-${phone}`,
      preferred_language: 'fr',
    },
  });

  if (created?.user?.id) {
    userId = created.user.id;
  }

  // 3. If createUser failed, the auth user may already exist from a prior attempt.
  //    The handle_new_user() trigger stored its email in profiles, so look up by email.
  if (!userId) {
    const { data: byEmail } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle();

    if (byEmail?.id) {
      userId = byEmail.id as string;
    }
  }

  if (!userId) {
    throw new Error(createError?.message || 'Unable to create or find auth user.');
  }

  // 4. Upsert profile — sets phone/role/id_number whether the row was trigger-created or not
  //    role must be 'client' (DB constraint: only 'admin' or 'client' allowed)
  const { error: profileError } = await supabase.from('profiles').upsert({
    id: userId,
    phone,
    role: 'client',
    id_number: `WA-${phone}`,
    preferred_language: 'fr',
  }, { onConflict: 'id' });

  if (profileError) {
    throw new Error(`Profile upsert failed: ${profileError.message}`);
  }

  return userId;
}

async function findOrCreateConversation(supabase: ReturnType<typeof createServerClient>, userId: string) {
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (existing?.id) return existing.id as string;

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      user_id: userId,
      title: 'WhatsApp',
      language: 'fr',
    })
    .select('id')
    .single();

  if (error || !data) throw new Error('Failed to create conversation.');
  return data.id as string;
}

async function persistMessage(
  supabase: ReturnType<typeof createServerClient>,
  conversationId: string,
  role: 'user' | 'assistant',
  content: string,
) {
  await supabase.from('conversation_messages').insert({
    conversation_id: conversationId,
    role,
    content,
  });
}

async function updateConversationMeta(
  supabase: ReturnType<typeof createServerClient>,
  conversationId: string,
  lastMessage: string,
) {
  await supabase
    .from('conversations')
    .update({ last_message: lastMessage, updated_at: new Date().toISOString() })
    .eq('id', conversationId);
}

async function sendWhatsAppMessage(phone: string, text: string) {
  const token = process.env.WHATSAPP_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;

  if (!token || !phoneNumberId) {
    throw new Error('Missing WhatsApp API configuration.');
  }

  const response = await fetch(`https://graph.facebook.com/v19.0/${phoneNumberId}/messages`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: phone,
      text: { body: text },
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`WhatsApp send failed (${response.status}): ${body}`);
  }
}

async function callAgent(baseUrl: string, userText: string, userId: string, controller: AbortController) {
  const queryRes = await fetch(`${baseUrl}/api/agent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: userText,
      user_id: userId,
      channel: 'whatsapp',
    }),
    signal: controller.signal,
  });

  const data = await queryRes.json().catch(() => ({}));
  const rawResponse = typeof data?.text === 'string' ? data.text : '';
  return { ok: queryRes.ok, text: rawResponse };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get('hub.mode');
  const token = searchParams.get('hub.verify_token');
  const challenge = searchParams.get('hub.challenge');

  if (mode === 'subscribe' && token === WHATSAPP_VERIFY_TOKEN && challenge) {
    return new NextResponse(challenge, { status: 200 });
  }

  return new NextResponse('Verification failed', { status: 403 });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);

    if (!body || body.object !== 'whatsapp_business_account') {
      return NextResponse.json({ ok: true });
    }

    const message = extractMessage(body);

    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const supabase = createServerClient();
    const phone = normalizePhone(message.from);

    if (!phone) {
      return NextResponse.json({ ok: true });
    }

    if (message.type !== 'text' || !message.text) {
      const replyText = "Nous ne pouvons traiter que les messages texte pour le moment. Veuillez envoyer votre question par ecrit.";
      const userId = await findOrCreateUserByPhone(phone);
      await sendWhatsAppMessage(phone, replyText);
      const conversationId = await findOrCreateConversation(supabase, userId);
      await persistMessage(supabase, conversationId, 'user', `[${message.type}]`);
      await persistMessage(supabase, conversationId, 'assistant', replyText);
      await updateConversationMeta(supabase, conversationId, replyText);
      return NextResponse.json({ ok: true });
    }

    const userId = await findOrCreateUserByPhone(phone);
    const userText = message.text.trim();

    if (!userText) {
      return NextResponse.json({ ok: true });
    }

    const baseUrl = process.env.BASE_URL || new URL(req.url).origin;
    const conversationId = await findOrCreateConversation(supabase, userId);

    await persistMessage(supabase, conversationId, 'user', userText);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);

    let replyText = 'Le service est temporairement indisponible. Veuillez reessayer plus tard.';

    try {
      const result = await callAgent(baseUrl, userText, userId, controller);
      if (result.ok && result.text) {
        replyText = formatWhatsAppResponse(result.text);
      }
    } finally {
      clearTimeout(timeout);
    }

    await persistMessage(supabase, conversationId, 'assistant', replyText);
    await updateConversationMeta(supabase, conversationId, replyText);
    await sendWhatsAppMessage(phone, replyText);

    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected WhatsApp error.';
    console.error('[whatsapp] Error:', err);
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
