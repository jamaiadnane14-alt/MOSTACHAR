'use client';
import { useState, useMemo } from 'react';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG } from '@/lib/api';
import { useLaws } from '@/hooks/useLaws';
import { useStoragePDFs } from '@/hooks/useStoragePDFs';
import type { LegalDomain } from '@/lib/types';

const FOLDER_TO_DOMAIN: Record<string, LegalDomain> = {
  family:         'family',
  criminal:       'criminal',
  labor:          'labor',
  commercial:     'commercial',
  real_estate:    'real_estate',
  admin:          'administrative',
  administrative: 'administrative',
};

export default function LawsPage() {
  const [filter, setFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  const { laws, loading: lawsLoading, error } = useLaws();
  const { pdfs, loading: pdfsLoading } = useStoragePDFs();

  // Build dynamic filter list from actual content
  const availableFilters = useMemo(() => {
    const domainSet = new Set<string>();
    laws.forEach(l => domainSet.add(l.domain));
    pdfs.forEach(p => {
      const domain = FOLDER_TO_DOMAIN[p.folder];
      if (domain) domainSet.add(domain);
      else domainSet.add(p.folder); // fallback: use raw folder name
    });
    return ['all', ...Array.from(domainSet).sort()];
  }, [laws, pdfs]);

  const filteredLaws = laws.filter(l => {
    const matchDomain = filter === 'all' || l.domain === filter;
    const matchSearch = l.law_name.toLowerCase().includes(search.toLowerCase());
    return matchDomain && matchSearch;
  });

  const filteredPdfs = pdfs.filter(p => {
    const domain = FOLDER_TO_DOMAIN[p.folder] ?? p.folder;
    const matchDomain = filter === 'all' || domain === filter;
    const matchSearch = p.name.toLowerCase().replace(/_/g, ' ').includes(search.toLowerCase());
    return matchDomain && matchSearch;
  });

  const totalChunks = laws.reduce((a, l) => a + l.chunk_count, 0);

  return (
    <AppShell>
      <div style={{ padding: '32px', overflowY: 'auto', height: '100vh' }}>

        {/* Header */}
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: '#0D1B3E' }}>
            Sources Juridiques
          </h1>
          <p style={{ fontSize: '13px', color: 'rgba(15,23,42,0.45)', marginTop: '4px' }}>
            {laws.length} lois indexées · {totalChunks.toLocaleString()} chunks · {pdfs.length} PDF{pdfs.length !== 1 ? 's' : ''}
          </p>
        </div>

        {/* Search + filter */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher une loi ou un document..."
            style={{
              flex: 1, minWidth: '240px', background: 'rgba(255,255,255,0.75)',
              backdropFilter: 'blur(12px)', border: '1px solid rgba(15,23,42,0.08)',
              borderRadius: '10px', padding: '10px 16px', color: '#0D1B3E',
              fontSize: '13px', outline: 'none', fontFamily: 'var(--font-body)',
              boxShadow: '0 1px 4px rgba(15,23,42,0.04)',
            }}
          />
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {availableFilters.map(d => {
              const active = filter === d;
              const cfg = d !== 'all' ? (DOMAIN_CONFIG as Record<string, typeof DOMAIN_CONFIG[keyof typeof DOMAIN_CONFIG]>)[d] : null;
              return (
                <button key={d} onClick={() => setFilter(d)} style={{
                  padding: '8px 14px', borderRadius: '8px', cursor: 'pointer',
                  fontSize: '12px', fontWeight: 500, transition: 'all 0.2s',
                  background: active ? (cfg ? `${cfg.color}10` : 'rgba(201,168,76,0.08)') : 'rgba(15,23,42,0.03)',
                  color: active ? (cfg ? cfg.color : '#c9a84c') : 'rgba(15,23,42,0.50)',
                  border: `1px solid ${active ? (cfg ? `${cfg.color}25` : 'rgba(201,168,76,0.20)') : 'rgba(15,23,42,0.08)'}`,
                }}>
                  {d === 'all' ? 'Tous' : cfg ? `${cfg.emoji} ${cfg.label}` : `📁 ${d}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading skeletons */}
        {(lawsLoading || pdfsLoading) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.60)', borderRadius: '16px', padding: '20px', height: '180px', animation: 'pulseGold 2s ease-in-out infinite', border: '1px solid rgba(15,23,42,0.06)' }} />
            ))}
          </div>
        )}
        {error && (
          <div style={{ padding: '20px', color: '#EF4444', fontSize: '13px', marginBottom: '16px' }}>Erreur: {error}</div>
        )}

        {/* Combined grid: law cards + PDF cards */}
        {!lawsLoading && !pdfsLoading && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>

            {/* ── Indexed law cards ── */}
            {filteredLaws.map((law, i) => {
              const cfg = DOMAIN_CONFIG[law.domain];
              return (
                <div key={`law-${i}`} style={{
                  background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
                  border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px',
                  padding: '20px', position: 'relative', overflow: 'hidden',
                  transition: 'border-color 0.2s, transform 0.2s',
                  boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
                }}
                onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = `${cfg.color}30`; (e.currentTarget as HTMLElement).style.transform = 'translateY(-2px)'; }}
                onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(15,23,42,0.08)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
                >
                  <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: `radial-gradient(circle at top right, ${cfg.color}12, transparent 70%)` }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: `${cfg.color}10`, border: `1px solid ${cfg.color}25`, color: cfg.color, fontWeight: 500 }}>
                      {cfg.emoji} {cfg.label}
                    </span>
                    <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(15,23,42,0.04)', border: '1px solid rgba(15,23,42,0.08)', color: 'rgba(15,23,42,0.50)' }}>
                      {law.language === 'ar' ? 'عربي' : 'Français'}
                    </span>
                  </div>

                  <h3 style={{
                    fontSize: '14px', fontWeight: 500, color: '#0D1B3E',
                    lineHeight: 1.4, marginBottom: '12px',
                    fontFamily: law.language === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                    direction: law.language === 'ar' ? 'rtl' : 'ltr',
                  }}>{law.law_name}</h3>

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

                  <a href={law.source_url} target="_blank" rel="noreferrer" style={{
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    marginTop: '14px', fontSize: '11px', color: 'rgba(201,168,76,0.60)',
                    textDecoration: 'none',
                  }}>
                    ◈ adala.justice.gov.ma
                  </a>
                </div>
              );
            })}

            {/* ── PDF cards from Storage ── */}
            {filteredPdfs.map((pdf) => {
              const domain = FOLDER_TO_DOMAIN[pdf.folder];
              const cfg = domain ? DOMAIN_CONFIG[domain] : null;
              const sizeKb = pdf.size ? Math.round(pdf.size / 1024) : null;
              const displayName = pdf.name.replace(/\.pdf$/i, '').replace(/_/g, ' ');
              return (
                <a
                  key={`pdf-${pdf.path}`}
                  href={pdf.publicUrl}
                  target="_blank"
                  rel="noreferrer"
                  style={{
                    display: 'block', textDecoration: 'none',
                    background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
                    border: `1px solid ${cfg ? `${cfg.color}20` : 'rgba(201,168,76,0.20)'}`,
                    borderRadius: '16px', padding: '20px',
                    position: 'relative', overflow: 'hidden',
                    transition: 'border-color 0.2s, transform 0.2s, box-shadow 0.2s',
                    boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
                  }}
                  onMouseEnter={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = 'translateY(-2px)';
                    el.style.borderColor = cfg ? `${cfg.color}45` : 'rgba(201,168,76,0.45)';
                    el.style.boxShadow = `0 6px 20px ${cfg ? `${cfg.color}15` : 'rgba(201,168,76,0.12)'}`;
                  }}
                  onMouseLeave={e => {
                    const el = e.currentTarget as HTMLElement;
                    el.style.transform = 'translateY(0)';
                    el.style.borderColor = cfg ? `${cfg.color}20` : 'rgba(201,168,76,0.20)';
                    el.style.boxShadow = '0 2px 12px rgba(15,23,42,0.04)';
                  }}
                >
                  {/* Color accent */}
                  <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: `radial-gradient(circle at top right, ${cfg ? `${cfg.color}12` : 'rgba(201,168,76,0.10)'}, transparent 70%)` }} />

                  {/* Top row: domain badge + PDF badge */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    {cfg ? (
                      <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: `${cfg.color}10`, border: `1px solid ${cfg.color}25`, color: cfg.color, fontWeight: 500 }}>
                        {cfg.emoji} {cfg.label}
                      </span>
                    ) : (
                      <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(201,168,76,0.10)', border: '1px solid rgba(201,168,76,0.25)', color: '#C9A84C', fontWeight: 500 }}>
                        📄 Document
                      </span>
                    )}
                    <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.20)', color: '#EF4444', fontWeight: 600 }}>
                      PDF
                    </span>
                  </div>

                  {/* File name */}
                  <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#0D1B3E', lineHeight: 1.4, marginBottom: '12px' }}>
                    {displayName}
                  </h3>

                  {/* Meta row */}
                  <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                    <span style={{ fontSize: '11px', color: 'rgba(15,23,42,0.40)' }}>
                      {pdf.folder}
                    </span>
                    {sizeKb && (
                      <>
                        <div style={{ width: '1px', height: '12px', background: 'rgba(15,23,42,0.08)' }} />
                        <span style={{ fontSize: '11px', color: 'rgba(15,23,42,0.40)' }}>
                          {sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Open link indicator */}
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '14px', fontSize: '11px', color: 'rgba(201,168,76,0.80)', fontWeight: 500 }}>
                    ↗ Ouvrir le PDF
                  </div>
                </a>
              );
            })}
          </div>
        )}

        {!lawsLoading && !pdfsLoading && filteredLaws.length === 0 && filteredPdfs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px', color: 'rgba(15,23,42,0.30)' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>◫</div>
            <p>Aucun document trouvé pour cette recherche</p>
          </div>
        )}

      </div>
    </AppShell>
  );
}
