import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  const body = await req.json();
  const webhookUrl = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL;

  if (!webhookUrl) {
    return NextResponse.json({
      success: false,
      session_id: body.session_id || '',
      response: '⚠️ Webhook URL not configured. Set NEXT_PUBLIC_N8N_WEBHOOK_URL in .env.local',
    }, { status: 503 });
  }

  try {
    const upstream = await fetch(webhookUrl, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });
    const data = await upstream.json();
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({
      success: false,
      session_id: body.session_id || '',
      response: 'Le service est temporairement indisponible.',
    }, { status: 502 });
  }
}
