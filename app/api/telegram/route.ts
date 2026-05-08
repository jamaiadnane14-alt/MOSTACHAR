import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const AGENT_TIMEOUT_MS = 25000;
const MAX_TELEGRAM_RESPONSE_CHARS = 3500;

function extractMessage(body: unknown) {
  const payload = body as {
    message?: {
      text?: string;
      chat?: { id?: number };
      from?: { id?: number; first_name?: string; last_name?: string };
    };
  };

  const message = payload.message;
  const text = message?.text;
  const chatId = message?.chat?.id;
  const from = message?.from;

  if (!text || !chatId || !from?.id) return null;

  const firstName = from.first_name?.trim() || '';
  const lastName = from.last_name?.trim() || '';
  const fullName = `${firstName} ${lastName}`.trim();

  return { text, chatId, telegramId: String(from.id), fullName };
}

function formatTelegramResponse(text: string) {
  const withoutFences = text.replace(/```[\s\S]*?```/g, '').replace(/`([^`]+)`/g, '$1');
  const withoutHeadings = withoutFences.replace(/^#+\s*/gm, '');
  const withoutBold = withoutHeadings.replace(/\*\*(.*?)\*\*/g, '$1').replace(/__(.*?)__/g, '$1');
  const compacted = withoutBold.replace(/\n{3,}/g, '\n\n').trim();
  if (compacted.length <= MAX_TELEGRAM_RESPONSE_CHARS) return compacted;
  return `${compacted.slice(0, MAX_TELEGRAM_RESPONSE_CHARS - 3)}...`;
}

async function findOrCreateUserByTelegramId(telegramId: string, fullName?: string) {
  const supabase = createServerClient();

  const { data: existing, error: lookupError } = await supabase
    .from('profiles')
    .select('id, telegram_id')
    .eq('telegram_id', telegramId)
    .maybeSingle();

  if (lookupError) {
    throw new Error(`Telegram lookup failed: ${lookupError.message}`);
  }

  if (existing?.id) return existing.id as string;

  const placeholderEmail = `telegram-${telegramId}@telegram.local`;
  const { data: created, error: createError } = await supabase.auth.admin.createUser({
    email: placeholderEmail,
    email_confirm: true,
    user_metadata: { channel: 'telegram', telegram_id: telegramId },
  });

  if (createError || !created?.user?.id) {
    throw new Error(createError?.message || 'Unable to create auth user.');
  }

  const userId = created.user.id;

  const { error: profileError } = await supabase.from('profiles').insert({
    id: userId,
    telegram_id: telegramId,
    role: 'client',
    preferred_language: 'fr',
    full_name: fullName || '',
  });

  if (profileError) {
    throw new Error(`Profile insert failed: ${profileError.message}`);
  }

  return userId;
}

async function sendTelegramMessage(chatId: number, text: string) {
  const token = process.env.TELEGRAM_TOKEN;

  if (!token) {
    throw new Error('Missing Telegram API configuration.');
  }

  const response = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Telegram send failed (${response.status}): ${body}`);
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    const message = extractMessage(body);

    if (!message) {
      return NextResponse.json({ ok: true });
    }

    const userText = message.text.trim();

    if (!userText) {
      return NextResponse.json({ ok: true });
    }

    const userId = await findOrCreateUserByTelegramId(message.telegramId, message.fullName);
    const baseUrl = process.env.BASE_URL || new URL(req.url).origin;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), AGENT_TIMEOUT_MS);

    let replyText = 'Le service est temporairement indisponible. Reessayez plus tard.';

    try {
      const agentRes = await fetch(`${baseUrl}/api/agent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: userText,
          user_id: userId,
          channel: 'telegram',
        }),
        signal: controller.signal,
      });

      const data = await agentRes.json().catch(() => ({}));
      const rawResponse = typeof data?.text === 'string' ? data.text : '';

      if (agentRes.ok && rawResponse) {
        replyText = formatTelegramResponse(rawResponse);
      }
    } finally {
      clearTimeout(timeout);
    }

    await sendTelegramMessage(message.chatId, replyText);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected Telegram error.';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}

