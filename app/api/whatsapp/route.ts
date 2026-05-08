import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const AGENT_TIMEOUT_MS = 25000;
const MAX_WHATSAPP_RESPONSE_CHARS = 1000;

function extractMessage(body: unknown) {
  const payload = body as {
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{
            from?: string;
            text?: { body?: string };
          }>;
        };
      }>;
    }>;
  };

  const message = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
  if (!message?.from || !message?.text?.body) return null;
  return { from: message.from, text: message.text.body };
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

  const { data: existing, error: lookupError } = await supabase
    .from('profiles')
    .select('id, phone')
    .eq('phone', phone)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Phone lookup failed: ${lookupError.message}`);
  }

  if (existing?.id) return existing.id as string;

  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    phone,
    phone_confirm: true,
    user_metadata: { channel: 'whatsapp' },
  });

  if (createError || !created?.user?.id) {
    throw new Error(createError?.message || 'Unable to create auth user.');
  }

  const userId = created.user.id;

  const { error: profileError } = await supabase.from('profiles').insert({
    id: userId,
    phone,
    role: 'client',
    preferred_language: 'fr',
  });

  if (profileError) {
    throw new Error(`Profile insert failed: ${profileError.message}`);
  }

  return userId;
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

const WHATSAPP_VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'lexia-maroc-verify';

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
    const message = extractMessage(body);

    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const phone = normalizePhone(message.from);
    const userText = message.text.trim();

    if (!phone || !userText) {
      return NextResponse.json({ ok: true });
    }

    const userId = await findOrCreateUserByPhone(phone);
    const baseUrl = process.env.BASE_URL || new URL(req.url).origin;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);

    let replyText = 'Le service est temporairement indisponible. Veuillez réessayer plus tard.';

    try {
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

      if (queryRes.ok && rawResponse) {
        replyText = formatWhatsAppResponse(rawResponse);
      }
    } finally {
      clearTimeout(timeout);
    }

    await sendWhatsAppMessage(phone, replyText);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected WhatsApp error.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

