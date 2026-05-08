'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { fadeUp } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { Trash2, Calendar, Clock, Plus } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';

interface AvailabilityBlock {
  id: string;
  admin_id: string;
  start_time: string;
  end_time: string;
  status: 'available' | 'busy';
  title: string;
}

export default function AvailabilityPage() {
  const { t } = useTranslation();
  const { profile } = useAuth();
  const supabase = getBrowserClient();

  const [blocks, setBlocks] = useState<AvailabilityBlock[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('12:00');
  const [title, setTitle] = useState('');

  const fetchBlocks = useCallback(async () => {
    if (!profile) return;
    const { data, error } = await supabase
      .from('admin_availability')
      .select('*')
      .eq('admin_id', profile.id)
      .order('start_time', { ascending: true });

    if (error) {
      alert(error.message);
      setBlocks([]);
      setLoading(false);
      return;
    }

    setBlocks((data ?? []) as AvailabilityBlock[]);
    setLoading(false);

  }, [profile, supabase]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void fetchBlocks();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [fetchBlocks]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || !date || !startTime || !endTime) return;

    setSaving(true);
    const startObj = new Date(`${date}T${startTime}:00`);
    const endObj = new Date(`${date}T${endTime}:00`);

    const { error } = await supabase.from('admin_availability').insert({
      admin_id: profile.id,
      start_time: startObj.toISOString(),
      end_time: endObj.toISOString(),
      status: 'busy',
      title: title || t('availability.defaultBusy', 'Occupé'),
    });

    setSaving(false);
    if (!error) {
      setDate('');
      setStartTime('09:00');
      setEndTime('12:00');
      setTitle('');
      setLoading(true);
      await fetchBlocks();
    } else {
      alert(error.message);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(t('availability.confirmDelete', 'Voulez-vous vraiment supprimer ce bloc d\'indisponibilité ?'))) return;
    setLoading(true);
    await supabase.from('admin_availability').delete().eq('id', id);
    await fetchBlocks();
  }

  // Helper to format date
  const formatDateTime = (isoString: string) => {
    const d = new Date(isoString);
    return `${d.toLocaleDateString('fr-FR')} à ${d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`;
  };

  return (
    <AppShell>
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: 32, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', transform: 'translateZ(20px)' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30, 58, 138, 0.05)', display: 'grid', placeItems: 'center' }}>
                <Calendar size={18} color="#1e3a8a" />
              </div>
              <AnimatedTitle text={t('availability.title', 'Disponibilités')} style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
            </div>
            <p style={{ fontSize: 14, color: '#64748b' }}>
              {t('availability.subtitle', 'Gérez vos périodes d\'indisponibilité pour les prises de rendez-vous clients')}
            </p>
          </div>
        </motion.div>

        <div style={{ display: 'grid', gap: 24, gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))' }}>
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            style={{
              background: 'rgba(255,255,255,0.8)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(0,0,0,0.05)',
              borderRadius: 24,
              padding: 28,
              boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
              transform: 'translateZ(8px)',
            }}
          >
            <h3 style={{ fontSize: 16, color: '#1e293b', marginBottom: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Plus size={18} color="#1e3a8a" />
              {t('availability.addBlock', 'Ajouter une indisponibilité (Bloquer une période)')}
            </h3>

            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#1e3a8a', fontWeight: 700, marginBottom: 6 }}>{t('availability.date', 'Date')}</label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={e => setDate(e.target.value)}
                    style={{ width: '100%', background: '#fff', border: '1px solid rgba(0,0,0,0.08)', padding: '10px 12px', borderRadius: 10, color: '#1e293b', fontSize: 14, outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#1e3a8a', fontWeight: 700, marginBottom: 6 }}>{t('availability.startTime', 'Heure de début')}</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={e => setStartTime(e.target.value)}
                    style={{ width: '100%', background: '#fff', border: '1px solid rgba(0,0,0,0.08)', padding: '10px 12px', borderRadius: 10, color: '#1e293b', fontSize: 14, outline: 'none' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: 12, color: '#1e3a8a', fontWeight: 700, marginBottom: 6 }}>{t('availability.endTime', 'Heure de fin')}</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={e => setEndTime(e.target.value)}
                    style={{ width: '100%', background: '#fff', border: '1px solid rgba(0,0,0,0.08)', padding: '10px 12px', borderRadius: 10, color: '#1e293b', fontSize: 14, outline: 'none' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12, color: '#1e3a8a', fontWeight: 700, marginBottom: 6 }}>{t('availability.reason', 'Motif (Optionnel)')}</label>
                <input
                  type="text"
                  placeholder={t('availability.reasonPlaceholder', 'Ex: Réunion, Audience, Déplacement...')}
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  style={{ width: '100%', background: '#fff', border: '1px solid rgba(0,0,0,0.08)', padding: '10px 12px', borderRadius: 10, color: '#1e293b', fontSize: 14, outline: 'none' }}
                />
              </div>

              <button
                disabled={saving}
                type="submit"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  background: saving ? 'rgba(30,58,138,0.2)' : 'linear-gradient(135deg, #1e3a8a, #1e40af)',
                  border: 'none',
                  padding: '11px 18px',
                  borderRadius: 10,
                  color: '#fff',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  width: 'fit-content',
                }}
              >
                <Plus size={16} />
                {saving ? t('availability.saving', 'Enregistrement...') : t('availability.save', 'Bloquer cette période')}
              </button>
            </form>
          </motion.div>

          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            style={{
              background: 'rgba(255,255,255,0.8)',
              backdropFilter: 'blur(20px)',
              border: '1px solid rgba(0,0,0,0.05)',
              borderRadius: 24,
              overflow: 'hidden',
              boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
              transform: 'translateZ(8px)',
            }}
          >
            <div style={{ padding: '18px 22px', borderBottom: '1px solid rgba(0,0,0,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: 16, color: '#1e293b', fontWeight: 700 }}>{t('availability.blockedList', 'Mes périodes bloquées')}</h3>
              <span style={{ fontSize: 11, background: 'rgba(30,58,138,0.08)', color: '#1e3a8a', border: '1px solid rgba(30,58,138,0.15)', padding: '4px 10px', borderRadius: 999, fontWeight: 700 }}>
                {blocks.length} {t('availability.blocks', 'bloc(s)')}
              </span>
            </div>

            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: '#94a3b8' }}>{t('availability.loading', 'Chargement...')}</div>
            ) : blocks.length === 0 ? (
              <div style={{ padding: '56px 20px', textAlign: 'center' }}>
                <Clock size={32} color="#94a3b8" style={{ margin: '0 auto 12px' }} />
                <p style={{ color: '#64748b', fontSize: 14 }}>{t('availability.noBlocks', 'Aucune période bloquée.')}</p>
                <p style={{ color: '#94a3b8', fontSize: 12, marginTop: 6 }}>{t('availability.alwaysAvailable', 'Vous êtes actuellement disponible pour toutes les dates.')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {blocks.map(block => (
                  <div key={block.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 22px', borderBottom: '1px solid rgba(0,0,0,0.04)', gap: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontSize: 14, fontWeight: 700, color: '#1e293b' }}>{block.title}</span>
                        <span style={{ fontSize: 10, textTransform: 'uppercase', background: 'rgba(239,68,68,0.1)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.2)', padding: '2px 6px', borderRadius: 6, fontWeight: 700 }}>
                          {t('availability.statusBusy', 'Occupé')}
                        </span>
                      </div>
                      <div style={{ fontSize: 12.5, color: '#64748b' }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: 'text-top' }} />
                        {formatDateTime(block.start_time)} — {new Date(block.end_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <button
                      onClick={() => handleDelete(block.id)}
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#dc2626', width: 32, height: 32, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </AppShell>
  );
}
