# Mizan — Moroccan Legal AI Interface

Glassmorphism Next.js 14 interface for the Moroccan Legal AI system.

## Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Framer Motion
- Recharts
- Lucide React

## Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your n8n webhook URL and Groq key

# 3. Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Pages

- `/chat`      — AI legal assistant chat
- `/dashboard` — Case statistics & system status
- `/laws`      — Indexed law sources browser
- `/history`   — Case logs with detail view
- `/admin/assistant` — Internal admin assistant for ops/risk insights

## Connect to n8n

Set your webhook URL in `.env.local`:

- `N8N_WEBHOOK_URL=...` (recommended, server-side)
- or `NEXT_PUBLIC_N8N_WEBHOOK_URL=...` (legacy fallback)

User chat now uses `/api/query` with an LLM router layer:

- For greetings/simple follow-ups, the route answers directly (no webhook).
- For legal lookup intents, the route calls n8n with normalized payload:
  - `query`, `language`, `domain`, `conversation_id`, `user_id`.

Optional LLM router settings:

- `CHAT_LLM_PROVIDER=groq|openrouter|openai|deepseek`
- Optional split by portal role:
  - `ADMIN_CHAT_LLM_PROVIDER=...`
  - `USER_CHAT_LLM_PROVIDER=...`
- Optional provider keys:
  - `GROQ_API_KEY=...`
  - `OPENROUTER_API_KEY=...`
  - `OPENAI_API_KEY=...`
  - `DEEPSEEK_API_KEY=...`
- Optional provider models:
  - `GROQ_MODEL=...`
  - `OPENROUTER_MODEL=...`
  - `OPENAI_MODEL=...`
  - `DEEPSEEK_MODEL=...`
- Optional endpoint overrides:
  - `GROQ_BASE_URL=...`
  - `OPENROUTER_BASE_URL=...`
  - `OPENAI_BASE_URL=...`
  - `DEEPSEEK_BASE_URL=...`
- Optional split model overrides:
  - `ADMIN_CHAT_MODEL=...`
  - `USER_CHAT_MODEL=...`
- `CHAT_MODEL=...` (global fallback model if provider-specific model is not set)
- `CHAT_TEMPERATURE=0.1`

Model precedence in `/api/query` is:

1. Provider model (`GROQ_MODEL`, `OPENROUTER_MODEL`, `OPENAI_MODEL`, `DEEPSEEK_MODEL`)
2. Scoped override (`ADMIN_CHAT_MODEL` / `USER_CHAT_MODEL`)
3. Global fallback (`CHAT_MODEL`)

The router prompt is loaded from `system-prompt.md`.

## Internal Assistant (Admin)

The assistant route supports `groq`, `openrouter`, `openai`, and `deepseek`.

Set the primary provider with:

- `ASSISTANT_LLM_PROVIDER=groq|openrouter|openai|deepseek`

For Groq:

- `GROQ_API_KEY=...`
- Optional: `GROQ_MODEL=...`

For OpenRouter (Qwen, DeepSeek, etc.):

- `OPENROUTER_API_KEY=...`
- `OPENROUTER_MODEL=deepseek/deepseek-chat-v3-0324` (example)
- Optional: `ASSISTANT_LLM_PROVIDER=openrouter` (forces OpenRouter)
- Optional: `OPENROUTER_SITE_URL=http://localhost:3000`
- Optional: `OPENROUTER_APP_NAME=Lawyer-Agent`

For OpenAI:

- `OPENAI_API_KEY=...`
- Optional: `OPENAI_MODEL=...`
- Optional: `OPENAI_BASE_URL=...`

For DeepSeek:

- `DEEPSEEK_API_KEY=...`
- Optional: `DEEPSEEK_MODEL=...`
- Optional: `DEEPSEEK_BASE_URL=...`

Shared optional tuning:

- `ASSISTANT_MODEL=...` (generic override)
- `ASSISTANT_MODEL_NAME=...` (global assistant model name override)
- `ASSISTANT_OPENROUTER_MODEL=...`
- `ASSISTANT_GROQ_MODEL=...`
- `ASSISTANT_OPENAI_MODEL=...`
- `ASSISTANT_DEEPSEEK_MODEL=...`
- `ASSISTANT_FALLBACK_MODEL=...` (used when fallback provider is needed)
- `ASSISTANT_TEMPERATURE=0.2`

If `ASSISTANT_LLM_PROVIDER` is not set, the route auto-selects first available key in this order:

1. `OPENROUTER_API_KEY`
2. `GROQ_API_KEY`
3. `OPENAI_API_KEY`
4. `DEEPSEEK_API_KEY`

Assistant model precedence in `/api/assistant` is:

1. Provider-scoped assistant model (`ASSISTANT_OPENROUTER_MODEL`, `ASSISTANT_GROQ_MODEL`, `ASSISTANT_OPENAI_MODEL`, `ASSISTANT_DEEPSEEK_MODEL`)
2. Generic provider model (`OPENROUTER_MODEL`, `GROQ_MODEL`, `OPENAI_MODEL`, `DEEPSEEK_MODEL`)
3. Global assistant model (`ASSISTANT_MODEL_NAME` then `ASSISTANT_MODEL`)

The admin assistant uses Supabase context (users, conversations, messages, handoffs, case notes)
to provide operational analysis, risk signals, and recommended follow-up actions.

To enable per-user assistant logs and appointment reminders in Admin Users pages,
apply the latest `supabase-migration.sql` so these tables exist:

- `assistant_user_logs`
- `user_reminders`

## Deploy

```bash
npm run build
npm start
```

Or deploy to Vercel: `vercel --prod`
