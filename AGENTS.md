# AGENTS

## Project snapshot
- Next.js App Router app with server routes in `app/api/*` and UI pages in `app/*`.
- Primary flows: web chat (`/chat`), admin ops (`/admin/*`), and WhatsApp webhook intake.

## Architecture and data flow (key paths)
- Chat UI -> API router: `hooks/useChat.ts` builds history and calls `sendLegalQuery` in `lib/api.ts`, which POSTs to `app/api/query/route.ts`.
- LLM router: `app/api/query/route.ts` loads `system-prompt.md`, decides chat vs. webhook, and calls n8n (`N8N_WEBHOOK_URL`) for legal lookups; it returns metadata + domain.
- Admin assistant: `app/api/assistant/route.ts` requires admin auth via Supabase SSR, loads context via `lib/supabase-server.ts`, and can persist logs/reminders into `assistant_user_logs` and `user_reminders` (see `supabase-migration.sql`).
- WhatsApp: `app/api/whatsapp/route.ts` stores `whatsapp_*` tables, calls `app/api/agent/route.ts`, which delegates to `lib/agent/agent-core.ts` -> intent handlers (keywords in `lib/agent/intent-detector.ts`).

## Supabase usage patterns
- Browser-side auth/data: `lib/supabase-browser.ts` + `lib/conversations.ts` (conversation CRUD + message persistence).
- Server-side admin/service data: `lib/supabase-server.ts` (service role) and `@supabase/ssr` for request-scoped auth in API routes.

## Conventions and patterns to follow
- API routes explicitly set `export const runtime = 'nodejs'` (see `app/api/query/route.ts`).
- `use client` is used for interactive components/hooks; keep client data access in hooks (`hooks/*`) and server access in API routes.
- Conversation IDs are reflected in the URL via `?conversation=...` in `hooks/useChat.ts`.
- WhatsApp responses are plain text and truncated/cleaned (see `formatWhatsAppResponse` in `app/api/whatsapp/route.ts`).

## Integrations and config hotspots
- LLM providers: Groq/OpenRouter/OpenAI/DeepSeek with environment-driven model selection; chat router uses `CHAT_*` and admin assistant uses `ASSISTANT_*` env vars (see `README.md`).
- n8n webhook: `N8N_WEBHOOK_URL` is used in `app/api/query/route.ts`.
- WhatsApp Graph API: `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_VERIFY_TOKEN` in `app/api/whatsapp/route.ts`.

## Developer workflows (known scripts)
- `npm run dev`, `npm run build`, `npm run start`, `npm run lint`.
- Agent smoke test: `npm run test:agent` (hits `/api/agent`; see `scripts/test-agent.mjs`).

