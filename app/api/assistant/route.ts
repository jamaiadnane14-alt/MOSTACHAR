import { createServerClient as createSsrClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';
import { createServerClient as createServiceClient } from '@/lib/supabase-server';

export const runtime = 'nodejs';

const MAX_QUERY_CHARS = 1200;
const MAX_CONTEXT_CHARS = 12000;

type LlmProvider = 'groq' | 'openrouter' | 'openai' | 'deepseek';
type LlmConfig = {
  provider: LlmProvider;
  endpoint: string;
  model: string;
  headers: Record<string, string>;
};

type AppointmentReminderAction = {
  type: 'appointment_reminder';
  user_id: string;
  title: string;
  reminder_at: string;
  notes: string | null;
};

type ParsedAssistantPayload = {
  answer: string;
  target_user_id: string | null;
  actions: unknown;
};

type LlmAttemptResult =
  | { ok: true; provider: LlmProvider; model: string; message: string }
  | { ok: false; provider: LlmProvider; model: string; error: string };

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
  '- Respond in French inside answer with concise sections: Resume, Risques, Actions recommandees.',
  '- Return STRICT JSON only (no markdown, no code fence) with keys: answer, target_user_id, actions.',
  '- answer must be a string for human reading.',
  '- target_user_id must be a UUID string when the request is about one user, otherwise null.',
  '- actions must be an array. Use type appointment_reminder when an appointment/reminder is requested.',
  '- appointment_reminder format: {"type":"appointment_reminder","user_id":"<uuid>","title":"<short title>","reminder_at":"<ISO-8601 datetime>","notes":"<optional text>"}.',
  '- If date/time is missing or uncertain, do not create action and explain in answer.',
].join('\n');

function trimText(input: string, maxLength = 420) {
  if (input.length <= maxLength) return input;
  return `${input.slice(0, maxLength)}...`;
}

function isUuid(value: string | null | undefined) {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

function extractJsonObject(raw: string) {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{') && trimmed.endsWith('}')) return trimmed;

  const fenced =
    trimmed.match(/```json\s*([\s\S]*?)```/i)?.[1] ||
    trimmed.match(/```\s*([\s\S]*?)```/i)?.[1];

  if (fenced) return fenced.trim();

  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);

  return null;
}

function parseAssistantPayload(raw: string): ParsedAssistantPayload | null {
  const candidate = extractJsonObject(raw);
  if (!candidate) return null;

  try {
    const parsed = JSON.parse(candidate) as {
      answer?: unknown;
      target_user_id?: unknown;
      actions?: unknown;
    };

    if (typeof parsed.answer !== 'string') return null;

    const targetUserId =
      typeof parsed.target_user_id === 'string' && isUuid(parsed.target_user_id)
        ? parsed.target_user_id
        : null;

    return {
      answer: parsed.answer,
      target_user_id: targetUserId,
      actions: parsed.actions,
    };
  } catch {
    return null;
  }
}

function normalizeAppointmentActions(
  actions: unknown,
  fallbackUserId: string | null
): AppointmentReminderAction[] {
  if (!Array.isArray(actions)) return [];

  const normalized: AppointmentReminderAction[] = [];

  for (const action of actions) {
    if (!action || typeof action !== 'object') continue;
    const row = action as Record<string, unknown>;

    if (row.type !== 'appointment_reminder') continue;

    const explicitUserId = typeof row.user_id === 'string' && isUuid(row.user_id) ? row.user_id : null;
    const userId = explicitUserId || fallbackUserId;
    if (!userId) continue;

    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const reminderRaw = typeof row.reminder_at === 'string' ? row.reminder_at.trim() : '';
    const reminderDate = new Date(reminderRaw);

    if (!title || Number.isNaN(reminderDate.getTime())) continue;

    const notes = typeof row.notes === 'string' && row.notes.trim() ? trimText(row.notes.trim(), 320) : null;

    normalized.push({
      type: 'appointment_reminder',
      user_id: userId,
      title: trimText(title, 140),
      reminder_at: reminderDate.toISOString(),
      notes,
    });
  }

  return normalized;
}

function getTemperature() {
  const raw = Number.parseFloat(process.env.ASSISTANT_TEMPERATURE || '0.2');
  if (!Number.isFinite(raw)) return 0.2;
  return Math.min(1, Math.max(0, raw));
}

function normalizeProviderHint(value: string): LlmProvider | null {
  const normalized = value.trim().toLowerCase();
  if (normalized === 'groq') return 'groq';
  if (normalized === 'openrouter') return 'openrouter';
  if (normalized === 'openai') return 'openai';
  if (normalized === 'deepseek') return 'deepseek';
  return null;
}

function hasProviderKey(provider: LlmProvider) {
  if (provider === 'openrouter') return !!process.env.OPENROUTER_API_KEY;
  if (provider === 'groq') return !!process.env.GROQ_API_KEY;
  if (provider === 'openai') return !!process.env.OPENAI_API_KEY;
  return !!process.env.DEEPSEEK_API_KEY;
}

function getEnvTrim(name: string) {
  const value = process.env[name];
  if (typeof value !== 'string') return '';
  return value.trim();
}

function getAssistantModel(provider: LlmProvider, providerModelEnv: string, fallbackModel: string) {
  const assistantGlobalModel = getEnvTrim('ASSISTANT_MODEL_NAME') || getEnvTrim('ASSISTANT_MODEL');
  if (assistantGlobalModel) return assistantGlobalModel;

  const assistantScopedModel =
    provider === 'openrouter'
      ? getEnvTrim('ASSISTANT_OPENROUTER_MODEL')
      : provider === 'groq'
        ? getEnvTrim('ASSISTANT_GROQ_MODEL')
        : provider === 'openai'
          ? getEnvTrim('ASSISTANT_OPENAI_MODEL')
          : getEnvTrim('ASSISTANT_DEEPSEEK_MODEL');

  if (assistantScopedModel) return assistantScopedModel;

  const providerModel = getEnvTrim(providerModelEnv);
  if (providerModel) return providerModel;

  return fallbackModel;
}

function buildProviderConfig(provider: LlmProvider): { ok: true; config: LlmConfig } | { ok: false; error: string } {
  if (provider === 'openrouter') {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return { ok: false, error: 'Missing OPENROUTER_API_KEY environment variable.' };
    }

    return {
      ok: true,
      config: {
        provider: 'openrouter',
        endpoint: process.env.OPENROUTER_BASE_URL || 'https://openrouter.ai/api/v1/chat/completions',
        model: getAssistantModel('openrouter', 'OPENROUTER_MODEL', 'qwen/qwen3-32b'),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
          ...(process.env.OPENROUTER_SITE_URL ? { 'HTTP-Referer': process.env.OPENROUTER_SITE_URL } : {}),
          ...(process.env.OPENROUTER_APP_NAME ? { 'X-Title': process.env.OPENROUTER_APP_NAME } : {}),
        },
      },
    };
  }

  if (provider === 'groq') {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      return { ok: false, error: 'Missing GROQ_API_KEY environment variable.' };
    }

    return {
      ok: true,
      config: {
        provider: 'groq',
        endpoint: process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1/chat/completions',
        model: getAssistantModel('groq', 'GROQ_MODEL', 'mixtral-8x7b-32768'),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      },
    };
  }

  if (provider === 'openai') {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return { ok: false, error: 'Missing OPENAI_API_KEY environment variable.' };
    }

    return {
      ok: true,
      config: {
        provider: 'openai',
        endpoint: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1/chat/completions',
        model: getAssistantModel('openai', 'OPENAI_MODEL', 'gpt-4o-mini'),
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
      },
    };
  }

  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    return { ok: false, error: 'Missing DEEPSEEK_API_KEY environment variable.' };
  }

  return {
    ok: true,
    config: {
      provider: 'deepseek',
      endpoint: process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com/chat/completions',
      model: getAssistantModel('deepseek', 'DEEPSEEK_MODEL', 'deepseek-chat'),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    },
  };
}

function getLlmConfig(): { ok: true; config: LlmConfig } | { ok: false; error: string } {
  const providerHint = normalizeProviderHint(process.env.ASSISTANT_LLM_PROVIDER || '');

  if (providerHint) {
    return buildProviderConfig(providerHint);
  }

  const autoOrder: LlmProvider[] = ['openrouter', 'groq', 'openai', 'deepseek'];
  for (const provider of autoOrder) {
    if (hasProviderKey(provider)) {
      return buildProviderConfig(provider);
    }
  }

  return {
    ok: false,
    error: 'No assistant provider key configured. Set one of: OPENROUTER_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, DEEPSEEK_API_KEY.',
  };
}

function getFallbackLlmConfig(primaryProvider: LlmProvider): LlmConfig | null {
  const assistantGlobalModel = (process.env.ASSISTANT_MODEL_NAME || process.env.ASSISTANT_MODEL || '').trim();
  if (assistantGlobalModel) return null;

  const fallbackOrder: LlmProvider[] = ['openrouter', 'groq', 'openai', 'deepseek'];
  for (const provider of fallbackOrder) {
    if (provider === primaryProvider || !hasProviderKey(provider)) continue;

    const result = buildProviderConfig(provider);
    if (!result.ok) continue;

    const fallbackModel = (process.env.ASSISTANT_FALLBACK_MODEL || '').trim();
    if (fallbackModel) {
      return {
        ...result.config,
        model: fallbackModel,
      };
    }

    return result.config;
  }

  return null;
}

async function requestLlmMessage(config: LlmConfig, query: string, targetUserId: string, contextString: string): Promise<LlmAttemptResult> {
  const aiRes = await fetch(config.endpoint, {
    method: 'POST',
    headers: config.headers,
    body: JSON.stringify({
      model: config.model,
      temperature: getTemperature(),
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `TargetUserId: ${targetUserId || 'null'}\nQuery: ${query}\nContext: ${contextString}`,
        },
      ],
    }),
  });

  const raw = await aiRes.text();

  let aiData: {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
    message?: string;
  } | null = null;

  try {
    aiData = raw ? (JSON.parse(raw) as {
      choices?: Array<{ message?: { content?: string } }>;
      error?: { message?: string };
      message?: string;
    } | null) : null;
  } catch {
    aiData = null;
  }

  if (!aiRes.ok) {
    const upstreamError =
      (aiData && 'error' in aiData && aiData.error && 'message' in aiData.error ? aiData.error.message : undefined) ||
      (aiData && 'message' in aiData ? aiData.message : undefined) ||
      raw?.trim() ||
      `${config.provider} error (${aiRes.status})`;

    return {
      ok: false,
      provider: config.provider,
      model: config.model,
      error: trimText(upstreamError as string, 220),
    };
  }

  const assistantMessage = aiData?.choices?.[0]?.message?.content;
  if (typeof assistantMessage !== 'string' || !assistantMessage.trim()) {
    return {
      ok: false,
      provider: config.provider,
      model: config.model,
      error: 'Assistant response is empty.',
    };
  }

  return {
    ok: true,
    provider: config.provider,
    model: config.model,
    message: assistantMessage,
  };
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
      setAll() {
        // No cookie writes are needed for this admin endpoint.
      },
    },
  });
}

async function ensureAdmin(req: NextRequest): Promise<
  { ok: true; adminUserId: string } | { ok: false; status: number; error: string }
> {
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

  return { ok: true, adminUserId: authData.user.id };
}

export async function POST(req: NextRequest) {
  try {
    const adminCheck = await ensureAdmin(req);
    if (!adminCheck.ok) {
      return NextResponse.json({ error: adminCheck.error }, { status: adminCheck.status });
    }

    const body = (await req.json()) as { query?: string; targetUserId?: string; persist?: boolean };
    const query = typeof body.query === 'string' ? body.query.trim() : '';
    const targetUserId = typeof body.targetUserId === 'string' ? body.targetUserId.trim() : '';
    const persistRequested = body.persist !== false;

    if (!query) {
      return NextResponse.json({ error: 'Query is required.' }, { status: 400 });
    }

    if (query.length > MAX_QUERY_CHARS) {
      return NextResponse.json(
        { error: `Query is too long (max ${MAX_QUERY_CHARS} chars).` },
        { status: 400 }
      );
    }

    if (targetUserId && !isUuid(targetUserId)) {
      return NextResponse.json({ error: 'targetUserId must be a valid UUID.' }, { status: 400 });
    }

    const llm = getLlmConfig();
    if (!llm.ok) {
      return NextResponse.json({ error: llm.error }, { status: 503 });
    }

    const supabase = createServiceClient();

    const [usersResult, conversationsResult, messagesResult, handoffsResult, caseNotesResult, appointmentsResult] = await Promise.all([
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
      supabase
        .from('client_appointments')
        .select('id, user_id, title, scheduled_at, status, created_at')
        .order('scheduled_at', { ascending: false })
        .limit(300),
    ]);

    const firstError =
      usersResult.error ||
      conversationsResult.error ||
      messagesResult.error ||
      handoffsResult.error ||
      caseNotesResult.error ||
      appointmentsResult.error;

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
      appointments: appointmentsResult.data ?? [],
    };

    const contextString = JSON.stringify(context).slice(0, MAX_CONTEXT_CHARS);

    const attempts: LlmConfig[] = [llm.config];
    const fallback = getFallbackLlmConfig(llm.config.provider);
    if (fallback) attempts.push(fallback);

    const failures: Array<{ provider: LlmProvider; model: string; error: string }> = [];
    let assistantMessage = '';
    let providerUsed: LlmProvider = llm.config.provider;
    let modelUsed = llm.config.model;

    for (const config of attempts) {
      const result = await requestLlmMessage(config, query, targetUserId, contextString);
      if (result.ok) {
        assistantMessage = result.message;
        providerUsed = result.provider;
        modelUsed = result.model;
        break;
      }

      failures.push({
        provider: result.provider,
        model: result.model,
        error: result.error,
      });
    }

    if (!assistantMessage) {
      const diagnostic = failures
        .map(entry => `${entry.provider}/${entry.model}: ${entry.error}`)
        .join(' | ');
      return NextResponse.json(
        {
          error:
            'Le fournisseur IA est indisponible pour le moment. Verifiez la cle API, le modele configure et les credits fournisseur.',
          details: diagnostic,
        },
        { status: 502 }
      );
    }

    const parsedPayload = parseAssistantPayload(assistantMessage);
    const responseText = (parsedPayload?.answer || assistantMessage).trim();
    const scopedUserId =
      targetUserId ||
      (parsedPayload?.target_user_id && isUuid(parsedPayload.target_user_id) ? parsedPayload.target_user_id : null);

    const appointmentActions = normalizeAppointmentActions(parsedPayload?.actions, scopedUserId);

    let logSaved = false;
    let logId: string | null = null;
    let remindersCreated = 0;
    let persistenceWarning: string | null = null;

    if (persistRequested) {
      const { data: insertedLog, error: logError } = await supabase
        .from('assistant_user_logs')
        .insert({
          user_id: scopedUserId,
          admin_id: adminCheck.adminUserId,
          query,
          response: responseText,
          actions: appointmentActions,
        })
        .select('id')
        .single();

      if (logError) {
        persistenceWarning = `Assistant log not saved: ${logError.message}`;
      } else {
        logSaved = true;
        logId = insertedLog.id as string;
      }

      if (appointmentActions.length > 0) {
        const reminderRows = appointmentActions.map(action => ({
          user_id: action.user_id,
          source_log_id: logId,
          title: action.title,
          notes: action.notes,
          reminder_at: action.reminder_at,
          status: 'pending',
          created_by: adminCheck.adminUserId,
        }));

        const { error: reminderError } = await supabase.from('user_reminders').insert(reminderRows);
        if (reminderError) {
          persistenceWarning = persistenceWarning
            ? `${persistenceWarning}; reminders not saved: ${reminderError.message}`
            : `Reminders not saved: ${reminderError.message}`;
        } else {
          remindersCreated = reminderRows.length;
        }
      }
    }

    return NextResponse.json({
      response: responseText,
      meta: {
        persistRequested,
        actionsDetected: appointmentActions.length,
        users: context.users.length,
        conversations: context.conversations.length,
        messages: context.messages.length,
        handoffs: context.handoffs.length,
        caseNotes: context.case_notes.length,
        appointments: context.appointments.length,
        provider: providerUsed,
        model: modelUsed,
        scopedUserId,
        logSaved,
        remindersCreated,
        ...(persistenceWarning ? { persistenceWarning } : {}),
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected assistant error.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
