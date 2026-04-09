'use client';
import { useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG } from '@/lib/api';
import { useLaws } from '@/hooks/useLaws';
import { useStoragePDFs } from '@/hooks/useStoragePDFs';
import type { LegalDomain } from '@/lib/types';
import { motion } from 'framer-motion';
import { staggerContainer, fadeUp } from '@/lib/animations';
import { AnimatedCard } from '@/components/ui/AnimatedCard';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';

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
  const { t } = useTranslation();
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
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '28px' }}>
          <AnimatedTitle text={t('documents.title', 'Sources Juridiques')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400 }} />
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>
            {t('documents.stats', '{{laws}} lois indexées · {{chunks}} chunks · {{pdfs}} PDFs', { laws: laws.length, chunks: totalChunks.toLocaleString(), pdfs: pdfs.length })}
          </p>
        </motion.div>

        {/* Search + filter */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', flexWrap: 'wrap' }}>
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder={t('documents.search', 'Rechercher une loi ou un document...')}
            style={{
              flex: 1, minWidth: '240px', background: 'rgba(22,34,54,0.80)',
              backdropFilter: 'blur(12px)', border: '1px solid rgba(201,168,76,0.15)',
              borderRadius: '10px', padding: '10px 16px', color: '#e8ecf2',
              fontSize: '13px', outline: 'none', fontFamily: 'var(--font-body)',
              boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
            }}
            className="input-glow"
          />
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
            {availableFilters.map(d => {
              const active = filter === d;
              const cfg = d !== 'all' ? (DOMAIN_CONFIG as Record<string, typeof DOMAIN_CONFIG[keyof typeof DOMAIN_CONFIG]>)[d] : null;
              return (
                <button key={d} onClick={() => setFilter(d)} style={{
                  padding: '8px 14px', borderRadius: '8px', cursor: 'pointer',
                  fontSize: '12px', fontWeight: 500, transition: 'all 0.2s',
                  background: active ? (cfg ? `${cfg.color}15` : 'rgba(201,168,76,0.12)') : 'rgba(22,34,54,0.60)',
                  color: active ? (cfg ? cfg.color : '#c9a84c') : 'rgba(255,255,255,0.85)',
                  border: `1px solid ${active ? (cfg ? `${cfg.color}35` : 'rgba(201,168,76,0.30)') : 'rgba(255,255,255,0.08)'}`,
                }}>
                  {d === 'all' ? t('documents.filters.all', 'Tous') : cfg ? `${cfg.emoji} ${cfg.label}` : `📁 ${d}`}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading skeletons */}
        {(lawsLoading || pdfsLoading) && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px', marginBottom: '16px' }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ background: 'rgba(22,34,54,0.60)', borderRadius: '16px', padding: '20px', height: '180px', animation: 'pulseGlow 2s ease-in-out infinite', border: '1px solid rgba(201,168,76,0.08)' }} />
            ))}
          </div>
        )}
        {error && (
          <div style={{ padding: '20px', color: '#EF4444', fontSize: '13px', marginBottom: '16px' }}>Erreur: {error}</div>
        )}

        {/* Combined grid: law cards + PDF cards */}
        {!lawsLoading && !pdfsLoading && (
          <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>

            {/* ── Indexed law cards ── */}
            {filteredLaws.map((law, i) => {
              const cfg = DOMAIN_CONFIG[law.domain];
              return (
                <AnimatedCard key={`law-${i}`} index={i} style={{ padding: '20px', position: 'relative' }}>
                  <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: `radial-gradient(circle at top right, ${cfg.color}25, transparent 70%)` }} />

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                    <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: `${cfg.color}15`, border: `1px solid ${cfg.color}35`, color: cfg.color, fontWeight: 500 }}>
                      <motion.span className="animate-bob" style={{ marginRight: 4 }}>{cfg.emoji}</motion.span> {cfg.label}
                    </span>
                    <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.60)' }}>
                      {law.language === 'ar' ? 'عربي' : 'Français'}
                    </span>
                  </div>

                  <h3 style={{
                    fontSize: '14px', fontWeight: 500, color: '#f0f4f8',
                    lineHeight: 1.4, marginBottom: '12px',
                    fontFamily: law.language === 'ar' ? 'var(--font-arabic)' : 'var(--font-body)',
                    direction: law.language === 'ar' ? 'rtl' : 'ltr',
                  }}>{law.law_name}</h3>

                  <div style={{ display: 'flex', gap: '16px' }}>
                    <div>
                      <span style={{ fontSize: '18px', fontFamily: 'var(--font-display)', color: cfg.color }}>{law.chunk_count}</span>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.40)', marginLeft: '4px' }}>chunks</span>
                    </div>
                    <div style={{ width: '1px', background: 'rgba(255,255,255,0.10)' }} />
                    <div>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.40)' }}>
                        Indexé le {new Date(law.last_updated).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>

                  <a href={law.source_url} target="_blank" rel="noreferrer" style={{
                    display: 'inline-flex', alignItems: 'center', gap: '4px',
                    marginTop: '14px', fontSize: '11px', color: 'rgba(212,175,55,0.80)',
                    textDecoration: 'none', zIndex: 10, position: 'relative'
                  }}>
                    ◈ adala.justice.gov.ma
                  </a>
                </AnimatedCard>
              );
            })}

            {/* ── PDF cards from Storage ── */}
            {filteredPdfs.map((pdf, ix) => {
              const domain = FOLDER_TO_DOMAIN[pdf.folder];
              const cfg = domain ? DOMAIN_CONFIG[domain] : null;
              const sizeKb = pdf.size ? Math.round(pdf.size / 1024) : null;
              const displayName = pdf.name.replace(/\.pdf$/i, '').replace(/_/g, ' ');
              return (
                <AnimatedCard key={`pdf-${pdf.path}`} index={ix + filteredLaws.length} style={{ padding: 0 }}>
                  <a
                    href={pdf.publicUrl}
                    target="_blank"
                    rel="noreferrer"
                    style={{
                      display: 'block', textDecoration: 'none', padding: '20px',
                      position: 'relative', overflow: 'hidden', height: '100%'
                    }}
                  >
                    {/* Color accent */}
                    <div style={{ position: 'absolute', top: 0, right: 0, width: '60px', height: '60px', background: `radial-gradient(circle at top right, ${cfg ? `${cfg.color}25` : 'rgba(212,175,55,0.2)'}, transparent 70%)` }} />

                    {/* Top row: domain badge + PDF badge */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
                      {cfg ? (
                        <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: `${cfg.color}15`, border: `1px solid ${cfg.color}35`, color: cfg.color, fontWeight: 500 }}>
                          <motion.span className="animate-bob" style={{ marginRight: 4 }}>{cfg.emoji}</motion.span> {cfg.label}
                        </span>
                      ) : (
                        <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(212,175,55,0.15)', border: '1px solid rgba(212,175,55,0.3)', color: '#D4AF37', fontWeight: 500 }}>
                          📄 Document
                        </span>
                      )}
                      <span style={{ fontSize: '11px', padding: '4px 10px', borderRadius: '20px', background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.30)', color: '#EF4444', fontWeight: 600 }}>
                        PDF
                      </span>
                    </div>

                    {/* File name */}
                    <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#f0f4f8', lineHeight: 1.4, marginBottom: '12px' }}>
                      {displayName}
                    </h3>

                    {/* Meta row */}
                    <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>
                        {pdf.folder}
                      </span>
                      {sizeKb && (
                        <>
                          <div style={{ width: '1px', height: '12px', background: 'rgba(255,255,255,0.1)' }} />
                          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.5)' }}>
                            {sizeKb > 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Open link indicator */}
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', marginTop: '14px', fontSize: '11px', color: 'rgba(212,175,55,0.80)', fontWeight: 500 }}>
                      ↗ {t('documents.openPdf', 'Ouvrir le PDF')}
                    </div>
                  </a>
                </AnimatedCard>
              );
            })}
          </motion.div>
        )}

        {!lawsLoading && !pdfsLoading && filteredLaws.length === 0 && filteredPdfs.length === 0 && (
          <div style={{ textAlign: 'center', padding: '60px', color: 'rgba(255,255,255,0.35)' }}>
            <div style={{ fontSize: '32px', marginBottom: '12px' }}>◫</div>
            <p>Aucun document trouvé pour cette recherche</p>
          </div>
        )}

      </div>
    </AppShell>
  );
}
