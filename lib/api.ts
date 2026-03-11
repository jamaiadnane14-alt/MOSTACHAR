import type { QueryRequest, QueryResponse, DashboardStats, LawSource, CaseLog } from './types';

const N8N_WEBHOOK = process.env.NEXT_PUBLIC_N8N_WEBHOOK_URL || '';

// ── QUERY ────────────────────────────────────────────────────
export async function sendLegalQuery(payload: QueryRequest): Promise<QueryResponse> {
  const res = await fetch('/api/query', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Query failed: ${res.statusText}`);
  return res.json();
}

// ── INTERNAL API ROUTE (proxies to n8n) ──────────────────────
export async function proxyToN8n(payload: QueryRequest): Promise<QueryResponse> {
  const res = await fetch(N8N_WEBHOOK, {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body:    JSON.stringify(payload),
  });
  if (!res.ok) {
    return {
      success:    false,
      session_id: payload.session_id || '',
      response:   'Le service est temporairement indisponible. Veuillez réessayer.',
      error:      res.statusText,
    };
  }
  return res.json();
}

// ── DOMAIN CONFIG ─────────────────────────────────────────────
export const DOMAIN_CONFIG = {
  labor:          { label: 'Droit du Travail',   labelAr: 'قانون العمل',        color: '#2563EB', emoji: '👷' },
  family:         { label: 'Droit de la Famille', labelAr: 'قانون الأسرة',       color: '#EC4899', emoji: '👨‍👩‍👧' },
  criminal:       { label: 'Droit Pénal',         labelAr: 'القانون الجنائي',    color: '#EF4444', emoji: '⚖️' },
  commercial:     { label: 'Droit Commercial',    labelAr: 'القانون التجاري',    color: '#10B981', emoji: '💼' },
  real_estate:    { label: 'Droit Immobilier',    labelAr: 'قانون العقارات',     color: '#F59E0B', emoji: '🏛️' },
  administrative: { label: 'Droit Administratif', labelAr: 'القانون الإداري',   color: '#8B5CF6', emoji: '📜' },
  other:          { label: 'Autre',               labelAr: 'أخرى',              color: '#6B7280', emoji: '📄' },
} as const;

export const CONFIDENCE_CONFIG = {
  high:      { label: 'Élevée',    color: '#10B981', bg: 'rgba(16,185,129,0.08)' },
  medium:    { label: 'Moyenne',   color: '#F97316', bg: 'rgba(249,115,22,0.08)' },
  low:       { label: 'Faible',    color: '#EF4444', bg: 'rgba(239,68,68,0.08)' },
  uncertain: { label: 'Incertaine',color: '#6B7280', bg: 'rgba(107,114,128,0.08)' },
} as const;

// ── MOCK DATA (replace with real Supabase calls) ──────────────
export const MOCK_STATS: DashboardStats = {
  total_cases:    247,
  cases_today:    12,
  escalations:    18,
  avg_confidence: 0.78,
  top_domain:     'labor',
  domain_breakdown: [
    { domain: 'labor',          count: 89 },
    { domain: 'family',         count: 67 },
    { domain: 'criminal',       count: 45 },
    { domain: 'commercial',     count: 28 },
    { domain: 'real_estate',    count: 12 },
    { domain: 'administrative', count: 6  },
  ],
  timeline: [
    { date: '2026-03-01', count: 8  },
    { date: '2026-03-02', count: 15 },
    { date: '2026-03-03', count: 11 },
    { date: '2026-03-04', count: 22 },
    { date: '2026-03-05', count: 18 },
    { date: '2026-03-06', count: 9  },
    { date: '2026-03-07', count: 14 },
    { date: '2026-03-08', count: 12 },
  ],
  recent_cases: [],
};

export const MOCK_LAWS: LawSource[] = [
  { law_name: 'Code du Travail',              domain: 'labor',          language: 'fr', chunk_count: 312, source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-01' },
  { law_name: 'Code de la Famille (Moudawwana)', domain: 'family',      language: 'fr', chunk_count: 187, source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-01' },
  { law_name: 'Code Pénal',                   domain: 'criminal',       language: 'fr', chunk_count: 428, source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-01' },
  { law_name: 'Code de Commerce',             domain: 'commercial',     language: 'fr', chunk_count: 256, source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-01' },
  { law_name: 'Code des Obligations et Contrats', domain: 'commercial', language: 'fr', chunk_count: 198, source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-01' },
  { law_name: 'أحكام استثنائية تتعلق باليكات', domain: 'criminal',     language: 'ar', chunk_count: 42,  source_url: 'https://adala.justice.gov.ma', last_updated: '2026-03-05' },
];

export const QUICK_PROMPTS = [
  { label: 'Conditions de licenciement',      question: 'Quelles sont les conditions légales pour licencier un employé au Maroc selon le Code du Travail?' },
  { label: 'Droits au divorce',               question: 'Quels sont les droits de la femme en cas de divorce selon la Moudawwana?' },
  { label: 'Création d\'une SARL',            question: 'Quelles sont les étapes légales pour créer une SARL au Maroc?' },
  { label: 'Délai de préavis',                question: 'Quel est le délai de préavis légal pour un CDI selon le Code du Travail marocain?' },
  { label: 'Bail commercial',                 question: 'Quelles sont les obligations du bailleur dans un bail commercial au Maroc?' },
  { label: 'Héritage selon le droit marocain',question: 'Comment se calcule la part d\'héritage selon le droit marocain?' },
];
