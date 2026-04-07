# LEXIA MAROC - Application Blueprint

AI-powered legal consulting platform for the Moroccan market.

Blueprint v2.1 - synced with current implementation (April 2026).

---

## 1) System Architecture

### Connected Systems

```text
Next.js 16 (App Router)         -> Admin + Client portals, API routes
Supabase (PostgreSQL)           -> Auth, profiles, conversations, case data, assistant logs
n8n Workflow Engine             -> Legal chat orchestration (/api/query)
LLM Providers (OpenRouter/Groq) -> Internal admin assistant (/api/assistant)
```

### Portals

```text
Admin surface
- /chat, /dashboard, /history, /laws
- /admin/users, /admin/users/[id], /admin/inbox, /admin/analytics, /admin/upload, /admin/assistant

Client surface
- /client/chat, /client/history, /client/inbox
- /client/login, /client/register
```

### Runtime Flows

#### A) Client legal chat flow

```text
Client question
  -> POST /api/query
  -> n8n webhook (NEXT_PUBLIC_N8N_WEBHOOK_URL)
  -> Legal reasoning / RAG in workflow
  -> Response to frontend
  -> Messages saved in conversation_messages
  -> Conversation counters updated by DB trigger
```

#### B) Internal assistant flow (admin only)

```text
Admin query (optional targetUserId)
  -> POST /api/assistant
  -> Route validates admin session + role
  -> Fetches context from Supabase
     (profiles, conversations, messages, handoffs, case notes)
  -> Calls selected provider (OpenRouter or Groq)
  -> Parses assistant JSON payload (answer + actions)
  -> Saves assistant_user_logs (optionally linked to user_id)
  -> Saves user_reminders for appointment actions
  -> Returns response + persistence metadata
```

---

## 2) Roles and Routing

### Role access

- Admin
  - Login URL: /login
  - Default post-login redirect: /admin/users
  - Access: admin routes and preview of /client/*
- Client
  - Login URL: /client/login
  - Default post-login redirect: /client/chat
  - Access: /client/chat, /client/history, /client/inbox

Route enforcement is implemented in proxy.ts.

Key behavior:

- Unauthenticated users are redirected to portal-specific login pages.
- Logged users are redirected away from auth/setup pages.
- Non-admin users are constrained to allowed client routes.
- Explicit guard exists for /admin/assistant.

Important:

- API routes are excluded from proxy checks.
- /api/assistant enforces admin authorization internally before executing logic.

First-run setup:

- /setup creates the first admin and then self-locks when an admin exists.

---

## 3) Environment Variables

Create .env.local at project root (never commit secrets).

### Core

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://<n8n-host>/webhook/legal-query
```

### Internal assistant provider configuration

```env
# Provider selection
ASSISTANT_LLM_PROVIDER=openrouter   # openrouter | groq
ASSISTANT_TEMPERATURE=0.2
ASSISTANT_MODEL=                    # optional generic override

# OpenRouter
OPENROUTER_API_KEY=<openrouter-key>
OPENROUTER_MODEL=qwen/qwen3.6-plus:free
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1/chat/completions
OPENROUTER_APP_NAME=Lawyer-Agent
OPENROUTER_SITE_URL=http://localhost:3000

# Groq fallback/alternative
GROQ_API_KEY=<groq-key>
GROQ_MODEL=mixtral-8x7b-32768
GROQ_BASE_URL=https://api.groq.com/openai/v1/chat/completions
```

Provider selection logic in app/api/assistant/route.ts:

- If ASSISTANT_LLM_PROVIDER=openrouter, OpenRouter is used.
- If provider not forced and OPENROUTER_API_KEY exists, OpenRouter is preferred.
- Otherwise Groq is used.

---

## 4) Database Schema (Supabase)

Run supabase-migration.sql in Supabase SQL Editor.

Migration is idempotent and safe to re-run.

### Core tables

#### profiles

- id (uuid, PK, references auth.users)
- email, full_name
- business_context, phone, city, id_number, profession
- preferred_language, primary_legal_need
- role (admin/client)
- plan (free/pro/enterprise)
- created_at, updated_at

#### conversations

- id (uuid, PK)
- user_id (uuid FK auth.users)
- title, language, message_count, last_message
- created_at, updated_at

#### conversation_messages

- id (uuid, PK)
- conversation_id (uuid FK)
- role (user/assistant)
- content, metadata (jsonb), cited_articles (jsonb), feedback
- created_at

### Case management tables

#### conversation_case_notes

- conversation_id (PK/FK)
- case_status (new/follow_up/in_review/waiting_client/resolved)
- private_note, updated_by, updated_at

#### conversation_handoffs

- id, conversation_id (unique FK), client_id
- reason, priority, status
- requested_at, updated_at

### Assistant persistence tables

#### assistant_user_logs

- id
- user_id (nullable FK) for scoped client logs
- admin_id (FK) for admin author
- query, response
- actions (jsonb)
- created_at

#### user_reminders

- id
- user_id (FK)
- source_log_id (FK -> assistant_user_logs)
- title, notes
- reminder_at
- status (pending/done/canceled)
- created_by
- created_at, updated_at

### Views

#### admin_user_stats

Aggregated client analytics used by admin users listing.

#### admin_handoff_inbox

Join view for admin handling of client handoff requests.

### Functions and triggers

- auth_is_admin() - security definer helper for RLS checks
- handle_new_user() - auto profile creation on auth.users insert
- update_conversation_on_message() - updates conversation stats
- set_row_updated_at() - generic updated_at trigger helper

### RLS summary

- profiles: own row access + admin read
- conversations/messages: own rows + admin select/update where configured
- conversation_case_notes and conversation_handoffs: admin-managed policies
- assistant_user_logs and user_reminders: admin select/insert/update policies

---

## 5) API Surface

### /api/query

- Used by client/admin chat routed through n8n.
- Returns n8n response payload.

### /api/assistant

- Admin-only internal assistant.

Request shape:

```json
{
  "query": "...",
  "targetUserId": "optional-uuid"
}
```

Behavior:

- Uses strict assistant output contract (answer + target_user_id + actions).
- Creates appointment reminders when action type is appointment_reminder.
- Returns response plus metadata (provider/model/log/reminder info).

### /api/upload

- PDF ingestion and chunk embedding pipeline for legal corpus.

### /api/embed

- Embedding endpoint support.

### /api/fetch-law

- Law retrieval endpoint.

### /api/storage/pdfs

- Lists stored PDFs from storage bucket.

---

## 6) Admin and Client Features

### Admin

- User management: /admin/users
- User deep view: /admin/users/[id]
  - profile summary
  - conversations and case notes
  - handoff statuses
  - per-user assistant journal
  - appointment reminder manager (mark done/canceled)
- Handoff inbox: /admin/inbox
- Analytics: /admin/analytics
- Law uploads: /admin/upload
- Internal assistant: /admin/assistant
  - free query mode
  - optional target user scope via user UUID
  - Unified operations cockpit: admins can query users, conversations, and case signals in natural language.
  - Each response can be linked to a specific client, persisted in the assistant journal, and tracked with metadata.
  - Appointment actions are converted into reminders that can be managed from the assistant workflow.

### Client
 
- Chat: /client/chat
- History: /client/history
- Inbox for handoff request statuses: /client/inbox
- Auth: /client/login, /client/register

---

## 7) Project File Map

```text
Lawyer-Agent/
├── .env.local
├── Blueprint.md
├── README.md
├── proxy.ts
├── supabase-migration.sql
├── updates.md
│
├── app/
│   ├── layout.tsx
│   ├── page.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── setup/page.tsx
│   ├── chat/page.tsx
│   ├── dashboard/page.tsx
│   ├── history/page.tsx
│   ├── laws/page.tsx
│   ├── admin/
│   │   ├── assistant/page.tsx
│   │   ├── inbox/page.tsx
│   │   ├── analytics/page.tsx
│   │   ├── upload/page.tsx
│   │   └── users/
│   │       ├── page.tsx
│   │       └── [id]/page.tsx
│   ├── client/
│   │   ├── layout.tsx
│   │   ├── login/page.tsx
│   │   ├── register/page.tsx
│   │   ├── chat/page.tsx
│   │   ├── history/page.tsx
│   │   └── inbox/page.tsx
│   └── api/
│       ├── assistant/route.ts
│       ├── query/route.ts
│       ├── upload/route.ts
│       ├── embed/route.ts
│       ├── fetch-law/route.ts
│       └── storage/pdfs/route.ts
│
├── components/
│   ├── chat/
│   ├── icons/
│   └── layout/
│
├── hooks/
│   ├── useAuth.ts
│   ├── useChat.ts
│   ├── useConversations.ts
│   ├── useDashboard.ts
│   ├── useHistory.ts
│   ├── useLaws.ts
│   └── useStoragePDFs.ts
│
├── lib/
│   ├── api.ts
│   ├── auth.ts
│   ├── case-management.ts
│   ├── conversations.ts
│   ├── supabase.ts
│   ├── supabase-browser.ts
│   ├── supabase-server.ts
│   └── types.ts
│
└── styles/
    └── globals.css
```

---

## 8) Key Implementation Decisions

- proxy.ts route guard keeps role-based page access centralized.
- /api/assistant self-protects because API routes bypass proxy.
- OpenRouter/Groq provider abstraction enables model switching via env vars.
- Structured assistant output makes user-linking and action extraction reliable.
- Server-side service-role writes logs/reminders regardless of client RLS constraints.
- auth_is_admin() security definer avoids RLS recursion issues.

---

## 9) Deployment Checklist (Vercel + Supabase)

1. Add required env vars in Vercel Project Settings.
2. Run supabase-migration.sql on the target Supabase environment.
3. Redeploy after env updates.
4. Validate assistant flow:
   - /admin/assistant general query
   - /admin/assistant query with target user ID
   - /admin/users/[id] shows journal + reminders

---

## 10) Pending / Next Steps

- [ ] Complete /search route or remove sidebar link if not used
- [ ] Implement favorites page (if still in scope)
- [ ] Expand feedback analytics from conversation_messages.feedback
- [ ] Add reminder delivery notifications (email/WhatsApp/SMS)
- [ ] Add broader audit/compliance event log beyond assistant logs
- [ ] Add plan-based quota enforcement and billing logic
- [ ] Harden production SMTP and communication flows
