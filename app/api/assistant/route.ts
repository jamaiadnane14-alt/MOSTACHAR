import { createServerClient as createSsrClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient as createServiceClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const MAX_QUERY_CHARS = 1200;
const MAX_CONTEXT_CHARS = 12000;

const SYSTEM_PROMPT = [
  'You are an internal assistant for a Moroccan legal platform.',
  'You support the admin team only.',
  'Your goals:',
  '- Analyze users and conversations.',
  '- Suggest appointments and follow-up priorities.',
  '- Suggest legal case actions.',
  '- Detect risky situations (urgent/legal/compliance/service risk).',
  '- Provide short business insights.',
  'Rules:',
  '- Use only the provided JSON context.',
  '- If information is missing, say exactly what data is missing.',
  '- Respond in French with concise sections: Resume, Risques, Actions recommandees.',
].join('\n');

function trimText(input: string, maxLength = 420) {
  if (input.length <= maxLength) return input;
  return `${input.slice(0, maxLength)}...`;
}

function buildAuthClient(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase public configuration.');
  }

  return createSsrClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(_cookiesToSet) {
        // No cookie writes are needed for this admin endpoint.
      },
    },
  });
}

async function ensureAdmin(req: NextRequest): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const supabase = buildAuthClient(req);

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return { ok: false, status: 401, error: 'Authentication required.' };
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError) {
    return { ok: false, status: 500, error: 'Unable to validate role.' };
  }

  if (profile?.role !== 'admin') {
    return { ok: false, status: 403, error: 'Admin access only.' };
  }

  return { ok: true };
}

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await ensureAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
    }

    const body = (await req.json()) as { query?: string };
    const query = typeof body.query === 'string' ? body.query.trim() : '';

    if (!query) {
      return NextResponse.json({ error: 'Query is required.' }, { status: 400 });
    }

    if (query.length > MAX_QUERY_CHARS) {
      return NextResponse.json(
        { error: `Query is too long (max ${MAX_QUERY_CHARS} chars).` },
        { status: 400 }
      );
    }

    if (!process.env.GROQ_API_KEY) {
      return NextResponse.json(
        { error: 'Missing GROQ_API_KEY environment variable.' },
        { status: 503 }
      );
    }

    const supabase = createServiceClient();

    const [usersResult, conversationsResult, messagesResult, handoffsResult, caseNotesResult] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, plan, phone, city, preferred_language, primary_legal_need, created_at')
        .order('created_at', { ascending: false })
        .limit(200),
      supabase
        .from('conversations')
        .select('id, user_id, title, language, message_count, last_message, created_at, updated_at')
        .order('updated_at', { ascending: false })
        .limit(300),
      supabase
        .from('conversation_messages')
        .select('id, conversation_id, role, content, created_at')
        .order('created_at', { ascending: false })
        .limit(500),
      supabase
        .from('conversation_handoffs')
        .select('id, conversation_id, client_id, reason, priority, status, requested_at, updated_at')
        .order('requested_at', { ascending: false })
        .limit(300),
      supabase
        .from('conversation_case_notes')
        .select('conversation_id, case_status, private_note, updated_at')
        .order('updated_at', { ascending: false })
        .limit(300),
    ]);

    const firstError =
      usersResult.error ||
      conversationsResult.error ||
      messagesResult.error ||
      handoffsResult.error ||
      caseNotesResult.error;

    if (firstError) {
      return NextResponse.json(
        { error: `Failed to load context: ${firstError.message}` },
        { status: 500 }
      );
    }

    const context = {
      generated_at: new Date().toISOString(),
      users: usersResult.data ?? [],
      conversations: conversationsResult.data ?? [],
      messages: (messagesResult.data ?? []).map(row => ({
        ...row,
        content: typeof row.content === 'string' ? trimText(row.content) : row.content,
      })),
      handoffs: (handoffsResult.data ?? []).map(row => ({
        ...row,
        reason: typeof row.reason === 'string' ? trimText(row.reason, 240) : row.reason,
      })),
      case_notes: (caseNotesResult.data ?? []).map(row => ({
        ...row,
        private_note:
          typeof row.private_note === 'string' ? trimText(row.private_note, 280) : row.private_note,
      })),
    };

    const contextString = JSON.stringify(context).slice(0, MAX_CONTEXT_CHARS);

    const aiRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'mixtral-8x7b-32768',
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: `Query: ${query}\nContext: ${contextString}`,
          },
        ],
      }),
    });

    const aiData = (await aiRes.json().catch(() => null)) as
      | {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string };
        }
      | null;

    if (!aiRes.ok) {
      const upstreamError = aiData?.error?.message || `Groq error (${aiRes.status})`;
      return NextResponse.json({ error: upstreamError }, { status: 502 });
    }

    const assistantMessage = aiData?.choices?.[0]?.message?.content;
    if (typeof assistantMessage !== 'string' || !assistantMessage.trim()) {
      return NextResponse.json({ error: 'Assistant response is empty.' }, { status: 502 });
    }

    return NextResponse.json({
      response: assistantMessage.trim(),
      meta: {
        users: context.users.length,
        conversations: context.conversations.length,
        messages: context.messages.length,
        handoffs: context.handoffs.length,
        caseNotes: context.case_notes.length,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected assistant error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
