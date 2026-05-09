# LEXIA MAROC - Application Blueprint

**AI-powered legal consulting platform for the Moroccan market**

**Blueprint v3.3** - Comprehensive documentation with isolated WhatsApp architecture, n8n workflow, and Agent system (May 2026)

---

## 1) System Architecture Overview

### Connected Systems & Technology Stack

```text
Frontend Layer
├── Next.js 16 (App Router) with React 18.3.0
├── TypeScript for type safety
├── TailwindCSS 3.4.0 for styling
├── Framer Motion 11.2.0 for animations
└── i18next 26.0.4 for internationalization (FR, AR)

Backend / API Layer
├── Next.js API Routes (/app/api/*)
├── Supabase PostgreSQL ORM (@supabase/supabase-js 2.43.0)
├── Server-side session management (@supabase/ssr 0.10.0)
└── Node.js runtime on Vercel

Orchestration & AI
├── n8n Workflow Engine (external webhook)
├── LLM Providers:
│   ├── OpenRouter (Qwen 3.6+ / multiple models)
│   ├── Groq (Mixtral-8x7b fallback)
│   └── Internal assistant (OpenRouter/Groq selection)
├── Transformers.js 2.17.2 (client-side embeddings)
└── PDF.js 5.5.207 (PDF processing)

Data Layer & Utilities
├── Supabase PostgreSQL database
├── Supabase S3 storage (PDFs)
├── Rechart 2.12.0 (data visualization)
├── ESLint 9 (code quality)
└── React-markdown 10.1.0 (content rendering)
```

### Portals & Access

```text
Admin Portal
├── /admin/users                    – User management & analytics
├── /admin/users/[id]               – Per-user deep view (conversations, case notes, reminders)
├── /admin/inbox                    – Handoff request management
├── /admin/assistant                – Internal AI assistant cockpit
├── /admin/upload                   – Law corpus ingestion & management
├── /admin/availability             – Admin availability scheduling
├── /admin/reminders                – Reminder management
├── /dashboard                      – Analytics dashboards
├── /dashboard/messages             – WhatsApp-style client messaging (admin chat)
├── /history                        – Query history & audit logs
├── /laws                           – Law reference library

Client Portal
├── /client/chat                    – Primary legal query interface
├── /client/history                 – Conversation history
├── /client/inbox                   – Handoff request status tracking
├── /client/login & /client/register – Authentication
```

#### Flow D: WhatsApp Integration (External Messaging)

```text
1. User sends WhatsApp message to business number
   └─ Meta forwards to POST /api/whatsapp

2. /api/whatsapp route:
   ├─ GET: Webhook verification (hub.mode, hub.verify_token, hub.challenge)
   ├─ POST: Receive incoming messages
   │  ├─ Validate body.object === 'whatsapp_business_account'
   │  ├─ Extract message, phone, type (text/image/document)
   │  ├─ Normalize phone (strip non-digits)
   │  ├─ findOrCreateUserByPhone(phone):
   │  │  └─ Upsert into whatsapp_users (phone-only, no auth.users dependency)
   │  ├─ findOrCreateConversation(waUserId):
   │  │  ├─ Find existing whatsapp_conversation by wa_user_id
   │  │  └─ Create new with title='WhatsApp' if none exists
   │  ├─ persistMessage(conversationId, role='user', content)
   │  ├─ POST /api/agent (runs intent detection + routing)
   │  ├─ persistMessage(conversationId, role='assistant', reply)
   │  ├─ updateConversationMeta(last_message, updated_at)
   │  └─ sendWhatsAppMessage(phone, reply) via Meta Graph API

3. Non-text messages (image/document):
   └─ Reply: "Nous ne pouvons traiter que les messages texte..."

4. Error handling:
   ├─ Logged via console.error
   └─ Returns 500 with error message
```

#### Flow E: Agent System (Intent Detection & Routing)

```text
1. POST /api/agent receives:
   ├─ message: string
   ├─ user_id: uuid
   ├─ channel: 'whatsapp' | 'web' (required, defaults to 'whatsapp')
   └─ baseUrl: string (for internal API calls)

2. runAgent(input) → detectIntent(message):
   ├─ Keyword matching for:
   │  ├─ "rdv", "rendez-vous", "appointment"          → appointment
   │  ├─ "avocat", "lawyer", "urgent", "help"         → handoff
   │  ├─ "plainte", "document", "lettre", "demande"   → document_request
   │  └─ default                                       → legal_question
   └─ Routes to corresponding handler

3. Handlers:
   ├─ handleLegal → POST /api/query → n8n RAG pipeline
   │  ├─ 25s timeout, abort on timeout
   │  └─ Fallback error message if unavailable
   │
   ├─ handleAppointment → Insert into user_reminders
   │  ├─ WhatsApp users: intercepted with message "Please create a web account"
   │  ├─ Parse date: "demain", ISO dates, FR format (DD/MM/YYYY)
   │  ├─ Default: 2 days from now at 10:00
   │  └─ Status: pending
   │
   ├─ handleHandoff → Create conversation + conversation_handoff
   │  ├─ WhatsApp users: intercepted with message "Please create a web account"
   │  ├─ Title: dynamic per channel ('Demande avocat WhatsApp' or 'Demande avocat Web')
   │  ├─ Priority: urgent
   │  ├─ Status: requested
   │  └─ Links to new conversation
   │
   ├─ handleDocument → Reuse handleLegal, prefix with "Voici un brouillon :"
   │
   └─ unknown → "Pouvez-vous preciser votre demande ?"
```

#### Flow A: Client Legal Chat (Primary Use Case)

```text
1. Client submits legal question via /client/chat
   ├─ Question enters React state (ChatContainer.tsx)
   └─ ChatMessage component tracks conversation

2. Frontend dispatches POST /api/query with:
   ├─ question: string
   ├─ user_id: uuid
   ├─ session_id: optional
   ├─ channel: 'web' (could be telegram/whatsapp)
   └─ language: 'fr' | 'ar' | 'mixed'

3. Next.js /api/query route receives request:
   ├─ Validates user session via Supabase auth
   ├─ Forwards to n8n webhook (NEXT_PUBLIC_N8N_WEBHOOK_URL)
   └─ Returns n8n response payload

4. n8n Workflow Processes Query (details in Section 3):
   ├─ Step 1: Language Detection & Content Classification
   │  ├─ Detect language (FR/AR/mixed)
   │  ├─ Extract intent & domain (labor/family/criminal/commercial/real_estate/administrative/other)
   │  └─ Assess urgency (low/medium/high)
   │
   ├─ Step 2: RAG (Retrieval-Augmented Generation)
   │  ├─ Query legal corpus embeddings
   │  ├─ Retrieve top-K relevant articles (law_name, article_number, domain)
   │  └─ Build context window with cited_articles
   │
   ├─ Step 3: LLM Processing
   │  ├─ System prompt: "You are a Moroccan legal expert..."
   │  ├─ User query + retrieved context → LLM
   │  ├─ Confidence scoring (high/medium/low/uncertain)
   │  └─ Generate legal answer with cited_articles in response
   │
   └─ Step 4: Escalation Detection & Response
      ├─ Flag for escalation if: criminal charges, family violence, urgent timelines
      ├─ Prepare response metadata (domain, confidence, rag_used, escalation)
      └─ Return QueryResponse with answer + metadata

5. Response Returned to Frontend:
   └─ {
        success: boolean,
        session_id: string,
        response: string,        // Legal answer (FR or AR)
        metadata?: {
          domain: LegalDomain,
          confidence: Confidence,
          rag_used: boolean,
          escalation: boolean,
          language: Language
        },
        error?: string
      }

6. Frontend Displays Answer:
   ├─ ChatMessage renders response
   ├─ LegalRefTags show cited articles & domain
   ├─ Confidence badge displays ("Élevée", "Moyenne", "Faible", "Incertaine")
   └─ User can provide feedback (thumbs up/down)

7. Message Persistence:
   ├─ Frontend calls persistMessage(conversationId, msg)
   ├─ Supabase inserts into conversation_messages:
   │  ├─ role: 'user' | 'assistant'
   │  ├─ content: string
   │  ├─ metadata: { domain, confidence, rag_used, escalation, language }
   │  ├─ cited_articles: [ { law, article, relevance } ]
   │  └─ feedback: null (user can update later)
   │
   └─ DB Trigger (update_conversation_on_message) updates:
      ├─ conversations.message_count +1
      ├─ conversations.last_message = new message summary
      └─ conversations.updated_at = now()
```

#### Flow B: Internal Admin Assistant (Admin Operations Cockpit)

```text
1. Admin accesses /admin/assistant:
   ├─ Input query field + optional user UUID selector
   ├─ Targets either:
   │  ├─ "Free query" (no specific user context)
   │  └─ "User-scoped query" (retrieve user data and convo history)
   └─ Submit button triggers fetch

2. Frontend POST /api/assistant with:
   ├─ query: string (admin question)
   └─ targetUserId?: uuid (optional)

3. Next.js /api/assistant Route:
   ├─ Validates request is from admin (checks auth user.role === 'admin')
   ├─ If targetUserId provided:
   │  ├─ Fetch user profile from profiles table
   │  ├─ Fetch user conversations from conversations table
   │  ├─ Fetch recent messages from conversation_messages
   │  ├─ Fetch case notes from conversation_case_notes
   │  ├─ Fetch handoff status from conversation_handoffs
   │  └─ Compile JSON context blob
   │
   ├─ Build JSON context payload with:
   │  ├─ admin_query: string
   │  ├─ user_context?: { profile, conversations, messages, case_notes, handoffs }
   │  ├─ system_instructions: (detailed assistant prompt)
   │  └─ timestamp: ISO string
   │
   ├─ Attempt LLM call (with retry fallback):
   │  ├─ Try OpenRouter (if OPENROUTER_API_KEY set)
   │  ├─ Fallback to Groq (if GROQ_API_KEY set)
   │  ├─ Return error if no provider available
   │  │
   │  └─ LLM settings:
   │     ├─ temperature: (from ASSISTANT_TEMPERATURE env, default 0.2)
   │     ├─ max_tokens: 2048
   │     └─ response_format: "STRICT JSON only"
   │
   ├─ Parse LLM Response (expects strict JSON):
   │  ├─ answer: string (human-readable French response)
   │  ├─ target_user_id: uuid | null
   │  └─ actions: [ { type, ... } ]   // See action types below
   │
   ├─ Process Actions:
   │  └─ For each action in response:
   │     ├─ If type === "appointment_reminder":
   │     │  ├─ Create user_reminders record:
   │     │  │  ├─ user_id: string
   │     │  │  ├─ source_log_id: (from assistant_user_logs)
   │     │  │  ├─ title: string
   │     │  │  ├─ notes: string | null
   │     │  │  ├─ reminder_at: ISO-8601 datetime
   │     │  │  ├─ status: 'pending'
   │     │  │  ├─ created_by: admin_id
   │     │  │  └─ created_at: now()
   │     │  │
   │     │  └─ Insert to DB (server-side service role bypasses RLS)
   │     │
   │     └─ Other action types: stored in assistant_user_logs.actions (jsonb)
   │
   ├─ Persist to assistant_user_logs:
   │  ├─ user_id: (targetUserId if provided, else null)
   │  ├─ admin_id: (authenticated admin id)
   │  ├─ query: string
   │  ├─ response: string
   │  ├─ actions: jsonb (full actions array)
   │  ├─ model_used: string (e.g., "qwen/qwen3.6-plus:free")
   │  ├─ provider_used: "openrouter" | "groq"
   │  └─ created_at: now()
   │
   └─ Return response to frontend:
      ├─ answer: string
      ├─ log_id: uuid
      ├─ provider: "openrouter" | "groq"
      ├─ model: string
      ├─ actions: array
      ├─ reminders_created: number
      └─ metadata: { timestamp, duration_ms }

4. Frontend Displays Results:
   ├─ Answer rendered in markdown/prose
   ├─ Actions listed (appointments shown with date/time)
   └─ Journal entry auto-saved to admin view for user profile
```

#### Flow C: Case Management & Handoff

```text
1. Admin or Client initiates handoff via /admin/inbox or /client/inbox

2. Create Handoff:
   POST /api/case-management (or client action)
   ├─ conversation_id: uuid
   ├─ reason: string ("urgent legal intervention", "court representation", etc.)
   ├─ priority: 'normal' | 'high' | 'critical'
   └─ status: 'pending' (initial)

3. Supabase inserts into conversation_handoffs:
   ├─ id: uuid (PK)
   ├─ conversation_id: uuid (unique, only one active handoff per conversation)
   ├─ client_id: uuid (from auth)
   ├─ reason: string
   ├─ priority: string
   ├─ status: 'pending' | 'in_review' | 'assigned' | 'completed' | 'rejected'
   ├─ requested_at: now()
   ├─ updated_at: now()
   └─ [optional: assigned_lawyer_id, response_time]

4. Admin Reviews in /admin/inbox:
   ├─ Lists all active handoffs with user details
   ├─ Can update status & add notes
   └─ Can create appointment reminder directly

5. Client Monitors in /client/inbox:
   ├─ Sees handoff status ("pending", "in_review", "assigned", etc.)
   └─ Receives status update notifications (future feature)
```

---

## 2) n8n Workflow Architecture (Legal Query Processing)

The n8n workflow is the heart of the legal query processing system. It handles language detection, domain classification, RAG retrieval, LLM processing, and confidence scoring.

### Workflow Overview

**Trigger:** HTTP webhook POST from `/api/query` endpoint

**Input Schema:**
```json
{
  "question": "string",
  "user_id": "uuid",
  "session_id": "optional uuid",
  "channel": "web | telegram | whatsapp",
  "language": "fr | ar | mixed"
}
```

### Workflow Steps (Detailed Processing Pipeline)

#### Step 1: Input Validation & Preparation

- Extract question text from request body
- Validate length constraints (max 1200 chars)
- Sanitize input for XSS prevention
- Create session_id if not provided
- Initialize workflow variables (confidence, escalation_flags, etc.)

#### Step 2: Language Detection & Classification

```text
Node Type: Function / Conditional Logic

Input: question string
Process:
├─ Detect language (French / Arabic / Mixed)
├─ Extract primary domain:
│  ├─ labor (Droit du Travail)
│  ├─ family (Droit de la Famille)
│  ├─ criminal (Droit Pénal)
│  ├─ commercial (Droit Commercial)
│  ├─ real_estate (Droit Immobilier)
│  ├─ administrative (Droit Administratif)
│  └─ other
│
├─ Extract intent:
│  ├─ question / consultation
│  ├─ complaint / grievance
│  ├─ document_request
│  ├─ procedure_guidance
│  └─ emergency
│
└─ Assess urgency (fast heuristic):
   ├─ Keywords: "urgent", "emergency", "immédiat" → high
   ├─ Keyword: "today", "now", "aujourd'hui" → medium
   └─ Default → low

Output Variables:
├─ detected_language: 'fr' | 'ar' | 'mixed'
├─ domain: LegalDomain
├─ intent: string
├─ urgency: 'low' | 'medium' | 'high'
└─ requires_escalation: boolean (set if criminal/urgent)
```

#### Step 3: RAG - Retrieval-Augmented Generation

```text
Node Type: Supabase Query / Vector Search

Process:
├─ Tokenize question into embeddings
│  └─ Use Supabase pgvector or external embedding API
│
├─ Query legal_chunks table for top-K relevant articles:
│  ├─ Filter by domain (if detected)
│  ├─ Filter by language (FR/AR)
│  ├─ Retrieve top 5-10 most similar articles
│  └─ Include: law_name, article_number, content, relevance_score
│
├─ Build context window:
│  ├─ Limit total context to MAX_CONTEXT_CHARS (12000)
│  ├─ Order by relevance score (highest first)
│  ├─ Prepare cited_articles for response
│  └─ Create RAG_CONTEXT block for LLM
│
└─ Fallback if no results:
   ├─ Set rag_used = false
   └─ Use general legal knowledge in system prompt

Output Variables:
├─ rag_used: boolean
├─ cited_articles: [ { law, article, relevance_score, content } ]
├─ rag_context: string (formatted for LLM)
└─ retrieval_score: float (avg relevance)
```

#### Step 4: LLM Processing & Answer Generation

```text
Node Type: HTTP Call to LLM Provider (OpenRouter or Groq)

System Prompt (Template):
"""
Tu es un expert juridique marocain avec 15+ ans d'expérience.
Tu fournis des conseils juridiques basés sur le droit marocain.

Directives:
1. Répondez dans la langue de la question (FR ou AR)
2. Citez les articles de loi pertinents
3. Structurez la réponse: Analyse → Recommandations → Prochaines étapes
4. Soyez concis mais complet
5. Si vous n'êtes pas sûr, dites "Je recommande une consultation avec un avocat."
6. Identifiez les cas urgents qui nécessitent une escalade immédiate

Contexte légal fourni:
[RAG_CONTEXT inserted here]

Domaine détecté: [DOMAIN]
Urgence estimée: [URGENCY]
Confiance initiale: [CONFIDENCE_ESTIMATE]
"""

Request Payload sent to LLM:
{
  "model": "qwen/qwen3.6-plus:free" (or configured model),
  "messages": [
    { "role": "system", "content": SYSTEM_PROMPT },
    { "role": "user", "content": question }
  ],
  "temperature": 0.3  (low to prioritize accuracy),
  "max_tokens": 1024,
  "top_p": 0.95
}

Processing:
├─ Send to primary provider (OpenRouter)
├─ On error: retry with Groq
├─ Parse response text
├─ Extract answer content
└─ Calculate confidence based on:
   ├─ RAG coverage (if rag_used)
   ├─ Domain clarity
   ├─ LLM confidence tokens (if available)
   └─ Keyword presence in question

Output Variables:
├─ answer: string (LLM response)
├─ model_used: string
├─ provider: 'openrouter' | 'groq'
├─ raw_confidence: float (0.0-1.0)
└─ confidence: 'high' | 'medium' | 'low' | 'uncertain'
```

#### Step 5: Escalation Detection & Risk Assessment

```text
Node Type: Conditional Logic / Pattern Matching

Escalation Triggers:
├─ Criminal charges / legal prosecution mentioned
├─ Violence, threats, or immediate danger mentioned
├─ Keywords: "meurtre", "vol", "agression", "urgence", "danger"
├─ Urgency level = 'high'
├─ Confidence < 0.4 (uncertain advice)
└─ Case involves minors in family law context

Escalation Flags:
├─ escalation: true (if any trigger met)
├─ escalation_reason: string
└─ recommended_action: "contact_lawyer" | "contact_police" | "use_handoff"

Output Variables:
├─ requires_escalation: boolean
├─ escalation_reason: string | null
└─ recommended_next_step: string
```

#### Step 6: Response Assembly & Formatting

```text
Node Type: Data Transform

Build Final Response Object:
{
  "success": true,
  "session_id": "uuid",
  "response": "Full legal answer in FR or AR",
  "metadata": {
    "domain": "labor" | "family" | etc.,
    "confidence": "high" | "medium" | "low" | "uncertain",
    "rag_used": boolean,
    "escalation": boolean,
    "language": "fr" | "ar" | "mixed"
  },
  "cited_articles": [
    {
      "law": "Code du Travail Marocain",
      "article": "65",
      "relevance": "Article pertinent au licenciement"
    }
  ]
}

Formatting rules:
├─ Markdown formatting for readability
├─ Bold headings for sections
├─ Bullet points for lists
└─ Legal citations formatted as [Law Name - Article X]
```

#### Step 7: Logging & Analytics

```text
Node Type: Supabase Insert (async)

Log to case_logs table:
├─ session_id
├─ user_id
├─ question (full text)
├─ detected_domain
├─ detected_language
├─ urgency_level
├─ confidence_score
├─ escalation_flag
├─ rag_used
├─ provider / model info
├─ response_time_ms
└─ timestamp

Also log to analytics bucket (future):
├─ Aggregate query patterns
├─ Domain trends
├─ Success rates by domain
└─ Language preferences
```

### Workflow Performance Tuning

- **Timeout:** 30 seconds (suitable for RAG + LLM)
- **Retry Logic:** On LLM failure, fallback provider attempts
- **Concurrency:** Single workflow per query (sequential)
- **Caching:** Store embeddings for repeated questions (optional optimization)

### Workflow Configuration (Environment)

In `.env.local` or Vercel settings:

```env
# n8n
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://n8n.your-domain.com/webhook/legal-query

# OpenRouter (primary LLM)
OPENROUTER_API_KEY=sk-...
OPENROUTER_MODEL=qwen/qwen3.6-plus:free
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1/chat/completions
OPENROUTER_APP_NAME=Lawyer-Agent
OPENROUTER_SITE_URL=https://lexia-maroc.vercel.app

# Groq (fallback LLM)
GROQ_API_KEY=gsk_...
GROQ_MODEL=mixtral-8x7b-32768
GROQ_BASE_URL=https://api.groq.com/openai/v1/chat/completions

# LLM Settings
ASSISTANT_LLM_PROVIDER=openrouter
ASSISTANT_TEMPERATURE=0.3
```

### Error Handling in Workflow

```text
Failure Scenarios:
├─ N8N webhook timeout (>30s)
│  └─ Return: {"success": false, "response": "Le service est temporairement indisponible"}
│
├─ LLM provider error (OpenRouter down)
│  └─ Retry: Use Groq backup
│  └─ If both fail: Return: {"success": false, "response": "Service non disponible"}
│
├─ RAG retrieval empty
│  └─ Continue with general knowledge (flag rag_used = false)
│  └─ Confidence degrades
│
└─ Input validation failure
   └─ Return: {"success": false, "response": "Requête invalide"}
```

---

## 3) Roles and Routing

### Role access

- Admin
  - Login URL: /login
  - Default post-login redirect: /admin/users
  - Access: admin routes, /dashboard/messages, and preview of /client/*
- Client
  - Login URL: /client/login
  - Default post-login redirect: /client/chat
  - Access: /client/chat, /client/history, /client/inbox
- Client (WhatsApp)
  - No login (created automatically via phone/email)
  - Access: via WhatsApp only (no web portal)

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

### Role-Based Access Control (RBAC)

**Roles defined in `profiles.role`:**

```text
┌─────────┬──────────────────────────────────────────────────────────┐
│ ADMIN   │ Internal team members, lawyers, support staff           │
│         │ - Can view all users' data                              │
│         │ - Can create/update case notes and reminders            │
│         │ - Can use internal assistant to analyze cases           │
│         │ - Can manage handoff requests                           │
│         │ - Can upload law documents & manage corpus              │
│         │ - Can view & reply to WhatsApp messages in dashboard   │
├─────────┼──────────────────────────────────────────────────────────┤
│ CLIENT  │ End users seeking legal advice                          │
│         │ - Can only access own conversation history             │
│         │ - Can request handoff to lawyer (escalation)           │
│         │ - Cannot see other users' data                         │
│         │ - Cannot access admin tools                            │
│         │ - Created automatically via WhatsApp or /client/register│
└─────────┴──────────────────────────────────────────────────────────┘

NOTE: DB constraint is CHECK (role IN ('admin','client')). There is no
'user' or 'lawyer' role — all non-admin users are 'client'.
```

### Route Access Matrix

```text
Route                      │ Admin │ Client │ Unauthenticated
───────────────────────────┼───────┼────────┼─────────────────
/login                     │ ✗     │ ✗      │ ✓
/register                  │ ✗     │ ✗      │ ✓
/setup                     │ ✓ (1x)│ ✗      │ ✓ (if no admin)
/admin/*                   │ ✓     │ ✗      │ ✗ (→ /login)
/admin/users               │ ✓     │ ✗      │ ✗
/admin/users/[id]          │ ✓     │ ✗      │ ✗
/admin/inbox               │ ✓     │ ✗      │ ✗
/admin/assistant           │ ✓     │ ✗      │ ✗ (guard in API)
/admin/upload              │ ✓     │ ✗      │ ✗
/admin/analytics           │ ✓     │ ✗      │ ✗
/admin/availability        │ ✓     │ ✗      │ ✗
/admin/reminders           │ ✓     │ ✗      │ ✗
/dashboard                 │ ✓     │ ✗      │ ✗
/dashboard/messages        │ ✓     │ ✗      │ ✗ (→ /login)
/history                   │ ✓     │ ✗      │ ✗
/laws                      │ ✓     │ ✗      │ ✗
/client/*                  │ ✗     │ ✓      │ ✗ (→ /client/login)
/client/chat               │ ✗     │ ✓      │ ✗
/client/history            │ ✗     │ ✓      │ ✗
/client/inbox              │ ✗     │ ✓      │ ✗
/client/login              │ ✗     │ ✗      │ ✓
/client/register           │ ✗     │ ✗      │ ✓
```

### Route Guard Implementation

**File:** `proxy.ts`

The proxy middleware enforces role-based access at the edge:

```typescript
// Simplified logic
if (isPublicRoute(pathname)) return NextResponse.next();

if (!isAuthenticated) {
  if (pathname.startsWith('/admin')) return redirect('/login');
  if (pathname.startsWith('/client')) return redirect('/client/login');
  if (pathname === '/') return redirect('/login');
}

if (isAdmin) {
  if (pathname.startsWith('/client')) return redirect('/admin/users');
}

if (isClient) {
  if (pathname.startsWith('/admin')) return redirect('/client/chat');
}
```

**Special case: `/setup`**

- Only accessible before first admin creation
- Self-locks after first admin is created
- Redirects existing users to appropriate portal

**Special case: `/api/assistant`**

- API routes bypass proxy.ts
- Route validates admin status internally
- Returns 401 if non-admin attempts access

---

## 4) Environment Variables & Configuration



Create `.env.local` at project root (never commit secrets).

### Supabase & Authentication

```env
# Supabase Project URL and Keys
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key-for-browser>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key-for-server>

# Optional: Supabase Custom Domain (for advanced setups)
# SUPABASE_CUSTOM_DOMAIN=https://auth.yourdomain.com
```

### n8n Workflow Integration

```env
# n8n Webhook URL (orchestrates legal query processing)
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://<n8n-host>/webhook/legal-query
```

### WhatsApp Cloud API

```env
# Meta WhatsApp Business API
WHATSAPP_TOKEN=<permanent-access-token>
WHATSAPP_PHONE_NUMBER_ID=<phone-number-id>
WHATSAPP_VERIFY_TOKEN=<your-chosen-verify-token>

# WhatsApp-to-User mapping uses generated emails:
# wa-{phone}@temp.lexia (no email auth needed, admin-only creation)
```

### LLM Providers & Models (Assistant + Chat)

```env
# Provider Selection (assistant only)
ASSISTANT_LLM_PROVIDER=groq   # Options: openrouter | groq | openai | deepseek

# Global Assistant Model Override (locks the model for /api/assistant)
ASSISTANT_MODEL_NAME=

# Provider-scoped Assistant Models (only used if ASSISTANT_MODEL_NAME is empty)
ASSISTANT_OPENROUTER_MODEL=qwen/qwen3.6-plus:free
ASSISTANT_GROQ_MODEL=llama-3.3-70b-versatile
ASSISTANT_OPENAI_MODEL=gpt-4o-mini
ASSISTANT_DEEPSEEK_MODEL=deepseek-chat

# Chat Provider Selection (client/admin chat via /api/query)
CHAT_LLM_PROVIDER=groq
ADMIN_CHAT_LLM_PROVIDER=groq
USER_CHAT_LLM_PROVIDER=groq

# Provider Defaults (used when provider-scoped assistant model is not set)
OPENROUTER_MODEL=qwen/qwen3.6-plus:free
GROQ_MODEL=llama-3.3-70b-versatile
OPENAI_MODEL=gpt-4o-mini
DEEPSEEK_MODEL=deepseek-chat

# Provider Keys & Endpoints
OPENROUTER_API_KEY=sk-or-...
OPENROUTER_BASE_URL=https://openrouter.ai/api/v1/chat/completions
OPENROUTER_APP_NAME=Lawyer-Agent
OPENROUTER_SITE_URL=https://lexia-maroc.vercel.app

GROQ_API_KEY=gsk-...
GROQ_BASE_URL=https://api.groq.com/openai/v1/chat/completions

OPENAI_API_KEY=sk-...
OPENAI_BASE_URL=https://api.openai.com/v1/chat/completions

DEEPSEEK_API_KEY=sk-...
DEEPSEEK_BASE_URL=https://api.deepseek.com/chat/completions

# LLM Behavior Tuning
ASSISTANT_TEMPERATURE=0.3       # Lower = more deterministic, higher = more creative
CHAT_TEMPERATURE=0.1
```

#### Model Registry (Where Each Model Is Used)

- **/api/assistant (Admin Assistant)**
  - Uses `ASSISTANT_MODEL_NAME` if set (single-model lock).
  - Otherwise uses provider-scoped model for the selected provider.
  - If no scoped model is set, uses provider default (`OPENROUTER_MODEL`, `GROQ_MODEL`, etc.).

- **/api/query (Client/Admin Chat routed to n8n)**
  - Uses `CHAT_LLM_PROVIDER` (or `ADMIN_CHAT_LLM_PROVIDER` / `USER_CHAT_LLM_PROVIDER` in routing logic).
  - Model selection happens in the n8n workflow using its configured model inputs.

- **OpenRouter-only models**
  - Model IDs like `groq/compound` are **OpenRouter catalog names** and must use `ASSISTANT_LLM_PROVIDER=openrouter`.
  - Groq native API only accepts Groq model IDs (e.g., `llama-3.3-70b-versatile`).

### Optional: Email & Notifications

```env
# Future: Email notifications for reminders
# SMTP_HOST=smtp.gmail.com
# SMTP_PORT=587
# SMTP_USER=your-email@gmail.com
# SMTP_PASSWORD=your-app-password
# ADMIN_EMAIL=admin@lexia-maroc.ma
```

### Optional: Observability & Analytics

```env
# Optional: Error tracking (Sentry, LogRocket, etc.)
# NEXT_PUBLIC_SENTRY_DSN=https://...

# Optional: Analytics (Mixpanel, Amplitude, etc.)
# NEXT_PUBLIC_ANALYTICS_KEY=...
```

### Provider & Model Selection Logic (in `/api/assistant`)

```
Provider selection:
1. If ASSISTANT_LLM_PROVIDER is set:
   ├─ "openrouter" → use OpenRouter
   ├─ "groq" → use Groq
   ├─ "openai" → use OpenAI
   └─ "deepseek" → use DeepSeek

2. If not explicitly set:
   ├─ If OPENROUTER_API_KEY exists → use OpenRouter
   ├─ Else if GROQ_API_KEY exists → use Groq
   ├─ Else if OPENAI_API_KEY exists → use OpenAI
   └─ Else if DEEPSEEK_API_KEY exists → use DeepSeek

Model selection (single-model lock supported):
1. If ASSISTANT_MODEL_NAME (or ASSISTANT_MODEL) is set → always use it
2. Else provider-scoped model (ASSISTANT_*_MODEL)
3. Else provider default model (*_MODEL)

Fallback behavior:
- If ASSISTANT_MODEL_NAME is set, provider fallback is disabled.
```

---

## 5) Database Schema (Supabase PostgreSQL)



**Migration File:** `supabase-migration.sql` (idempotent, safe to re-run)

Run all migrations in Supabase SQL Editor.

### Authentication & User Profiles

#### `auth.users` (Supabase Built-in)

- `id` (uuid, PK)
- `email` (text, unique)
- `encrypted_password` (text)
- `email_confirmed_at` (timestamp)
- `created_at`, `updated_at`

#### `profiles` (Custom Extension)

```sql
CREATE TABLE profiles (
  id              uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email           text,
  full_name       text NOT NULL DEFAULT '',
  
  -- Client Onboarding Fields (communication & context)
  phone           text,              -- Client phone for direct contact
  city            text,              -- Client city (legal jurisdiction)
  id_number       text,              -- National ID or CIN (required for non-admin, see constraint below)
  profession      text,              -- Client profession
  
  -- Admin Fields
  business_context text,             -- Firm name, lawyer background, etc.
  
  -- Preferences
  preferred_language text CHECK (preferred_language IN ('fr','ar')),
  primary_legal_need text,           -- e.g., "employment dispute", "family matter"
  
  -- Role & Plan
  role            text NOT NULL DEFAULT 'client' CHECK (role IN ('admin','client')),
  plan            text NOT NULL DEFAULT 'free' CHECK (plan IN ('free','pro','enterprise')),
  
  -- Timestamps
  created_at      timestamptz DEFAULT NOW(),
  updated_at      timestamptz DEFAULT NOW()
);

-- CIN constraint: non-admin profiles must have a non-empty id_number
ALTER TABLE profiles ADD CONSTRAINT profiles_client_cin_required
  CHECK (role = 'admin' OR nullif(btrim(coalesce(id_number, '')), '') IS NOT NULL)
  NOT VALID;

CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_updated_at ON profiles(updated_at);
```

### Isolated WhatsApp Entities

To avoid `auth.users` constraints and securely isolate external clients until they formally register, WhatsApp users live in standalone tables. Run `supabase-whatsapp-migration.sql` after the main migration.

```sql
-- Phone-based WhatsApp users
CREATE TABLE whatsapp_users (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  phone               text UNIQUE NOT NULL,
  full_name           text NOT NULL DEFAULT '',
  preferred_language  text DEFAULT 'fr' CHECK (preferred_language IN ('fr','ar')),
  linked_profile_id   uuid REFERENCES profiles(id) ON DELETE SET NULL, -- for later merging
  created_at          timestamptz DEFAULT NOW(),
  updated_at          timestamptz DEFAULT NOW()
);

CREATE TABLE whatsapp_conversations (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wa_user_id          uuid NOT NULL REFERENCES whatsapp_users(id) ON DELETE CASCADE,
  title               text NOT NULL DEFAULT 'WhatsApp',
  language            text NOT NULL DEFAULT 'fr',
  message_count       int NOT NULL DEFAULT 0,
  last_message        text,
  created_at          timestamptz DEFAULT NOW(),
  updated_at          timestamptz DEFAULT NOW()
);

CREATE TABLE whatsapp_messages (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id     uuid NOT NULL REFERENCES whatsapp_conversations(id) ON DELETE CASCADE,
  role                text NOT NULL CHECK (role IN ('user','assistant')),
  content             text NOT NULL,
  metadata            jsonb,
  created_at          timestamptz DEFAULT NOW()
);

-- Unified Admin View to see both web and WA conversations together
CREATE VIEW admin_all_conversations AS
  SELECT id, user_id, null::uuid as wa_user_id, 'web' as source, title, last_message, message_count, updated_at, created_at, p.full_name as client_name, p.email as client_email, p.phone as client_phone
  FROM conversations c LEFT JOIN profiles p ON p.id = c.user_id
  UNION ALL
  SELECT wc.id, wu.linked_profile_id as user_id, wc.wa_user_id, 'whatsapp' as source, wc.title, wc.last_message, wc.message_count, wc.updated_at, wc.created_at, wu.full_name as client_name, null as client_email, wu.phone as client_phone
  FROM whatsapp_conversations wc JOIN whatsapp_users wu ON wu.id = wc.wa_user_id;
```

### Conversations & Messaging

#### `conversations`

```sql
CREATE TABLE conversations (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Metadata
  title           text NOT NULL DEFAULT 'Nouvelle conversation',
  language        text NOT NULL DEFAULT 'fr' CHECK (language IN ('fr','ar','mixed')),
  
  -- Statistics (updated by trigger on message insert)
  message_count   integer DEFAULT 0,
  last_message    text,              -- Summary of last message
  
  -- Timestamps
  created_at      timestamptz DEFAULT NOW(),
  updated_at      timestamptz DEFAULT NOW()
);
```

#### `conversation_messages`

```sql
CREATE TABLE conversation_messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  
  -- Message Core
  role            text NOT NULL CHECK (role IN ('user','assistant')),
  content         text NOT NULL,
  
  -- Metadata from n8n workflow
  metadata        jsonb,             -- { domain, confidence, rag_used, escalation, language }
  cited_articles  jsonb,             -- [ { law, article, relevance } ]
  
  -- User Feedback
  feedback        smallint,          -- -1 (down) or 1 (up)
  
  -- Timestamps
  created_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_conv_messages_conv_id ON conversation_messages(conversation_id);
CREATE INDEX idx_conv_messages_role ON conversation_messages(role);
CREATE INDEX idx_conv_messages_created_at ON conversation_messages(created_at DESC);
```

### Case Management

#### `conversation_case_notes`

```sql
CREATE TABLE conversation_case_notes (
  conversation_id uuid PRIMARY KEY REFERENCES conversations(id) ON DELETE CASCADE,
  
  -- Case Status
  case_status     text NOT NULL DEFAULT 'new'
                  CHECK (case_status IN ('new','follow_up','in_review','waiting_client','resolved')),
  
  -- Admin Notes
  private_note    text,              -- Internal notes only (not visible to client)
  
  -- Audit
  updated_by      uuid REFERENCES auth.users(id),
  updated_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_case_notes_status ON conversation_case_notes(case_status);
CREATE INDEX idx_case_notes_updated_at ON conversation_case_notes(updated_at DESC);
```

#### `conversation_handoffs`

```sql
CREATE TABLE conversation_handoffs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL UNIQUE REFERENCES conversations(id) ON DELETE CASCADE,
  client_id       uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Handoff Details
  reason          text NOT NULL,     -- "Need lawyer", "Court representation", etc.
  priority        text NOT NULL DEFAULT 'normal'
                  CHECK (priority IN ('normal','urgent')),
  status          text NOT NULL DEFAULT 'requested'
                  CHECK (status IN ('requested','in_review','resolved','closed')),
  
  -- Optional: Lawyer Assignment
  assigned_lawyer_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Timestamps
  requested_at    timestamptz DEFAULT NOW(),
  updated_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_handoffs_status ON conversation_handoffs(status);
CREATE INDEX idx_handoffs_client_id ON conversation_handoffs(client_id);
CREATE INDEX idx_handoffs_priority ON conversation_handoffs(priority);
CREATE INDEX idx_handoffs_updated_at ON conversation_handoffs(updated_at DESC);

-- View for Admin: admin_handoff_inbox
CREATE OR REPLACE VIEW admin_handoff_inbox AS
SELECT
  h.id, h.conversation_id, h.priority, h.status,
  p.full_name AS client_name, p.phone, p.city,
  c.title AS conversation_title,
  h.reason, h.requested_at, h.updated_at
FROM conversation_handoffs h
  JOIN conversations c ON h.conversation_id = c.id
  JOIN profiles p ON h.client_id = p.id
ORDER BY h.requested_at DESC;
```

### Internal Assistant & Reminders

#### `assistant_user_logs`

```sql
CREATE TABLE assistant_user_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Parties
  user_id         uuid REFERENCES auth.users(id) ON DELETE SET NULL,  -- nullable: can be admin-scoped
  admin_id        uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Query & Response
  query           text NOT NULL,
  response        text NOT NULL,
  
  -- Processing Info
  actions         jsonb,             -- Array of actions: { type, user_id, title, reminder_at }
  model_used      text,              -- e.g., "qwen/qwen3.6-plus:free"
  provider_used   text,              -- "openrouter" | "groq"
  
  -- Timestamps
  created_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_assistant_logs_user_id ON assistant_user_logs(user_id);
CREATE INDEX idx_assistant_logs_admin_id ON assistant_user_logs(admin_id);
CREATE INDEX idx_assistant_logs_created_at ON assistant_user_logs(created_at DESC);
```

#### `user_reminders`

```sql
CREATE TABLE user_reminders (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Links
  user_id         uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  source_log_id   uuid REFERENCES assistant_user_logs(id) ON DELETE SET NULL,
  
  -- Reminder Content
  title           text NOT NULL,
  notes           text,
  
  -- Schedule
  reminder_at     timestamptz NOT NULL,
  
  -- Status
  status          text NOT NULL DEFAULT 'pending'
                  CHECK (status IN ('pending','done','canceled')),
  
  -- Audit
  created_by      uuid NOT NULL REFERENCES auth.users(id),
  created_at      timestamptz DEFAULT NOW(),
  updated_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_reminders_user_id ON user_reminders(user_id);
CREATE INDEX idx_reminders_status ON user_reminders(status);
CREATE INDEX idx_reminders_reminder_at ON user_reminders(reminder_at);
CREATE INDEX idx_reminders_created_at ON user_reminders(created_at DESC);
```

### Legal Knowledge Base

#### `legal_chunks` (Legal Document Corpus)

```sql
CREATE TABLE legal_chunks (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Content
  law_name        text NOT NULL,     -- e.g., "Code du Travail"
  article_number  text NOT NULL,     -- e.g., "65"
  content         text NOT NULL,     -- Full article text
  
  -- Classification
  domain          text NOT NULL CHECK (domain IN ('labor','family','criminal','commercial','real_estate','administrative','other')),
  language        text NOT NULL CHECK (language IN ('fr','ar')),
  
  -- Embedding (for RAG vector search)
  embedding       vector(384),       -- pgvector column (768 or 384 dims based on model)
  
  -- Metadata
  source_url      text,
  created_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_legal_chunks_domain ON legal_chunks(domain);
CREATE INDEX idx_legal_chunks_language ON legal_chunks(language);
CREATE INDEX idx_legal_chunks_embedding ON legal_chunks USING IVFFLAT (embedding vector_cosine_ops);
```

#### `law_sources` (Law Reference Metadata)

```sql
CREATE TABLE law_sources (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  law_name        text NOT NULL UNIQUE,
  domain          text NOT NULL,
  language        text NOT NULL,
  chunk_count     integer DEFAULT 0,
  source_url      text,
  
  last_updated    timestamptz DEFAULT NOW()
);

CREATE INDEX idx_law_sources_domain ON law_sources(domain);
```

### Analytics & Statistics

#### `case_logs` (Audit Trail)

```sql
CREATE TABLE case_logs (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  session_id      uuid,
  user_id         uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  channel         text DEFAULT 'web',
  
  -- Query Content
  question        text NOT NULL,
  
  -- Classification
  detected_lang   text,
  domain          text,
  intent          text,
  urgency         text,
  
  -- Response
  final_response  text,
  confidence      text,
  escalation_flag boolean DEFAULT FALSE,
  rag_used        boolean DEFAULT FALSE,
  
  created_at      timestamptz DEFAULT NOW()
);

CREATE INDEX idx_case_logs_user_id ON case_logs(user_id);
CREATE INDEX idx_case_logs_domain ON case_logs(domain);
CREATE INDEX idx_case_logs_created_at ON case_logs(created_at DESC);
CREATE INDEX idx_case_logs_escalation ON case_logs(escalation_flag) WHERE escalation_flag = TRUE;

-- View for Analytics: admin_user_stats
CREATE OR REPLACE VIEW admin_user_stats AS
SELECT
  u.id AS user_id,
  p.full_name,
  p.email,
  COUNT(DISTINCT c.id) AS conv_count,
  SUM(CASE WHEN c.last_message IS NOT NULL THEN 1 ELSE 0 END) AS active_convos,
  COUNT(DISTINCT cm.id) AS total_messages,
  p.created_at
FROM auth.users u
  JOIN profiles p ON u.id = p.id
  LEFT JOIN conversations c ON u.id = c.user_id
  LEFT JOIN conversation_messages cm ON c.id = cm.conversation_id
WHERE p.role = 'client'
GROUP BY u.id, p.full_name, p.email, p.created_at;
```

### Security & RLS (Row-Level Security)

**Policies Applied:**

```sql
-- profiles
├─ SELECT: own row OR admin can select all
├─ UPDATE: own row + email only
└─ DELETE: deny (use Supabase auth.users delete)

-- conversations
├─ SELECT: own conversations + admin can select
├─ INSERT: own auth.user_id
└─ UPDATE: own conversations

-- conversation_messages
├─ SELECT: if user is conversation owner OR admin
├─ INSERT: via conversation owner
└─ UPDATE: admin only (for feedback)

-- conversation_case_notes
├─ SELECT: admin only
├─ INSERT/UPDATE: admin only

-- conversation_handoffs
├─ SELECT: own handoffs + admin
├─ INSERT: own auth.user_id
└─ UPDATE: admin or conversation owner

-- assistant_user_logs
├─ SELECT: admin only
├─ INSERT: admin only

-- user_reminders
├─ SELECT: own reminders + admin
├─ INSERT: admin only (server-side via service role)
└─ UPDATE: admin + user (mark done)
```

### Database Functions & Triggers

#### Function: `auth_is_admin()`

Security definer function to check admin status:

```sql
CREATE OR REPLACE FUNCTION auth_is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### Function: `handle_new_user()`

Auto create profile on auth.users insert:

```sql
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name)
  VALUES (new.id, new.email, '');
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION handle_new_user();
```

#### Function: `update_conversation_on_message()`

Update conversation stats when message added:

```sql
CREATE OR REPLACE FUNCTION update_conversation_on_message()
RETURNS trigger AS $$
BEGIN
  UPDATE conversations
  SET
    message_count = message_count + 1,
    last_message = (new.content::text) SIMILAR TO '%' AND new.content::text SIMILAR TO '%' LIMIT 50,
    updated_at = NOW()
  WHERE id = new.conversation_id;
  RETURN new;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER on_message_inserted
AFTER INSERT ON conversation_messages
FOR EACH ROW EXECUTE FUNCTION update_conversation_on_message();
```

---

## 6) Complete API Surface & Endpoints

### /api/query

- Used by client/admin chat routed through n8n.
- Returns n8n response payload.

### /api/agent

- Central intent detection & routing engine.
- Receives: `{ message, user_id, channel }` — channel is required, defaults to `'whatsapp'`
- Detects intent: `legal_question | appointment | handoff | document_request | unknown`
- Routes to appropriate handler:
  - legal → forwards to `/api/query` (n8n)
  - appointment → inserts `user_reminders`
  - handoff → creates `conversation` + `conversation_handoffs` (title varies by channel)
  - document → reuses legal handler
- Returns: `{ text: "response string" }`

### /api/whatsapp

- Meta WhatsApp Business API webhook.
- `GET`: Webhook verification (hub.mode, hub.verify_token, hub.challenge)
- `POST`: Receive incoming messages:
  - Extracts message, phone, type
  - Maps phone → user (findOrCreateUserByPhone)
  - Creates/finds conversation
  - Persists user message to conversation_messages
  - Calls /api/agent for processing
  - Persists assistant response
  - Sends reply via Meta Graph API
- Handles text, image, and document message types
- Deduplication via WhatsApp message ID (planned)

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

### /api/client/appointments

- Client appointment management endpoint.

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
- Availability: /admin/availability
- Reminders: /admin/reminders
- Law uploads: /admin/upload
- Internal assistant: /admin/assistant
  - free query mode
  - optional target user scope via user UUID
  - Unified operations cockpit: admins can query users, conversations, and case signals in natural language.
  - Each response can be linked to a specific client, persisted in the assistant journal, and tracked with metadata.
  - Appointment actions are converted into reminders that can be managed from the assistant workflow.
- WhatsApp-style messaging: /dashboard/messages
  - WhatsApp Web-inspired admin chat interface
  - Sidebar: searchable conversation list with client avatars, last message, timestamps
  - Chat area: message bubbles (incoming left, outgoing right), timestamps, grouping
  - Real-time updates via Supabase postgres_changes subscriptions
  - Message input: auto-expand textarea, Enter to send, Shift+Enter newline
  - Empty state when no conversation selected
  - Full responsive layout (desktop sidebar + chat, mobile overlay)
  - Uses existing navy/gold design system for admin pages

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
├── system-prompt.md
├── updates.md
│
├── app/
│   ├── icon.png
│   ├── layout.tsx
│   ├── page.tsx
│   ├── login/page.tsx
│   ├── register/page.tsx
│   ├── setup/page.tsx
│   ├── settings/page.tsx
│   ├── chat/page.tsx
│   ├── dashboard/
│   │   ├── page.tsx
│   │   └── messages/page.tsx
│   ├── history/page.tsx
│   ├── laws/page.tsx
│   ├── admin/
│   │   ├── assistant/page.tsx
│   │   ├── availability/page.tsx
│   │   ├── reminders/page.tsx
│   │   ├── inbox/page.tsx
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
│       ├── agent/route.ts           # Intent detection & routing engine
│       ├── assistant/route.ts
│       ├── client/appointments/route.ts
│       ├── query/route.ts
│       ├── upload/route.ts
│       ├── embed/route.ts
│       ├── fetch-law/route.ts
│       ├── storage/pdfs/route.ts
│       └── whatsapp/route.ts        # Meta WhatsApp webhook (GET verify + POST receive)
│
├── components/
│   ├── I18nProvider.tsx
│   ├── chat/
│   │   ├── ChatContainer.tsx
│   │   ├── ChatInput.tsx
│   │   ├── ChatMessage.tsx
│   │   ├── LegalRefTags.tsx
│   │   └── WelcomeBlock.tsx
│   ├── icons/
│   │   └── ScalesOfJustice.tsx
│   ├── layout/
│   │   ├── AdminTopBar.tsx
│   │   ├── AppShell.tsx
│   │   ├── CategoryBar.tsx
│   │   ├── MarbleBackground.tsx
│   │   ├── Sidebar.tsx
│   │   └── TopBar.tsx
│   ├── messages/                    # WhatsApp-style admin messaging
│   │   ├── chat-header.tsx
│   │   ├── chat-window.tsx
│   │   ├── conversation-card.tsx
│   │   ├── conversations-sidebar.tsx
│   │   ├── empty-state.tsx
│   │   ├── message-bubble.tsx
│   │   ├── message-input.tsx
│   │   └── typing-indicator.tsx
│   └── ui/
│       ├── AnimatedCard.tsx
│       ├── AnimatedCounter.tsx
│       ├── AnimatedTitle.tsx
│       ├── GoldBadge.tsx
│       ├── LanguageSwitcher.tsx
│       └── ParticlesBackground.tsx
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
│   ├── agent/                       # AI agent system (WhatsApp)
│   │   ├── agent-core.ts            # runAgent() routing logic
│   │   ├── intent-detector.ts       # Keyword-based intent detection
│   │   ├── types.ts                 # AgentInput, AgentResult, IntentType
│   │   └── handlers/
│   │       ├── legal.ts             # Forward to n8n via /api/query
│   │       ├── appointment.ts       # Insert into user_reminders
│   │       ├── handoff.ts           # Create conversation + handoff
│   │       └── document.ts          # Legal document generation
│   ├── animations.ts
│   ├── api.ts
│   ├── auth.ts
│   ├── case-management.ts
│   ├── conversations.ts
│   ├── i18n.ts
│   ├── supabase.ts
│   ├── supabase-browser.ts
│   ├── supabase-server.ts
│   └── types.ts
│
├── locales/                         # i18n translation files (FR, AR)
│
├── public/
│   └── images/
│       ├── app-logo.svg
│       ├── favicon.svg
│       ├── logo_agent.png
│       ├── logo.png
│       └── logo.svg
│
├── styles/
│   └── globals.css
│
└── types/
    └── pdfjs-worker.d.ts
```

---

## 8) Key Implementation Decisions

- proxy.ts route guard keeps role-based page access centralized.
- /api/assistant self-protects because API routes bypass proxy.
- OpenRouter/Groq provider abstraction enables model switching via env vars.
- Structured assistant output makes user-linking and action extraction reliable.
- Server-side service-role writes logs/reminders regardless of client RLS constraints.
- auth_is_admin() security definer avoids RLS recursion issues.
- WhatsApp clients are deliberately isolated into `whatsapp_users`, `whatsapp_conversations`, and `whatsapp_messages` to entirely bypass `auth.users` and DB constraints like the CIN requirement. This allows users to test the agent via phone number before formally creating a client account on the web platform.
- When WhatsApp users request a lawyer or an appointment (which requires a registered profile), the agent instructs them to register on the web platform instead of crashing on foreign key errors.
- Only two DB roles exist: `'admin'` and `'client'` — the code never uses `'user'` or `'lawyer'`.
- Agent system (/lib/agent/) is channel-aware — `channel` is a required field in AgentInput. Currently supports WhatsApp and Web.
- Dynamic rendering (force-dynamic) on all pages using Supabase to prevent prerender failures when env vars are unavailable at build time.
- n8n = knowledge, agent = decisions, WhatsApp = interface (separation of concerns).
- `BASE_URL` env var must be set for production so internal agent calls resolve correctly.
- Channel type: `'web' | 'chat' | 'webhook' | 'whatsapp'` — Telegram was removed.

---

## 9) Deployment Checklist (Vercel / Netlify + Supabase)

1. Add required env vars in platform Project Settings (see Section 4).
2. Run supabase-migration.sql on the target Supabase environment.
3. Run `supabase-whatsapp-migration.sql` to create isolated WhatsApp tables.
4. Add `export const dynamic = 'force-dynamic'` to any page using Supabase to prevent prerender errors.
5. Redeploy after env updates.
6. Validate assistant flow:
   - /admin/assistant general query
   - /admin/assistant query with target user ID
   - /admin/users/[id] shows journal + reminders
7. Set `BASE_URL` to the production domain (e.g., `https://lexia-maroc.vercel.app`).
8. Validate WhatsApp webhook:
   - Configure Meta webhook URL → https://domain.com/api/whatsapp
   - Verify token matches WHATSAPP_VERIFY_TOKEN
   - Subscribe to "messages" field
   - Send test message, verify row appears in `whatsapp_conversations` and `whatsapp_messages`

---

## 10) Pending / Next Steps

- [ ] Complete /search route or remove sidebar link if not used
- [ ] Implement favorites page (if still in scope)
- [ ] Expand feedback analytics from conversation_messages.feedback
- [ ] Add reminder delivery notifications (email/WhatsApp/SMS)
- [ ] Add broader audit/compliance event log beyond assistant logs
- [ ] Add plan-based quota enforcement and billing logic
- [ ] Harden production SMTP and communication flows

## 11) Recent Changes & App Stats (2026-05-09)

- WhatsApp send route update
  - File: `app/api/whatsapp/send/route.ts`
  - What: Added `fetchWithTimeoutAndRetries` (30s timeout, 2 retries), improved error logging, clearer handling of non-OK Graph API responses, and an abort controller to avoid hanging requests.
  - Why: Address intermittent connect timeouts to Meta Graph API and make failures diagnosable in server logs.

- Runtime request timings (sample from local dev server)
  - `GET /login?next=%2F` — 200 in 7.5s (compile: 6.8s, proxy.ts: 218ms, render: 506ms)
  - `GET /` — 200 in 1.3s (compile: 811ms, proxy.ts: 471ms, render: 34ms)
  - `GET /chat` — 200 in 2.7s (compile: 2.3s, proxy.ts: 244ms, render: 71ms)
  - `GET /chat` — 200 in 292ms (compile: 7ms, proxy.ts: 255ms, render: 30ms)
  - `GET /dashboard/messages` — 200 in 2.2s (compile: 1870ms, proxy.ts: 235ms, render: 48ms)
  - `PATCH /api/whatsapp/mode` — 200 in 6.3s and 3.4s (compile variance observed)
  - `POST /api/whatsapp/send` — 500 in 11.7s due to a Graph API connect timeout (original cause of investigation)

- Observed error
  - Console: Connect Timeout Error when fetching `https://graph.facebook.com/v19.0/{PHONE_NUMBER_ID}/messages` (attempted addresses, timeout: 10000ms). This produced a `TypeError: fetch failed` in dev logs.

- Local connectivity & environment check (performed 2026-05-09)
  - `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` were NOT set in the running environment.
  - `curl -I https://graph.facebook.com/` returned HTTP/2 400 (server reachable from host, Graph API responds), confirming network egress is available from the dev host.

- Completed TODOs related to this work
  - Add fetch timeout and retries — completed
  - Improve error logging for Graph API failures — completed
  - Verify WHATSAPP env vars present — completed (checked; keys are unset)
  - Test sending message from dashboard — manual test attempted (observed timeout)
  - If network errors persist, check server network/firewall — recommended next step

- Recommended next actions
  1. Set `WHATSAPP_TOKEN` and `WHATSAPP_PHONE_NUMBER_ID` in `.env.local` (local) or in deployment environment variables.
  2. Restart the Next.js dev server and reproduce the send flow from `/dashboard/messages`.
  3. Watch server logs for `[whatsapp-send] fetch attempt ...` messages to determine whether the issue is transient or persistent.
  4. If timeouts continue despite env keys being set, inspect server egress (firewall, VPN, hosting provider network rules) and consider running `curl -v` from the production host.

---
