# LEXIA MAROC — Application Blueprint
**AI-powered legal consulting platform for the Moroccan market**
*Blueprint v2.0 — updated after full implementation*

---

## 1. System Architecture

### Three Connected Systems

```
Next.js 14 (App Router)     →  Two portals: Admin + Client
Supabase (PostgreSQL)       →  Auth, profiles, conversations, messages
n8n Workflow Engine         →  AI reasoning pipeline (RAG + legal analysis)
```

### Two Portals, One Codebase

```
Admin Portal  (/*)               →  You (the lawyer/operator)
Client Portal (/client/*)        →  Your clients (self-registered users)
```

### Data Flow

```
Client types question
  → POST /api/query           (Next.js API route)
  → n8n Webhook               (legal-query endpoint)
  → RAG search                (Supabase legal_chunks via pgvector)
  → AI reasoning              (OpenRouter / Claude)
  → Response returned to UI
  → Message persisted         (conversation_messages table)
  → Conversation updated      (trigger updates message_count + last_message)
```

---

## 2. User Roles & Routing

| Role    | Login URL         | Landing page      | Access                        |
|---------|-------------------|-------------------|-------------------------------|
| `admin` | `/login`          | `/dashboard`      | All admin routes              |
| `client`| `/client/login`   | `/client/chat`    | `/client/*` only              |

**Middleware enforcement** (`middleware.ts`):
- Unauthenticated → redirected to appropriate login page
- Client trying to access `/dashboard` etc. → redirected to `/client/chat`
- Admin routes (`/admin/*`) → blocked for non-admins

**First-run setup**: `/setup` — creates the first admin account. Self-locks once one admin exists.

---

## 3. Environment Variables

Create `.env.local` in the project root. Never commit to git.

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://your-n8n.app.n8n.cloud/webhook/legal-query
```

Where to find these:
- **Supabase URL + Keys** → supabase.com → Your project → Settings → API
- **n8n Webhook URL** → Open workflow → Click Webhook node → Copy Production URL

---

## 4. Database Schema (Supabase PostgreSQL)

Run `supabase-migration.sql` in the Supabase SQL Editor on a fresh database.

### Tables

#### `profiles`
Extends `auth.users`. Auto-created by trigger on signup.

| Column      | Type    | Notes                              |
|-------------|---------|------------------------------------|
| id          | uuid PK | references auth.users(id)          |
| full_name   | text    |                                    |
| firm_name   | text    | nullable — phone for clients       |
| role        | text    | `'admin'` or `'client'`            |
| plan        | text    | `'free'`, `'pro'`, `'enterprise'`  |
| created_at  | timestamptz |                                |
| updated_at  | timestamptz |                                |

#### `conversations`
One row per chat session.

| Column        | Type    | Notes                            |
|---------------|---------|----------------------------------|
| id            | uuid PK |                                  |
| user_id       | uuid FK | references auth.users(id)        |
| title         | text    | set from first user message      |
| language      | text    | `'fr'` or `'ar'`                 |
| message_count | int     | auto-incremented by trigger      |
| last_message  | text    | preview of last user message     |
| created_at    | timestamptz |                              |
| updated_at    | timestamptz | updated by trigger           |

#### `conversation_messages`
One row per message.

| Column          | Type     | Notes                               |
|-----------------|----------|-------------------------------------|
| id              | uuid PK  |                                     |
| conversation_id | uuid FK  | references conversations(id)        |
| role            | text     | `'user'` or `'assistant'`           |
| content         | text     |                                     |
| metadata        | jsonb    | domain, confidence, escalation etc. |
| cited_articles  | jsonb    | array of cited law articles         |
| feedback        | smallint | `1` = thumbs up, `-1` = thumbs down |
| created_at      | timestamptz |                                  |

### Views

#### `admin_user_stats`
Aggregated per-client stats. Used by `/admin/users`.

```sql
SELECT id, full_name, firm_name, role, plan, created_at,
       conversation_count, total_messages, last_active
FROM profiles WHERE role = 'client'
LEFT JOIN conversations ...
```

### Functions & Triggers

| Name                          | Type     | Purpose                                      |
|-------------------------------|----------|----------------------------------------------|
| `auth_is_admin()`             | Function | Security definer — checks admin role without triggering RLS recursion |
| `handle_new_user()`           | Trigger  | Auto-creates profile row on auth.users insert |
| `update_conversation_on_message()` | Trigger | Updates message_count, last_message, updated_at |

### RLS Policies Summary

| Table                  | Policy            | Rule                                 |
|------------------------|-------------------|--------------------------------------|
| profiles               | insert            | always allowed (trigger-controlled)  |
| profiles               | select/update/delete | own row only                      |
| profiles               | admin read        | `auth_is_admin()`                    |
| conversations          | all               | own rows (`user_id = auth.uid()`)    |
| conversations          | admin select      | `auth_is_admin()`                    |
| conversation_messages  | all               | via parent conversation ownership    |
| conversation_messages  | admin select      | `auth_is_admin()`                    |

---

## 5. File Tree

```
Lawyer-Agent/
├── .env.local                          ← required, never commit
├── middleware.ts                        ← route protection + role-based redirect
├── supabase-migration.sql               ← run once on fresh DB
│
├── app/
│   ├── layout.tsx                       ← root layout
│   ├── page.tsx                         ← redirects to /chat
│   │
│   ├── setup/page.tsx                   ← first-run admin account creation
│   ├── login/page.tsx                   ← admin login
│   │
│   ├── chat/page.tsx                    ← admin internal chat
│   ├── dashboard/page.tsx               ← admin stats dashboard
│   ├── history/page.tsx                 ← admin conversation history
│   ├── laws/page.tsx                    ← legal library browser
│   ├── favorites/page.tsx               ← (pending)
│   │
│   ├── admin/
│   │   ├── upload/page.tsx              ← law PDF upload
│   │   ├── users/page.tsx               ← client list with stats
│   │   └── users/[id]/page.tsx          ← client detail + conversation viewer
│   │   └── analytics/page.tsx           ← platform analytics
│   │
│   └── client/                          ← client portal (light theme, no sidebar)
│       ├── layout.tsx
│       ├── login/page.tsx
│       ├── register/page.tsx
│       ├── chat/page.tsx
│       └── history/page.tsx
│
├── components/
│   └── layout/
│       ├── AppShell.tsx                 ← admin layout wrapper (sidebar + burger)
│       └── Sidebar.tsx                  ← collapsible sidebar with real user info
│
├── hooks/
│   ├── useAuth.ts                       ← auth state + profile, subscribes to changes
│   ├── useChat.ts                       ← chat logic + Supabase persistence
│   ├── useConversations.ts              ← conversation list for history pages
│   ├── useDashboard.ts                  ← dashboard stats
│   ├── useHistory.ts                    ← paginated case history
│   └── useLaws.ts                       ← legal library data
│
├── lib/
│   ├── auth.ts                          ← signIn, signUp, signOut, getProfile
│   ├── conversations.ts                 ← CRUD: create, persist, load, list, delete
│   ├── api.ts                           ← n8n query, domain/confidence config, mock data
│   ├── types.ts                         ← TypeScript interfaces
│   ├── supabase.ts                      ← legacy anon client singleton
│   ├── supabase-browser.ts              ← cookie-based SSR-safe client (@supabase/ssr)
│   └── supabase-server.ts               ← server-side service role client
│
└── styles/
    └── globals.css                      ← design system, patterns, animations
```

---

## 6. Design System

**Theme**: Dark navy (`#03071A`) with Moroccan gold (`#C9A84C`) accents.

**Admin portal** — dark, futuristic:
- Background layers: Moroccan zellij pattern + orthogonal grid + aurora glows
- Sidebar: collapsible (240px expanded / 64px icon-only), gold borders
- Responsive: desktop sidebar, tablet/mobile burger menu with slide-in drawer

**Client portal** — clean, light:
- Background: `#F9F7F2` (warm white)
- Cards: white with subtle shadow
- Accent: gold `#C9A84C` for CTAs and highlights
- No sidebar — simple top header

**Key CSS classes**: `.pattern-bg`, `.futuristic-grid`, `.aurora-glow`, `.burger-btn`, `.page-shell`, `.markdown-ai`, `.dash-kpi-grid`

---

## 7. n8n Integration

| Parameter     | Value                                             |
|---------------|---------------------------------------------------|
| Webhook file  | `07_n8n_workflow_v3_http_only.json`               |
| HTTP Method   | POST                                              |
| Endpoint      | `/api/query` → proxied to `NEXT_PUBLIC_N8N_WEBHOOK_URL` |
| Request body  | `{ question, session_id, language, channel }`     |

**Response shape:**
```json
{
  "success": true,
  "session_id": "uuid",
  "response": "Formatted legal response text...",
  "metadata": {
    "domain":     "labor | family | criminal | commercial | real_estate | administrative | other",
    "confidence": "high | medium | low | uncertain",
    "escalation": false,
    "rag_used":   true,
    "language":   "fr | ar | mixed"
  },
  "cited_articles": ["Article 37", "Article 52"]
}
```

**CORS fix** (if n8n rejects requests):
In the n8n Webhook node → Settings → Response Headers:
```
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: Content-Type
```

---

## 8. Key Implementation Decisions

| Decision | Rationale |
|----------|-----------|
| `@supabase/ssr` for auth | Cookie-based sessions work correctly with Next.js App Router SSR |
| `auth_is_admin()` security definer function | Prevents infinite RLS recursion when admin policies query the profiles table |
| URL-based conversation loading (`?conversation=id`) | Avoids Next.js Suspense boundary requirement for `useSearchParams()` |
| `mounted` state pattern in AppShell | Prevents React hydration mismatch between SSR (no window) and client |
| CSS custom property `--sw` for burger position | Inline styles can't be overridden by media queries — the CSS var lets the burger track sidebar width via `calc()` |
| Client portal at `/client/*` separate subtree | Clear separation of concerns, independent layout, middleware can route by path prefix |

---

## 9. Pending / Next Steps

- [ ] `app/favorites/page.tsx` — save and manage favorite AI responses
- [ ] Feedback persistence — store 👍/👎 ratings in `conversation_messages.feedback`
- [ ] PDF export — download a conversation as a formatted PDF
- [ ] Audit log — track logins, queries, deletes for compliance
- [ ] Admin notes — private notes on client profiles
- [ ] Real data in dashboard — connect `useDashboard` hook to live Supabase queries
- [ ] Laws page real data — connect `useLaws` hook to `legal_chunks` table
- [ ] Query limits — enforce monthly quota per plan (free/pro/enterprise)
- [ ] Custom SMTP — set up Resend/SendGrid for production email confirmation

---

*LEXIA MAROC · Blueprint v2.0*
  