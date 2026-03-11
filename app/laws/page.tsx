'use client';
import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG } from '@/lib/api';
import { useLaws } from '@/hooks/useLaws';
import type { LegalDomain } from '@/lib/types';

const ALL_DOMAINS: (LegalDomain | 'all')[] = ['all', 'labor', 'family', 'criminal', 'commercial', 'real_estate', 'administrative'];

export default function LawsPage() {
  const [filter, setFilter]   = useState<LegalDomain | 'all'>('all');
  const [search, setSearch]   = useState('');

  const { laws, loading: lawsLoading, error } = useLaws();

  const filtered = laws.filter(l => {
    const matchDomain = filter === 'all' || l.domain === filter;
    const matchSearch = l.law_name.toLowerCase().includes(search.toLowerCase());
    return matchDomain && matchSearch;
  });

  const totalChunks = laws.reduce((a, l) => a + l.chunk_count, 0);

  return (
    <AppShell>
      <div style={{ padding: '32px', overflowY: 'auto', height: '100vh' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: 'var(--white)' }}>
            Sources Juridiques
          </h1>
          <p style={{ fontSize: '13px', color: 'rgba(15,23,42,0.45)', marginTop: '4px' }}>
            {laws.length} lois indexées · {totalChunks.toLocaleString()} chunks vectorisés
          </p>
        </div>

        {/* Search + filter */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une loi..."
            style={{
              flex: 1, minWidth: '240px', background: 'rgba(255,255,255,0.75)',
              backdropFilter: 'blur(12px)', border: '1px solid rgba(15,23,42,0.08)',
              borderRadius: '10px', padding: '10px 16px', color: 'var(--white)',
              fontSize: '13px', outline: 'none', fontFamily: 'var(--font-body)',
              boxShadow: '0 1px 4px rgba(15,23,42,0.04)',
            }}
          />
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {ALL_DOMAINS.map(d => {
              const active = filter === d;
              const cfg = d !== 'all' ? DOMAIN_CONFIG[d] : null;
              return (
                <button key={d} onClick={() => setFilter(d)} style={{
                  padding: '8px 14px', borderRadius: '8px', cursor: 'pointer',
                  fontSize: '12px', fontWeight: 500, transition: 'all 0.2s',
                  background: active ? (cfg ? `${cfg.color}10` : 'rgba(37,99,235,0.08)') : 'rgba(15,23,42,0.03)',
                  color: active ? (cfg ? cfg.color : '#2563EB') : 'rgba(15,23,42,0.50)',
                  border: `1px solid ${active ? (cfg ? `${cfg.color}25` : 'rgba(37,99,235,0.20)') : 'rgba(15,23,42,0.08)'}`,
                }}>
                  {d === 'all' ? 'Tous' : `${cfg!.emoji} ${cfg!.label}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading / Error */}
        {lawsLoading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.60)', borderRadius: '16px', padding: '20px', height: '180px', animation: 'pulseGold 2s ease-in-out infinite', border: '1px solid rgba(15,23,42,0.06)' }} />
            ))}
          </div>
        )}
        {error && (
          <div style={{ padding: '20px', color: '#EF4444', fontSize: '13px', marginBottom: '16px' }}>Erreur: {error}</div>
        )}

        {/* Law cards grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
          {filtered.map((law, i) => {
            const cfg = DOMAIN_CONFIG[law.domain];
            return (
              <div key={i} style={{
                background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
                border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px',
                padding: '20px', position: 'relative', overflow: 'hidden',
                transition: 'border-color 0.2s, transform 0.2s',
                cursor: 'default',
                boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
              }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${cfg.color}30`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(15,23,42,0.08)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
              >
                {/* Color accent */}
                <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: `radial-gradient(circle at top right, ${cfg.color}12, transparent 70%)` }} />

                {/* Domain badge */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                  <span style={{
                    fontSize: '11px', padding: '4px 10px', borderRadius: '20px',
                    background: `${cfg.color}10`, border: `1px solid ${cfg.color}25`, color: cfg.color, fontWeight: 500,
                  }}>{cfg.emoji} {cfg.label}</span>
                  <span style={{
                    fontSize: '11px', padding: '4px 10px', borderRadius: '20px',
                    background: 'rgba(15,23,42,0.04)', border: '1px solid rgba(15,23,42,0.08)',
                    color: 'rgba(15,23,42,0.50)',
                  }}>{law.language === 'ar' ? 'عربي' : 'Français'}</span>
                </div>

                {/* Law name */}
                <h3 style={{
                  fontSize: '14px', fontWeight: 500, color: 'var(--white)',
                  lineHeight: 1.4, marginBottom: '12px',
                  fontFamily: law.language === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                  direction: law.language === 'ar' ? 'rtl' : 'ltr',
                }}>{law.law_name}</h3>

                {/* Stats */}
                <div style={{ display: 'flex', gap: '16px' }}>
                  <div>
                    <span style={{ fontSize: '18px', fontFamily: 'var(--font-display)', color: cfg.color }}>{law.chunk_count}</span>
                    <span style={{ fontSize: '11px', color: 'rgba(15,23,42,0.40)', marginLeft: '4px' }}>chunks</span>
                  </div>
                  <div style={{ width: '1px', background: 'rgba(15,23,42,0.08)' }} />
                  <div>
                    <span style={{ fontSize: '11px', color: 'rgba(15,23,42,0.40)' }}>
                      Indexé le {new Date(law.last_updated).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>

                {/* Source link */}
                <a href={law.source_url} target="_blank" rel="noreferrer" style={{
                  display: 'inline-flex', alignItems: 'center', gap: '4px',
                  marginTop: '14px', fontSize: '11px', color: 'rgba(37,99,235,0.60)',
                  textDecoration: 'none',
                }}>
                  ◈ adala.justice.gov.ma
                </a>
              </div>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px', color: 'rgba(15,23,42,0.30)' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>◫</div>
            <p>Aucune loi trouvée pour cette recherche</p>
          </div>
        )}
      </div>
    </AppShell>
  );
}
