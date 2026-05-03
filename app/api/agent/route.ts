import { NextRequest, NextResponse } from 'next/server';
import { runAgent } from '@/lib/agent/agent-core';

export const runtime = 'nodejs';

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { message?: string; user_id?: string; channel?: string };
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const userId = typeof body.user_id === 'string' ? body.user_id.trim() : '';
    const channel = typeof body.channel === 'string' ? body.channel.trim() : 'whatsapp';

    if (!message || !userId) {
      return NextResponse.json({ error: 'message and user_id are required.' }, { status: 400 });
    }

    const baseUrl = process.env.BASE_URL || new URL(req.url).origin;
    const result = await runAgent({ message, userId, channel, baseUrl });

    return NextResponse.json({ text: result.text });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected agent error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

