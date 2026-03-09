Moroccan Legal AI — Agent Integration Blueprint
Complete connection guide: Next.js ↔ Supabase ↔ n8n


1. System Architecture Overview
This document is a complete integration blueprint for an AI coding agent. It covers every file that needs to be created or modified to connect the Next.js frontend to Supabase and the n8n workflow engine.

Three Systems That Must Connect
  › Next.js 14 frontend  →  User interface (chat, dashboard, laws, history)
  › n8n workflow engine  →  AI reasoning pipeline (RAG + legal analysis)
  › Supabase (PostgreSQL + pgvector)  →  Vector database + case logs

Data flow:
User question (chat UI)
  → POST /api/query  (Next.js API route)
  → n8n Webhook  (legal-query endpoint)
  → RAG search  (Supabase match_legal_chunks RPC)
  → AI reasoning  (OpenRouter)
  → Response  (back to UI)
  → Case logged  (Supabase case_logs table)

2. Environment Variables (.env.local)
Create this file in the root of the moroccan-legal-ai/ folder. Never commit it to git.

Variable
Description
NEXT_PUBLIC_N8N_WEBHOOK_URL
Full URL of n8n Webhook node (from workflow 07)
NEXT_PUBLIC_SUPABASE_URL
https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY
Anon/public key from Supabase dashboard
SUPABASE_SERVICE_KEY
Service role key (server-side only, never expose)

Where to find these values:
    • n8n Webhook URL → Open workflow 07 → Click "Webhook" node → Copy "Test URL" or "Production URL"
    • Supabase URL + Keys → supabase.com → Your project → Settings → API

.env.local example:
NEXT_PUBLIC_N8N_WEBHOOK_URL=https://your-n8n.app.n8n.cloud/webhook/legal-query
NEXT_PUBLIC_SUPABASE_URL=https://abcdefghij.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

3. Files Agent Must Create
3.1  lib/supabase.ts
Supabase client singleton. Used by dashboard and history pages to fetch live data.

import { createClient } from '@supabase/supabase-js'

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(url, key)

3.2  lib/supabase-server.ts
Server-side Supabase client with service role key. Used ONLY in API routes (never in browser).

import { createClient } from '@supabase/supabase-js'

export function createServerClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_KEY!
  )
}

3.3  hooks/useDashboard.ts
Fetches live stats from Supabase case_logs and legal_chunks tables for the dashboard page.
Must fetch:
    • Total cases count from case_logs
    • Cases created today (WHERE created_at >= today)
    • Escalation count (WHERE escalation_flag = true)
    • Domain breakdown (GROUP BY domain)
    • Last 7 days timeline (GROUP BY DATE(created_at))
    • Average confidence score

Replace MOCK_STATS in app/dashboard/page.tsx with real Supabase queries using this hook.

3.4  hooks/useHistory.ts
Fetches paginated case logs from Supabase for the history page.
Must support:
    • Pagination (20 per page)
    • Domain filter (WHERE domain = ?)
    • ORDER BY created_at DESC

Replace MOCK_HISTORY in app/history/page.tsx with real data from this hook.

3.5  hooks/useLaws.ts
Fetches law sources from legal_chunks table, grouped by law_name.
Query:
SELECT law_name, domain, language, source_url,
       COUNT(*) as chunk_count, MAX(created_at) as last_updated
FROM legal_chunks
GROUP BY law_name, domain, language, source_url
ORDER BY chunk_count DESC

Replace MOCK_LAWS in app/laws/page.tsx with real data from this hook.

4. Files Agent Must Modify
4.1  app/api/query/route.ts  (ALREADY EXISTS)
This file already proxies to n8n. Agent must verify NEXT_PUBLIC_N8N_WEBHOOK_URL is being read correctly and add error logging.

Current behavior
  › Receives POST from chat UI
  › Forwards to N8N_WEBHOOK_URL
  › Returns JSON response to chat
  › STATUS: Complete — only needs env var set

4.2  app/dashboard/page.tsx  (ALREADY EXISTS)
Currently uses MOCK_STATS. Agent must:
    • Import useDashboard hook
    • Replace const stats = MOCK_STATS with const { stats, loading } = useDashboard()
    • Add loading skeleton state

4.3  app/history/page.tsx  (ALREADY EXISTS)
Currently uses MOCK_HISTORY. Agent must:
    • Import useHistory hook
    • Replace MOCK_HISTORY with const { cases, loading } = useHistory()
    • Add pagination controls at bottom of list

4.4  app/laws/page.tsx  (ALREADY EXISTS)
Currently uses MOCK_LAWS. Agent must:
    • Import useLaws hook
    • Replace MOCK_LAWS with const { laws, loading } = useLaws()
    • Add loading skeleton cards

5. Supabase Query Reference
All queries use the anon key from the browser client. Row Level Security (RLS) must be disabled or configured for read access.

Dashboard — total cases
const { count } = await supabase
  .from('case_logs')
  .select('*', { count: 'exact', head: true })

Dashboard — domain breakdown
const { data } = await supabase.rpc('get_domain_stats')
Or use the domain_stats view created in the SQL schema.

History — paginated cases
const { data } = await supabase
  .from('case_logs')
  .select('*')
  .order('created_at', { ascending: false })
  .range(page * 20, (page + 1) * 20 - 1)

Laws — grouped by law
const { data } = await supabase
  .from('legal_chunks')
  .select('law_name, domain, language, source_url, created_at')
Then aggregate in JavaScript (group by law_name, count chunks).

6. n8n Connection Points
Workflow file
07_n8n_workflow_v3_http_only.json
Webhook node
Webhook — Receive Query
HTTP Method
POST
Path
/webhook/legal-query
Expected input
{ question, session_id, user_id, channel, language }
Response format
{ success, session_id, response, metadata }

Response metadata shape:
{
  success:    boolean,
  session_id: string,
  response:   string,   // formatted legal response text
  metadata: {
    domain:     string,  // labor | family | criminal | ...
    confidence: string,  // high | medium | low | uncertain
    escalation: boolean, // true = urgent lawyer needed
    rag_used:   boolean, // true = answered from legal DB
    language:   string   // fr | ar | mixed
  }
}

CORS — if n8n rejects frontend requests:
In n8n, open the Webhook node → Settings → Add Response Header:
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: Content-Type

7. Complete File Tree After Agent Work

moroccan-legal-ai/
├── .env.local                     ← CREATE THIS FIRST
├── app/
│   ├── layout.tsx                 ✓ exists
│   ├── page.tsx                   ✓ exists (redirects to /chat)
│   ├── chat/page.tsx              ✓ exists
│   ├── dashboard/page.tsx         ~ needs useDashboard hook
│   ├── laws/page.tsx              ~ needs useLaws hook
│   ├── history/page.tsx           ~ needs useHistory hook
│   └── api/query/route.ts         ✓ exists (needs env var)
├── components/
│   └── layout/
│       ├── Sidebar.tsx            ✓ exists
│       └── AppShell.tsx           ✓ exists
├── hooks/
│   ├── useChat.ts                 ✓ exists
│   ├── useDashboard.ts            ← CREATE
│   ├── useHistory.ts              ← CREATE
│   └── useLaws.ts                 ← CREATE
├── lib/
│   ├── types.ts                   ✓ exists
│   ├── api.ts                     ✓ exists
│   ├── supabase.ts                ← CREATE
│   └── supabase-server.ts         ← CREATE
└── styles/globals.css             ✓ exists

8. Instructions for the AI Agent
Paste the following as the first message to your agent (Cursor, Copilot, Continue, etc.):

Copy this prompt to your agent
  › You are working on a Next.js 14 project called moroccan-legal-ai.
  › Read this blueprint document completely before writing any code.
  › The project already has a UI (chat, dashboard, laws, history pages).
  › Your job is to connect it to Supabase and n8n using the specs in this doc.
  › Start with: 1) .env.local  2) lib/supabase.ts  3) hooks/useDashboard.ts
  › Do not modify existing UI styles or layouts.
  › Do not add new dependencies beyond @supabase/supabase-js (already in package.json).
  › Each hook must handle loading state and error state.
  › Replace all MOCK_* data with real Supabase queries as specified in Section 4.

9. Completion Checklist
Use this to verify the agent completed the work correctly:

Task
How to verify
.env.local created
File exists in project root
Chat connects to n8n
Send message in /chat — see response
Dashboard shows real data
Numbers match Supabase case_logs count
Laws page shows real laws
Count matches SELECT COUNT(DISTINCT law_name) FROM legal_chunks
History shows real cases
Cases appear after sending chat messages
No CORS errors
Browser console clean on chat submit
Arabic text renders correctly
Test with Arabic question in chat
Escalation badge appears
High-risk question triggers 🚨 badge



Mizan · Moroccan Legal AI · Agent Blueprint v1.0