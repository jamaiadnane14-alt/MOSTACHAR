'use client';
import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG } from '@/lib/api';
import { useHistory } from '@/hooks/useHistory';
import type { CaseLog } from '@/lib/types';

export default function HistoryPage() {
  const [selected, setSelected] = useState<CaseLog | null>(null);
  const {
    cases: filtered,
    loading,
    error,
    total,
    page,
    totalPages,
    hasNext,
    hasPrev,
    domainFilter,
    setDomainFilter: setDomain,
    nextPage,
    prevPage,
  } = useHistory();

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
            <p style={{ fontSize: '12px', color: 'rgba(240,238,232,0.4)' }}>{total} cas enregistrés</p>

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
            {loading && (
              <div style={{ padding: '32px', textAlign: 'center', color: 'rgba(240,238,232,0.4)', fontSize: '13px' }}>Chargement...</div>
            )}
            {error && (
              <div style={{ padding: '20px 24px', color: '#EF4444', fontSize: '13px' }}>Erreur: {error}</div>
            )}
            {filtered.map(c => {
              const cfg = DOMAIN_CONFIG[c.domain] ?? { label: c.domain, emoji: '📄', color: '#6B7280' };
              const confCfg = CONFIDENCE_CONFIG[c.confidence] ?? { label: c.confidence, color: '#6B7280', bg: 'rgba(107,114,128,0.12)' };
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

          {/* Pagination */}
          {totalPages > 1 && (
            <div style={{ padding: '12px 24px', borderTop: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button onClick={prevPage} disabled={!hasPrev} style={{
                padding: '6px 14px', borderRadius: '6px', cursor: hasPrev ? 'pointer' : 'default',
                fontSize: '12px', background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: hasPrev ? 'rgba(240,238,232,0.7)' : 'rgba(240,238,232,0.2)',
                opacity: hasPrev ? 1 : 0.5,
              }}>← Précédent</button>
              <span style={{ fontSize: '11px', color: 'rgba(240,238,232,0.4)' }}>
                Page {page + 1} / {totalPages}
              </span>
              <button onClick={nextPage} disabled={!hasNext} style={{
                padding: '6px 14px', borderRadius: '6px', cursor: hasNext ? 'pointer' : 'default',
                fontSize: '12px', background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                color: hasNext ? 'rgba(240,238,232,0.7)' : 'rgba(240,238,232,0.2)',
                opacity: hasNext ? 1 : 0.5,
              }}>Suivant →</button>
            </div>
          )}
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
