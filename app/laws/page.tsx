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
import { FileText, Search, ExternalLink, FileJson } from 'lucide-react';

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
  const { laws, loading: lawsLoading } = useLaws();
  const { pdfs } = useStoragePDFs();

  const availableFilters = useMemo(() => {
    const domainSet = new Set<string>();
    laws.forEach(l => domainSet.add(l.domain));
    pdfs.forEach(p => {
      const domain = FOLDER_TO_DOMAIN[p.folder];
      if (domain) domainSet.add(domain);
      else domainSet.add(p.folder);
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
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>

        {/* Header */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '32px', transform: 'translateZ(20px)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30, 58, 138, 0.05)', display: 'grid', placeItems: 'center' }}>
              <FileText size={18} color="#1e3a8a" />
            </div>
            <AnimatedTitle text={t('documents.title', 'Sources Juridiques')} style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
          </div>
          <p style={{ fontSize: '14px', color: '#64748b' }}>
            {t('documents.stats', '{{laws}} lois indexées · {{chunks}} fragments · {{pdfs}} documents sources', { laws: laws.length, chunks: totalChunks.toLocaleString(), pdfs: pdfs.length })}
          </p>
        </motion.div>

        {/* Search + Filter */}
        <div style={{ display: 'flex', gap: '16px', marginBottom: '32px', transform: 'translateZ(10px)' }}>
          <div style={{ position: 'relative', flex: 1 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('documents.search', 'Rechercher une loi ou un document...')}
              style={{
                width: '100%', padding: '12px 14px 12px 42px', borderRadius: 14, outline: 'none',
                background: '#fff', border: '1px solid rgba(0,0,0,0.06)',
                color: '#1e293b', fontSize: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
              }}
            />
          </div>
          <div style={{ display: 'flex', gap: '6px', background: 'rgba(0,0,0,0.03)', padding: 4, borderRadius: 14 }}>
            {availableFilters.map(d => {
              const active = filter === d;
              const cfg = d !== 'all'
                ? (DOMAIN_CONFIG as Record<string, (typeof DOMAIN_CONFIG)[keyof typeof DOMAIN_CONFIG]>)[d]
                : null;
              return (
                <button key={d} onClick={() => setFilter(d)} style={{
                  padding: '8px 14px', borderRadius: 10, cursor: 'pointer', border: 'none',
                  fontSize: '11px', fontWeight: 700, transition: 'all 0.2s',
                  background: active ? '#fff' : 'transparent',
                  color: active ? '#1e3a8a' : '#64748b',
                  boxShadow: active ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                }}>
                  {d === 'all' ? 'TOUS' : cfg ? cfg.label.toUpperCase() : d.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Grid */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '20px' }}>
          {filteredLaws.map((law, i) => {
            const cfg = DOMAIN_CONFIG[law.domain];
            return (
              <AnimatedCard key={`law-${i}`} index={i} style={{ 
                padding: '24px', background: '#fff', borderRadius: '20px', border: '1px solid rgba(0,0,0,0.04)',
                boxShadow: '0 10px 30px rgba(0,0,0,0.02)', transformStyle: 'preserve-3d'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <span style={{ fontSize: '10px', padding: '3px 8px', borderRadius: '6px', background: `${cfg.color}08`, color: cfg.color, fontWeight: 800, border: `1px solid ${cfg.color}15` }}>
                    {cfg.label.toUpperCase()}
                  </span>
                  <FileJson size={14} color="#cbd5e1" />
                </div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b', marginBottom: 12, lineHeight: 1.4 }}>{law.law_name}</h3>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, marginTop: 'auto' }}>
                   <div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: cfg.color }}>{law.chunk_count}</div>
                      <div style={{ fontSize: '10px', color: '#94a3b8', fontWeight: 700 }}>FRAGMENTS</div>
                   </div>
                   <div style={{ flex: 1, height: '1px', background: 'rgba(0,0,0,0.04)', marginBottom: 8 }} />
                   <a href={law.source_url} target="_blank" rel="noreferrer" style={{ color: '#c9a84c', textDecoration: 'none' }}><ExternalLink size={16} /></a>
                </div>
              </AnimatedCard>
            );
          })}

          {filteredPdfs.map((pdf, ix) => {
            const domain = FOLDER_TO_DOMAIN[pdf.folder];
            const cfg = domain ? DOMAIN_CONFIG[domain] : null;
            return (
              <AnimatedCard key={`pdf-${pdf.path}`} index={ix + filteredLaws.length} style={{ padding: '24px', background: '#fff', borderRadius: '20px', border: '1px solid rgba(239,68,68,0.1)', boxShadow: '0 10px 30px rgba(0,0,0,0.02)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                  <span style={{ fontSize: '10px', padding: '3px 8px', borderRadius: '6px', background: 'rgba(239,68,68,0.05)', color: '#ef4444', fontWeight: 800, border: '1px solid rgba(239,68,68,0.1)' }}>
                    SOURCE PDF
                  </span>
                  {cfg && <span style={{ fontSize: '10px', fontWeight: 800, color: '#94a3b8' }}>{cfg.label.toUpperCase()}</span>}
                </div>
                <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b', marginBottom: 12, lineHeight: 1.4 }}>{pdf.name.replace(/\.pdf$/i, '').replace(/_/g, ' ')}</h3>
                <a href={pdf.publicUrl} target="_blank" rel="noreferrer" style={{ 
                  display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, padding: '10px', borderRadius: 10,
                  background: 'rgba(239,68,68,0.04)', color: '#ef4444', fontSize: '12px', fontWeight: 700, textDecoration: 'none'
                }}>
                   Consulter le document <ExternalLink size={14} />
                </a>
              </AnimatedCard>
            );
          })}
        </motion.div>

        {!lawsLoading && filteredLaws.length === 0 && filteredPdfs.length === 0 && (
          <div style={{ padding: 80, textAlign: 'center', color: '#94a3b8' }}>Aucun document ne correspond à votre recherche.</div>
        )}
      </div>
    </AppShell>
  );
}
