import { readFileSync } from 'fs';
import path from 'path';
import { createServerClient as createSsrClient } from '@supabase/ssr';
import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';

const MAX_QUESTION_CHARS = 1200;
const MAX_HISTORY_ITEMS = 8;
const MAX_HISTORY_CHARS = 600;

type RouterLanguage = 'fr' | 'ar';
type RouterDomain = 'travail' | 'famille' | 'immobilier' | 'societes' | 'penal' | 'administratif' | 'general';
type LlmProvider = 'groq' | 'openrouter' | 'openai' | 'deepseek';
type ChatScope = 'admin' | 'user' | 'unknown';

type LlmConfig = {
  provider: LlmProvider;
  endpoint: string;
  model: string;
  headers: Record<string, string>;
};

type LlmMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string;
};

type HistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

type RouterDecision = {
  mode: 'chat' | 'webhook';
  language: RouterLanguage;
  domain: RouterDomain;
  chat_response?: string;
  webhook_query?: string;
};

type LlmAttemptResult =
  | { ok: true; provider: LlmProvider; model: string; message: string }
  | { ok: false; provider: LlmProvider; model: string; error: string };

type QueryBody = {
  question?: string;
  user_id?: string;
  session_id?: string;
  channel?: string;
  language?: string;
  history?: unknown;
};

const DOMAIN_TO_METADATA = {
  travail: 'labor',
  famille: 'family',
  immobilier: 'real_estate',
  societes: 'commercial',
  penal: 'criminal',
  administratif: 'administrative',
  general: 'other',
} as const;

const DEFAULT_MIZAN_SYSTEM_PROMPT = [
  'You are Mizan, a Moroccan legal AI assistant.',
  'Decide when to answer directly vs. when legal research via webhook is needed.',
  'Use webhook for specific Moroccan legal references, procedures, and article-level questions.',
  'Chat normally for greetings, simple conversation, and follow-up clarification from existing context.',
  'Never invent legal references.',
  'French users receive French responses. Arabic/Darija users receive Darija with clear legal terms.',
].join('\n');

function loadMizanSystemPrompt() {
  try {
    const filePath = path.join(process.cwd(), 'system-prompt.md');
    const content = readFileSync(filePath, 'utf8').trim();
    return content || DEFAULT_MIZAN_SYSTEM_PROMPT;
  } catch {
    return DEFAULT_MIZAN_SYSTEM_PROMPT;
  }
}

const MIZAN_SYSTEM_PROMPT = loadMizanSystemPrompt();

const ROUTER_SYSTEM_PROMPT = `${MIZAN_SYSTEM_PROMPT}

BACKEND ROUTER MODE:
- You are deciding how the backend should proceed for the current user turn.
- Return STRICT JSON only, without markdown, explanation, or code fences.
- JSON schema:
{
  "mode": "chat" | "webhook",
  "language": "fr" | "ar",
  "domain": "travail" | "famille" | "immobilier" | "societes" | "penal" | "administratif" | "general",
  "chat_response": "required when mode=chat",
  "webhook_query": "required when mode=webhook"
}

ROUTING PRIORITY:
1) Use mode=chat for greeting/small talk/thanks/clarifying question/follow-up that can be answered from provided history.
2) Use mode=webhook for any legal lookup needing Moroccan law references, article numbers, legal procedures, rights/obligations, or if uncertain.
3) For mode=webhook, rewrite webhook_query as focused legal search terms in French.
4) Keep language aligned with the user input (fr or ar).
`;

const WEBHOOK_SYNTHESIS_SYSTEM_PROMPT = `${MIZAN_SYSTEM_PROMPT}

You are formatting a final answer for the end user from webhook legal research data.
- Do not ask to call any tool.
- Do not invent legal references.
- Use the legal response structure defined in system rules.
- If references are missing in webhook data, state that references were not found and give cautious general guidance.
- Return plain text only.
`;

function trimText(input: string, maxLength = 420) {
  if (input.length <= maxLength) return input;
  return `${input.slice(0, maxLength)}...`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function detectLanguage(question: string, requestedLanguage?: string): RouterLanguage {
  if (requestedLanguage === 'ar') return 'ar';
  if (requestedLanguage === 'fr') return 'fr';
  return /[\u0600-\u06FF]/.test(question) ? 'ar' : 'fr';
}

function normalizeLanguage(value: unknown, fallback: RouterLanguage): RouterLanguage {
  if (typeof value !== 'string') return fallback;
  const normalized = value.trim().toLowerCase();
  return normalized === 'ar' ? 'ar' : normalized === 'fr' ? 'fr' : fallback;
}

function normalizeDomain(value: unknown): RouterDomain {
  if (typeof value !== 'string') return 'general';
  const normalized = value.trim().toLowerCase();
  if (
    normalized === 'travail' ||
    normalized === 'famille' ||
    normalized === 'immobilier' ||
    normalized === 'societes' ||
    normalized === 'penal' ||
    normalized === 'administratif' ||
    normalized === 'general'
  ) {
    return normalized;
  }
  return 'general';
}

function sanitizeHistory(history: unknown): HistoryItem[] {
  if (!Array.isArray(history)) return [];

  const rows: HistoryItem[] = [];
  for (const item of history) {
    if (!isRecord(item)) continue;
    const role = item.role;
    const content = item.content;

    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string') continue;

    const cleaned = content.trim();
    if (!cleaned) continue;

    rows.push({
      role,
      content: trimText(cleaned, MAX_HISTORY_CHARS),
    });
  }

  return rows.slice(-MAX_HISTORY_ITEMS);
}

function inferDomainByKeywords(question: string): RouterDomain {
  const q = question.toLowerCase();

  if (/(travail|licenciement|contrat\s+de\s+travail|cnss|salaire|employe|employee|preavis|indemnit)/i.test(q)) {
    return 'travail';
  }
  if (/(famille|divorce|mariage|moudawana|garde|pension|nafaqa|erth|heritage|إرث|طلاق)/i.test(q)) {
    return 'famille';
  }
  if (/(immobilier|loyer|bail|location|propriete|hypotheque|terrain|عقار)/i.test(q)) {
    return 'immobilier';
  }
  if (/(sarl|sa\b|sas\b|societe|registre\s+de\s+commerce|rc\b|entreprise|commerce)/i.test(q)) {
    return 'societes';
  }
  if (/(penal|crime|plainte|police|tribunal\s+penal|جنائي|criminal)/i.test(q)) {
    return 'penal';
  }
  if (/(carte\s+nationale|passeport|administratif|prefecture|commune|anthropometrique|وثائق)/i.test(q)) {
    return 'administratif';
  }

  return 'general';
}

function shouldUseWebhookHeuristic(question: string): boolean {
  const q = question.toLowerCase();
  return /(article\s*\d+|\bart\.?\s*\d+|code\s+du\s+travail|code\s+de\s+la\s+famille|moudawana|code\s+penal|code\s+de\s+commerce|procedure|proc[eé]dure|quelle\s+est\s+la\s+loi|que\s+dit\s+la\s+loi|quel\s+article|droits?\s+et\s+obligations?|licenciement|indemnit[eé]|registre\s+de\s+commerce|cnss|inheritance|erth|إرث|شنو\s+كيقول\s+القانون|القانون|داهير|decret|décret)/i.test(q);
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

function parseRouterDecision(raw: string, fallbackLanguage: RouterLanguage): RouterDecision | null {
  const candidate = extractJsonObject(raw);
  if (!candidate) return null;

  try {
    const parsed = JSON.parse(candidate) as Record<string, unknown>;
    const modeRaw = typeof parsed.mode === 'string' ? parsed.mode.trim().toLowerCase() : '';

    if (modeRaw !== 'chat' && modeRaw !== 'webhook') {
      return null;
    }

    const language = normalizeLanguage(parsed.language, fallbackLanguage);
    const domain = normalizeDomain(parsed.domain);

    if (modeRaw === 'chat') {
      const chatResponse = typeof parsed.chat_response === 'string' ? parsed.chat_response.trim() : '';
      if (!chatResponse) return null;
      return {
        mode: 'chat',
        language,
        domain,
        chat_response: chatResponse,
      };
    }

    const webhookQuery = typeof parsed.webhook_query === 'string' ? parsed.webhook_query.trim() : '';
    if (!webhookQuery) return null;

    return {
      mode: 'webhook',
      language,
      domain,
      webhook_query: webhookQuery,
    };
  } catch {
    return null;
  }
}

function getTemperature() {
  const raw = Number.parseFloat(process.env.CHAT_TEMPERATURE || process.env.ASSISTANT_TEMPERATURE || '0.1');
  if (!Number.isFinite(raw)) return 0.1;
  return Math.min(1, Math.max(0, raw));
}

function getScopedModel(chatScope: ChatScope, providerModel: string | undefined, fallbackModel: string) {
  const scopedModel =
    chatScope === 'admin'
      ? process.env.ADMIN_CHAT_MODEL
      : chatScope === 'user'
        ? process.env.USER_CHAT_MODEL
        : undefined;

  const normalizedScoped = typeof scopedModel === 'string' ? scopedModel.trim() : '';
  const normalizedProviderModel = typeof providerModel === 'string' ? providerModel.trim() : '';
  if (normalizedProviderModel) return normalizedProviderModel;

  if (normalizedScoped) return normalizedScoped;

  const globalModel = typeof process.env.CHAT_MODEL === 'string' ? process.env.CHAT_MODEL.trim() : '';
  return globalModel || fallbackModel;
}

function buildAuthClient(req: NextRequest) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return null;
  }

  return createSsrClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll() {
        // Query endpoint does not need to persist auth cookies.
      },
    },
  });
}

async function resolveChatScope(req: NextRequest): Promise<ChatScope> {
  const supabase = buildAuthClient(req);
  if (!supabase) return 'unknown';

  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return 'unknown';
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', authData.user.id)
    .maybeSingle();

  if (profileError) return 'unknown';

  if (profile?.role === 'admin') return 'admin';
  if (profile?.role === 'client') return 'user';
  return 'unknown';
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

function buildProviderConfig(provider: LlmProvider, chatScope: ChatScope): { ok: true; config: LlmConfig } | { ok: false; error: string } {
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
        model: getScopedModel(chatScope, process.env.OPENROUTER_MODEL, 'qwen/qwen3-32b'),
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
        model: getScopedModel(chatScope, process.env.GROQ_MODEL, 'llama-3.3-70b-versatile'),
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
        model: getScopedModel(chatScope, process.env.OPENAI_MODEL, 'gpt-4o-mini'),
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
      model: getScopedModel(chatScope, process.env.DEEPSEEK_MODEL, 'deepseek-chat'),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
    },
  };
}

function getLlmConfig(chatScope: ChatScope): { ok: true; config: LlmConfig } | { ok: false; error: string } {
  const scopedProviderHint =
    chatScope === 'admin'
      ? process.env.ADMIN_CHAT_LLM_PROVIDER
      : chatScope === 'user'
        ? process.env.USER_CHAT_LLM_PROVIDER
        : '';

  const providerHint = normalizeProviderHint(
    scopedProviderHint || process.env.CHAT_LLM_PROVIDER || process.env.ASSISTANT_LLM_PROVIDER || ''
  );

  if (providerHint) {
    return buildProviderConfig(providerHint, chatScope);
  }

  const autoOrder: LlmProvider[] = ['openrouter', 'groq', 'openai', 'deepseek'];
  for (const provider of autoOrder) {
    if (hasProviderKey(provider)) {
      return buildProviderConfig(provider, chatScope);
    }
  }

  return {
    ok: false,
    error: 'No chat provider key configured. Set one of: OPENROUTER_API_KEY, GROQ_API_KEY, OPENAI_API_KEY, DEEPSEEK_API_KEY.',
  };
}

async function requestLlmMessage(config: LlmConfig, messages: LlmMessage[]): Promise<LlmAttemptResult> {
  const aiRes = await fetch(config.endpoint, {
    method: 'POST',
    headers: config.headers,
    body: JSON.stringify({
      model: config.model,
      temperature: getTemperature(),
      messages,
    }),
  });

  const raw = await aiRes.text();

  let aiData: {
    choices?: Array<{ message?: { content?: string } }>;
    error?: { message?: string };
    message?: string;
  } | null = null;

  try {
    aiData = raw
      ? (JSON.parse(raw) as {
          choices?: Array<{ message?: { content?: string } }>;
          error?: { message?: string };
          message?: string;
        })
      : null;
  } catch {
    aiData = null;
  }

  if (!aiRes.ok) {
    const upstreamError =
      aiData?.error?.message ||
      aiData?.message ||
      raw?.trim() ||
      `${config.provider} error (${aiRes.status})`;

    return {
      ok: false,
      provider: config.provider,
      model: config.model,
      error: trimText(upstreamError, 220),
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
    message: assistantMessage.trim(),
  };
}

function getWebhookUrl() {
  return process.env.N8N_WEBHOOK_URL || process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL || '';
}

function defaultWebhookFailureMessage(language: RouterLanguage) {
  if (language === 'ar') {
    return 'ماقدرتش نوصل للمراجع القانونية دابا. نقدر نعطيك توجيه عام، ولكن الأفضل تشاور محامي باش تاخذ جواب دقيق على حالتك.';
  }

  return 'Je n\'ai pas pu acceder aux references legales pour le moment. Je peux donner une orientation generale, mais pour votre cas precis il est recommande de consulter un avocat.';
}

async function callWebhook(payload: Record<string, unknown>, webhookUrl: string) {
  const response = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });

  const raw = await response.text();
  let data: unknown = null;

  try {
    data = raw ? JSON.parse(raw) : null;
  } catch {
    data = null;
  }

  return {
    ok: response.ok,
    status: response.status,
    raw,
    data,
  };
}

function extractWebhookResponseText(data: unknown, raw: string): string | null {
  if (isRecord(data)) {
    const direct = data.response;
    if (typeof direct === 'string' && direct.trim()) return direct.trim();

    const answer = data.answer;
    if (typeof answer === 'string' && answer.trim()) return answer.trim();

    const message = data.message;
    if (typeof message === 'string' && message.trim()) return message.trim();
  }

  const rawText = raw.trim();
  return rawText || null;
}

function normalizeSessionId(input: unknown) {
  if (typeof input === 'string' && input.trim()) return input.trim();
  return `sess_${Date.now()}`;
}

function normalizeUserId(input: unknown) {
  if (typeof input !== 'string') return '';
  return input.trim();
}

function normalizeQuestion(input: unknown) {
  if (typeof input !== 'string') return '';
  return input.trim();
}

function mapDomainToMetadata(domain: RouterDomain) {
  return DOMAIN_TO_METADATA[domain];
}

function buildRouterInput(question: string, history: HistoryItem[], requestedLanguage: RouterLanguage) {
  const historyBlock = history.length
    ? history.map(item => `${item.role}: ${item.content}`).join('\n')
    : '(no prior turns)';

  return [
    `requested_language: ${requestedLanguage}`,
    `history:\n${historyBlock}`,
    `current_user_message: ${question}`,
  ].join('\n\n');
}

async function synthesizeFromWebhook(
  config: LlmConfig,
  question: string,
  language: RouterLanguage,
  webhookData: unknown
) {
  const legalPayload = typeof webhookData === 'string'
    ? webhookData
    : JSON.stringify(webhookData ?? {}, null, 2);

  const result = await requestLlmMessage(config, [
    { role: 'system', content: WEBHOOK_SYNTHESIS_SYSTEM_PROMPT },
    {
      role: 'user',
      content: [
        `User language: ${language}`,
        `User question: ${question}`,
        `Webhook legal data:\n${trimText(legalPayload, 12000)}`,
      ].join('\n\n'),
    },
  ]);

  if (!result.ok) return null;
  return result.message.trim();
}

export async function POST(req: NextRequest) {
  const body = (await req.json()) as QueryBody;
  const question = normalizeQuestion(body.question);
  const sessionId = normalizeSessionId(body.session_id);
  const userId = normalizeUserId(body.user_id);

  if (!question) {
    return NextResponse.json(
      {
        success: false,
        session_id: sessionId,
        response: 'Question manquante.',
      },
      { status: 400 }
    );
  }

  if (question.length > MAX_QUESTION_CHARS) {
    return NextResponse.json(
      {
        success: false,
        session_id: sessionId,
        response: `Question trop longue (max ${MAX_QUESTION_CHARS} caracteres).`,
      },
      { status: 400 }
    );
  }

  const requestedLanguage = detectLanguage(question, body.language);
  const history = sanitizeHistory(body.history);
  const domainFromQuestion = inferDomainByKeywords(question);
  const webhookUrl = getWebhookUrl();
  const chatScope = await resolveChatScope(req);

  const llm = getLlmConfig(chatScope);
  if (!llm.ok) {
    if (!webhookUrl) {
      return NextResponse.json(
        {
          success: false,
          session_id: sessionId,
          response: 'Service temporairement indisponible: ni routeur LLM ni webhook n8n ne sont configures.',
          error: llm.error,
        },
        { status: 503 }
      );
    }

    const legacyPayload: Record<string, unknown> = {
      question,
      session_id: sessionId,
      user_id: userId || undefined,
      language: requestedLanguage,
      channel: body.channel || 'chat',
      conversation_id: sessionId,
      domain: domainFromQuestion,
      query: question,
    };

    const upstream = await callWebhook(legacyPayload, webhookUrl);
    if (!upstream.ok) {
      return NextResponse.json(
        {
          success: false,
          session_id: sessionId,
          response: defaultWebhookFailureMessage(requestedLanguage),
          error: trimText(upstream.raw || `Webhook error (${upstream.status})`, 220),
        },
        { status: 502 }
      );
    }

    if (isRecord(upstream.data)) {
      const responseText = extractWebhookResponseText(upstream.data, upstream.raw) || defaultWebhookFailureMessage(requestedLanguage);

      return NextResponse.json({
        ...upstream.data,
        success: typeof upstream.data.success === 'boolean' ? upstream.data.success : true,
        session_id: typeof upstream.data.session_id === 'string' ? upstream.data.session_id : sessionId,
        response: responseText,
      });
    }

    return NextResponse.json({
      success: true,
      session_id: sessionId,
      response: extractWebhookResponseText(upstream.data, upstream.raw) || defaultWebhookFailureMessage(requestedLanguage),
      metadata: {
        domain: mapDomainToMetadata(domainFromQuestion),
        confidence: 'medium',
        rag_used: true,
        language: requestedLanguage,
      },
    });
  }

  const routerResult = await requestLlmMessage(llm.config, [
    { role: 'system', content: ROUTER_SYSTEM_PROMPT },
    { role: 'user', content: buildRouterInput(question, history, requestedLanguage) },
  ]);

  let decision: RouterDecision | null = null;

  if (routerResult.ok) {
    decision = parseRouterDecision(routerResult.message, requestedLanguage);

    if (!decision) {
      if (shouldUseWebhookHeuristic(question)) {
        decision = {
          mode: 'webhook',
          language: requestedLanguage,
          domain: domainFromQuestion,
          webhook_query: question,
        };
      } else {
        decision = {
          mode: 'chat',
          language: requestedLanguage,
          domain: domainFromQuestion,
          chat_response: routerResult.message,
        };
      }
    }
  } else {
    if (!webhookUrl) {
      return NextResponse.json(
        {
          success: false,
          session_id: sessionId,
          response: 'Le routeur IA est indisponible et aucun webhook n8n n\'est configure.',
          error: `${routerResult.provider}/${routerResult.model}: ${routerResult.error}`,
        },
        { status: 502 }
      );
    }

    decision = {
      mode: 'webhook',
      language: requestedLanguage,
      domain: domainFromQuestion,
      webhook_query: question,
    };
  }

  if (decision.mode === 'chat') {
    return NextResponse.json({
      success: true,
      session_id: sessionId,
      response: decision.chat_response,
      metadata: {
        domain: mapDomainToMetadata(decision.domain),
        confidence: 'medium',
        rag_used: false,
        language: decision.language,
      },
    });
  }

  if (!webhookUrl) {
    return NextResponse.json(
      {
        success: false,
        session_id: sessionId,
        response: defaultWebhookFailureMessage(decision.language),
        error: 'N8N webhook URL is not configured. Set N8N_WEBHOOK_URL or NEXT_PUBLIC_N8N_WEBHOOK_URL.',
      },
      { status: 503 }
    );
  }

  const webhookPayload: Record<string, unknown> = {
    query: decision.webhook_query,
    question,
    language: decision.language,
    domain: decision.domain,
    conversation_id: sessionId,
    session_id: sessionId,
    user_id: userId || undefined,
    channel: body.channel || 'chat',
    history,
  };

  const webhookResult = await callWebhook(webhookPayload, webhookUrl);

  if (!webhookResult.ok) {
    return NextResponse.json(
      {
        success: false,
        session_id: sessionId,
        response: defaultWebhookFailureMessage(decision.language),
        error: trimText(webhookResult.raw || `Webhook error (${webhookResult.status})`, 220),
      },
      { status: 502 }
    );
  }

  let responseText = extractWebhookResponseText(webhookResult.data, webhookResult.raw);

  if (!responseText) {
    responseText = await synthesizeFromWebhook(llm.config, question, decision.language, webhookResult.data);
  }

  if (!responseText) {
    responseText = defaultWebhookFailureMessage(decision.language);
  }

  if (isRecord(webhookResult.data)) {
    const payloadMetadata = isRecord(webhookResult.data.metadata)
      ? webhookResult.data.metadata
      : {
          domain: mapDomainToMetadata(decision.domain),
          confidence: 'medium',
          rag_used: true,
          language: decision.language,
        };

    return NextResponse.json({
      ...webhookResult.data,
      success: typeof webhookResult.data.success === 'boolean' ? webhookResult.data.success : true,
      session_id: typeof webhookResult.data.session_id === 'string' ? webhookResult.data.session_id : sessionId,
      response: responseText,
      metadata: payloadMetadata,
    });
  }

  return NextResponse.json({
    success: true,
    session_id: sessionId,
    response: responseText,
    metadata: {
      domain: mapDomainToMetadata(decision.domain),
      confidence: 'medium',
      rag_used: true,
      language: decision.language,
    },
  });
}
