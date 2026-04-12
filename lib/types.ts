// ── DOMAINS ─────────────────────────────────────────────────
export type LegalDomain =
  | 'labor' | 'family' | 'criminal'
  | 'commercial' | 'real_estate' | 'administrative' | 'other';

export type Language = 'fr' | 'ar' | 'mixed';
export type Confidence = 'high' | 'medium' | 'low' | 'uncertain';
export type Urgency = 'low' | 'medium' | 'high';
export type Channel = 'web' | 'chat' | 'webhook' | 'telegram' | 'whatsapp';

// ── MESSAGES ─────────────────────────────────────────────────
export interface CitedArticle {
  law:       string;
  article:   string;
  relevance: string;
}

export interface MessageMetadata {
  domain?:     LegalDomain;
  confidence?: Confidence;
  rag_used?:   boolean;
  escalation?: boolean;
  language?:   Language;
}

export interface Message {
  id:        string;
  role:      'user' | 'assistant' | 'system';
  content:   string;
  metadata?: MessageMetadata;
  cited_articles?: CitedArticle[];
  timestamp: Date;
  loading?:  boolean;
}

// ── API ──────────────────────────────────────────────────────
export interface QueryRequest {
  question:   string;
  user_id?:   string;
  session_id?: string;
  channel?:   Channel;
  language?:  Language;
  history?:   { role: 'user' | 'assistant'; content: string }[];
}

export interface QueryResponse {
  success:    boolean;
  session_id: string;
  response:   string;
  metadata?:  MessageMetadata;
  error?:     string;
}

// ── CASE LOGS ────────────────────────────────────────────────
export interface CaseLog {
  id:               string;
  session_id:       string;
  user_id:          string;
  channel:          Channel;
  question:         string;
  detected_lang:    Language;
  domain:           LegalDomain;
  intent:           string;
  urgency:          Urgency;
  final_response:   string;
  confidence:       Confidence;
  escalation_flag:  boolean;
  rag_used:         boolean;
  created_at:       string;
}

// ── LEGAL CHUNKS ─────────────────────────────────────────────
export interface LegalChunk {
  id:             string;
  law_name:       string;
  article_number: string;
  domain:         LegalDomain;
  language:       Language;
  source_url:     string;
  created_at:     string;
}

export interface LawSource {
  law_name:    string;
  domain:      LegalDomain;
  language:    Language;
  chunk_count: number;
  source_url:  string;
  last_updated: string;
}

// ── DASHBOARD ────────────────────────────────────────────────
export interface DashboardStats {
  total_cases:       number;
  cases_today:       number;
  escalations:       number;
  avg_confidence:    number;
  top_domain:        LegalDomain;
  domain_breakdown:  { domain: LegalDomain; count: number }[];
  timeline:          { date: string; count: number }[];
  recent_cases:      CaseLog[];
}

// ── UI ───────────────────────────────────────────────────────
export interface NavItem {
  label:  string;
  href:   string;
  icon:   string;
  badge?: number;
}

// ── CONVERSATIONS ─────────────────────────────────────────────
export interface Conversation {
  id:            string;
  title:         string;
  language:      Language;
  message_count: number;
  last_message:  string | null;
  created_at:    string;
  updated_at:    string;
}
