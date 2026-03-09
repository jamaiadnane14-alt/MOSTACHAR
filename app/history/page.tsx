'use client';
import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG } from '@/lib/api';
import type { CaseLog, LegalDomain } from '@/lib/types';

// Mock history data
const MOCK_HISTORY: CaseLog[] = [
  { id:'1', session_id:'sess_001', user_id:'anon', channel:'chat', question:'Quelles sont les conditions de licenciement selon le Code du Travail?', detected_lang:'fr', domain:'labor', intent:'Comprendre les conditions légales de licenciement', urgency:'medium', final_response:'Selon l\'Article 35 du Code du Travail...', confidence:'high', escalation_flag:false, rag_used:true, created_at:'2026-03-08T10:23:00Z' },
  { id:'2', session_id:'sess_002', user_id:'anon', channel:'web',  question:'Droits de la femme en cas de divorce selon la Moudawwana', detected_lang:'fr', domain:'family', intent:'Droits au divorce', urgency:'high', final_response:'La Moudawwana, Article 97, stipule...', confidence:'high', escalation_flag:true, rag_used:true, created_at:'2026-03-08T09:15:00Z' },
  { id:'3', session_id:'sess_003', user_id:'anon', channel:'chat', question:'Comment créer une SARL au Maroc?', detected_lang:'fr', domain:'commercial', intent:'Procédure de création SARL', urgency:'low', final_response:'Selon le Code de Commerce Article 44...', confidence:'medium', escalation_flag:false, rag_used:true, created_at:'2026-03-07T16:42:00Z' },
  { id:'4', session_id:'sess_004', user_id:'anon', channel:'chat', question:'Délai de préavis pour CDI', detected_lang:'fr', domain:'labor', intent:'Délai légal de préavis', urgency:'low', final_response:'L\'Article 43 du Code du Travail précise...', confidence:'high', escalation_flag:false, rag_used:true, created_at:'2026-03-07T14:30:00Z' },
  { id:'5', session_id:'sess_005', user_id:'anon', channel:'web',  question:'أحكام الإرث في القانون المغربي', detected_lang:'ar', domain:'family', intent:'قانون الإرث', urgency:'medium', final_response:'وفقاً للمادة 329 من مدونة الأسرة...', confidence:'medium', escalation_flag:false, rag_used:true, created_at:'2026-03-07T11:20:00Z' },
  { id:'6', session_id:'sess_006', user_id:'anon', channel:'chat', question:'Bail commercial — obligations du propriétaire', detected_lang:'fr', domain:'real_estate', intent:'Obligations bail commercial', urgency:'low', final_response:'Le D.O.C Article 627 définit...', confidence:'low', escalation_flag:false, rag_used:false, created_at:'2026-03-06T09:00:00Z' },
];

export default function HistoryPage() {
  const [selected, setSelected]   = useState<CaseLog | null>(null);
  const [domainFilter, setDomain] = useState<LegalDomain | 'all'>('all');

  const filtered = MOCK_HISTORY.filter(c => domainFilter === 'all' || c.domain === domainFilter);

  return (
    <AppShell>
      <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

        {/* Left — case list */}
        <div style={{ width: selected ? '420px' : '100%', flexShrink: 0, display: 'flex', flexDirection: 'column', borderRight: '1px solid rgba(255,255,255,0.06)', transition: 'width 0.3s ease' }}>
          {/* Header */}
          <div style={{ padding: '32px 24px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 400, color: 'var(--white)', marginBottom: '4px' }}>
              Historique
            </h1>
            <p style={{ fontSize: '12px', color: 'rgba(240,238,232,0.4)' }}>{MOCK_HISTORY.length} cas enregistrés</p>

            {/* Domain filter */}
            <div style={{ display: 'flex', gap: '6px', marginTop: '16px', flexWrap: 'wrap' }}>
              {(['all', 'labor', 'family', 'criminal', 'commercial'] as const).map(d => {
                const active = domainFilter === d;
                const cfg = d !== 'all' ? DOMAIN_CONFIG[d] : null;
                return (
                  <button key={d} onClick={() => setDomain(d)} style={{
                    padding: '5px 10px', borderRadius: '6px', cursor: 'pointer',
                    fontSize: '11px', fontWeight: 500,
                    background: active ? (cfg ? `${cfg.color}15` : 'rgba(201,168,76,0.12)') : 'rgba(255,255,255,0.04)',
                    color: active ? (cfg ? cfg.color : '#C9A84C') : 'rgba(240,238,232,0.45)',
                    border: `1px solid ${active ? (cfg ? `${cfg.color}30` : 'rgba(201,168,76,0.25)') : 'rgba(255,255,255,0.06)'}`,
                  }}>{d === 'all' ? 'Tous' : cfg!.emoji}</button>
                );
              })}
            </div>
          </div>

          {/* Cases */}
          <div style={{ overflowY: 'auto', flex: 1 }}>
            {filtered.map(c => {
              const cfg = DOMAIN_CONFIG[c.domain];
              const confCfg = CONFIDENCE_CONFIG[c.confidence];
              const isActive = selected?.id === c.id;
              return (
                <div key={c.id} onClick={() => setSelected(isActive ? null : c)} style={{
                  padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.04)',
                  cursor: 'pointer', transition: 'background 0.15s',
                  background: isActive ? 'rgba(201,168,76,0.06)' : 'transparent',
                  borderLeft: isActive ? '2px solid #C9A84C' : '2px solid transparent',
                }}
                onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'rgba(255,255,255,0.03)'; }}
                onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                    <span style={{ fontSize: '11px', color: cfg.color }}>{cfg.emoji} {cfg.label}</span>
                    <span style={{ fontSize: '10px', color: 'rgba(240,238,232,0.3)' }}>
                      {new Date(c.created_at).toLocaleDateString('fr-FR', { day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit' })}
                    </span>
                  </div>
                  <p style={{
                    fontSize: '13px', color: 'rgba(240,238,232,0.8)', lineHeight: 1.4,
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    fontFamily: c.detected_lang === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                    direction: c.detected_lang === 'ar' ? 'rtl' : 'ltr',
                  }}>{c.question}</p>
                  <div style={{ display: 'flex', gap: '6px', marginTop: '8px' }}>
                    <span style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '4px', background: confCfg.bg, color: confCfg.color }}>{confCfg.label}</span>
                    {c.escalation_flag && <span style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '4px', background: 'rgba(239,68,68,0.1)', color: '#EF4444' }}>🚨 Escalade</span>}
                    {!c.rag_used && <span style={{ fontSize: '10px', padding: '2px 7px', borderRadius: '4px', background: 'rgba(255,255,255,0.05)', color: 'rgba(240,238,232,0.35)' }}>Sans RAG</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right — case detail */}
        {selected && (
          <div style={{ flex: 1, overflowY: 'auto', padding: '32px', animation: 'fadeIn 0.25s ease' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
              <div>
                <div style={{ display: 'flex', gap: '8px', marginBottom: '10px' }}>
                  <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: `${DOMAIN_CONFIG[selected.domain].color}15`, color: DOMAIN_CONFIG[selected.domain].color, border: `1px solid ${DOMAIN_CONFIG[selected.domain].color}30` }}>
                    {DOMAIN_CONFIG[selected.domain].emoji} {DOMAIN_CONFIG[selected.domain].label}
                  </span>
                  <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: CONFIDENCE_CONFIG[selected.confidence].bg, color: CONFIDENCE_CONFIG[selected.confidence].color }}>
                    Confiance: {CONFIDENCE_CONFIG[selected.confidence].label}
                  </span>
                </div>
                <p style={{ fontSize: '11px', color: 'rgba(240,238,232,0.35)', fontFamily: 'var(--font-mono)' }}>
                  {selected.session_id} · {new Date(selected.created_at).toLocaleString('fr-FR')}
                </p>
              </div>
              <button onClick={() => setSelected(null)} style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', padding: '6px 12px', color: 'rgba(240,238,232,0.5)', cursor: 'pointer', fontSize: '12px' }}>✕ Fermer</button>
            </div>

            {/* Question */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{ fontSize: '11px', color: 'rgba(240,238,232,0.35)', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Question</label>
              <div style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.15)', borderRadius: '12px', padding: '16px', fontSize: '14px', color: 'var(--white)', lineHeight: 1.6, fontFamily: selected.detected_lang === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)', direction: selected.detected_lang === 'ar' ? 'rtl' : 'ltr' }}>
                {selected.question}
              </div>
            </div>

            {/* Response */}
            <div>
              <label style={{ fontSize: '11px', color: 'rgba(240,238,232,0.35)', letterSpacing: '0.1em', textTransform: 'uppercase', display: 'block', marginBottom: '8px' }}>Réponse juridique</label>
              <div style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', padding: '20px', fontSize: '13px', color: 'rgba(240,238,232,0.8)', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
                {selected.final_response}
              </div>
            </div>

            {selected.escalation_flag && (
              <div style={{ marginTop: '16px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '12px', padding: '14px 18px', fontSize: '13px', color: '#EF4444' }}>
                🚨 Ce cas a été marqué comme nécessitant une consultation urgente avec un avocat.
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
