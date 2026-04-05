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

Set `NEXT_PUBLIC_N8N_WEBHOOK_URL` in `.env.local` to your n8n webhook URL.
The chat will proxy all queries through `/api/query` to your n8n workflow.

## Internal Assistant (Admin)

The assistant route supports both Groq and OpenRouter.

For Groq:

- `GROQ_API_KEY=...`
- Optional: `GROQ_MODEL=...`

For OpenRouter (Qwen, DeepSeek, etc.):

- `OPENROUTER_API_KEY=...`
- `OPENROUTER_MODEL=deepseek/deepseek-chat-v3-0324` (example)
- Optional: `ASSISTANT_LLM_PROVIDER=openrouter` (forces OpenRouter)
- Optional: `OPENROUTER_SITE_URL=http://localhost:3000`
- Optional: `OPENROUTER_APP_NAME=Lawyer-Agent`

Shared optional tuning:

- `ASSISTANT_MODEL=...` (generic override)
- `ASSISTANT_TEMPERATURE=0.2`

If both providers are configured, the route auto-selects OpenRouter when `OPENROUTER_API_KEY` is present,
unless you force Groq with `ASSISTANT_LLM_PROVIDER=groq`.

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
