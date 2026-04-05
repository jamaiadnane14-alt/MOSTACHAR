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

Set `GROQ_API_KEY` in `.env.local` to enable `/api/assistant`.
The admin assistant uses Supabase context (users, conversations, messages, handoffs, case notes)
to provide operational analysis, risk signals, and recommended follow-up actions.

## Deploy

```bash
npm run build
npm start
```

Or deploy to Vercel: `vercel --prod`
