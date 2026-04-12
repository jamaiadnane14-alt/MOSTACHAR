'use client';
import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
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

    setLoading(true);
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
    fetchBlocks();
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
      await fetchBlocks();
    } else {
      alert(error.message);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm(t('availability.confirmDelete', 'Voulez-vous vraiment supprimer ce bloc d\'indisponibilité ?'))) return;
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
      <div className="page-shell" style={{ overflowY: 'auto' }}>
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '28px' }}>
          <AnimatedTitle text={t('availability.title', 'Disponibilités')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400 }} />
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>
            {t('availability.subtitle', 'Gérez vos périodes d\'indisponibilité pour les prises de rendez-vous clients')}
          </p>
        </motion.div>

        <div style={{ display: 'grid', gap: '24px', gridTemplateColumns: '1fr', maxWidth: '800px' }}>
          {/* Add Form */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ background: 'rgba(22,34,54,0.60)', border: '1px solid rgba(212,175,55,0.15)', borderRadius: '16px', padding: '24px' }}>
            <h3 style={{ fontSize: '16px', color: '#e8ecf2', marginBottom: '16px', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Calendar size={18} color="#D4AF37" />
              {t('availability.addBlock', 'Ajouter une indisponibilité (Bloquer une période)')}
            </h3>
            
            <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>{t('availability.date', 'Date')}</label>
                  <input type="date" required value={date} onChange={e => setDate(e.target.value)} style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>{t('availability.startTime', 'Heure de début')}</label>
                  <input type="time" required value={startTime} onChange={e => setStartTime(e.target.value)} style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>{t('availability.endTime', 'Heure de fin')}</label>
                  <input type="time" required value={endTime} onChange={e => setEndTime(e.target.value)} style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', color: 'rgba(255,255,255,0.6)', marginBottom: '6px' }}>{t('availability.reason', 'Motif (Optionnel)')}</label>
                <input type="text" placeholder={t('availability.reasonPlaceholder', 'Ex: Réunion, Audience, Déplacement...')} value={title} onChange={e => setTitle(e.target.value)} style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '8px', color: '#fff', fontSize: '14px', outline: 'none' }} />
              </div>

              <button disabled={saving} type="submit" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', background: 'linear-gradient(135deg, #c9a84c, #a88632)', border: 'none', padding: '10px 20px', borderRadius: '8px', color: '#080c14', fontWeight: 600, fontSize: '14px', cursor: 'pointer', transition: 'opacity 0.2s', opacity: saving ? 0.7 : 1 }}>
                <Plus size={16} />
                {saving ? t('availability.saving', 'Enregistrement...') : t('availability.save', 'Bloquer cette période')}
              </button>
            </form>
          </motion.div>

          {/* List of blocks */}
          <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ background: 'rgba(22,34,54,0.40)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: '16px', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontSize: '16px', color: '#e8ecf2', fontWeight: 500 }}>{t('availability.blockedList', 'Mes périodes bloquées')}</h3>
              <span style={{ fontSize: '12px', background: 'rgba(212,175,55,0.15)', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.3)', padding: '4px 10px', borderRadius: '20px' }}>
                {blocks.length} {t('availability.blocks', 'bloc(s)')}
              </span>
            </div>

            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(255,255,255,0.4)' }}>{t('availability.loading', 'Chargement...')}</div>
            ) : blocks.length === 0 ? (
              <div style={{ padding: '60px 20px', textAlign: 'center' }}>
                <Clock size={32} color="rgba(255,255,255,0.2)" style={{ margin: '0 auto 12px' }} />
                <p style={{ color: 'rgba(255,255,255,0.45)', fontSize: '14px' }}>{t('availability.noBlocks', 'Aucune période bloquée.')}</p>
                <p style={{ color: 'rgba(255,255,255,0.3)', fontSize: '12px', marginTop: '6px' }}>{t('availability.alwaysAvailable', 'Vous êtes actuellement disponible pour toutes les dates.')}</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {blocks.map(block => (
                  <div key={block.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '16px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                        <span style={{ fontSize: '14px', fontWeight: 500, color: '#f0f4f8' }}>{block.title}</span>
                        <span style={{ fontSize: '10px', textTransform: 'uppercase', background: 'rgba(239,68,68,0.15)', color: '#EF4444', border: '1px solid rgba(239,68,68,0.3)', padding: '2px 6px', borderRadius: '4px' }}>
                          {t('availability.statusBusy', 'Occupé')}
                        </span>
                      </div>
                      <div style={{ fontSize: '12.5px', color: 'rgba(255,255,255,0.5)' }}>
                        <Clock size={12} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-top' }} />
                        {formatDateTime(block.start_time)} — {new Date(block.end_time).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                    <button onClick={() => handleDelete(block.id)} style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', color: '#EF4444', width: '32px', height: '32px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s' }} onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,68,68,0.2)'} onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,68,68,0.1)'}>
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
