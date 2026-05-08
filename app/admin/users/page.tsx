'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { User, Search, ChevronRight } from 'lucide-react';

interface UserStat {
  id:                   string;
  email:                string | null;
  full_name:            string;
  business_context:     string | null;
  phone:                string | null;
  city:                 string | null;
  id_number:            string | null;
  profession:           string | null;
  preferred_language:   'fr' | 'ar' | null;
  primary_legal_need:   string | null;
  role:                 string;
  plan:                 string;
  created_at:           string;
  conversation_count:   number;
  total_messages:       number;
  last_active:          string | null;
}

interface ProfileRow {
  id: string; email: string | null; full_name: string; business_context: string | null;
  phone: string | null; city: string | null; id_number: string | null; profession: string | null;
  preferred_language: 'fr' | 'ar' | null; primary_legal_need: string | null; role: string; plan: string; created_at: string;
}

interface ConversationRow { user_id: string; message_count: number | null; updated_at: string; }
type ConversationAggregate = Record<string, { count: number; totalMessages: number; lastActive: string | null }>;

const PLAN_THEME: Record<string, { bg: string; text: string; border: string }> = {
  free:       { bg: 'rgba(100,116,139,0.06)', text: '#64748b', border: 'rgba(100,116,139,0.1)' },
  pro:        { bg: 'rgba(201,168,76,0.08)',  text: '#854d0e', border: 'rgba(201,168,76,0.2)' },
  enterprise: { bg: 'rgba(30,58,138,0.06)',   text: '#1e3a8a', border: 'rgba(30,58,138,0.15)' },
};

function timeAgo(date: string | null) {
  if (!date) return '—';
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60)    return 'à l\'instant';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const [users,   setUsers]   = useState<UserStat[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadWarning, setLoadWarning] = useState<string | null>(null);
  const [search,  setSearch]  = useState('');
  const [filter,  setFilter]  = useState<'all' | 'pro' | 'enterprise' | 'free'>('all');

  useEffect(() => {
    const loadUsers = async () => {
      const db = getBrowserClient();
      const { data: viewData, error: viewError } = await db.from('admin_user_stats').select('*').order('last_active', { ascending: false, nullsFirst: false });
      if (!viewError && viewData) { setUsers(viewData as UserStat[]); setLoading(false); return; }

      const { data: profileRows, error: profileError } = await db.from('profiles').select('*').neq('role', 'admin');
      if (profileError || !profileRows) { setUsers([]); setLoadWarning('Erreur de chargement des profils.'); setLoading(false); return; }

      const profileList = profileRows as ProfileRow[];
      const userIds = profileList.map((row: ProfileRow) => row.id);
      let conversationsByUser: ConversationAggregate = {};

      if (userIds.length > 0) {
        const { data: convRows } = await db.from('conversations').select('user_id, message_count, updated_at').in('user_id', userIds);
        conversationsByUser = ((convRows ?? []) as ConversationRow[]).reduce((acc, row) => {
          const userId = row.user_id;
          const prev = acc[userId] ?? { count: 0, totalMessages: 0, lastActive: null };
          acc[userId] = {
            count: prev.count + 1,
            totalMessages: prev.totalMessages + (row.message_count ?? 0),
            lastActive: !prev.lastActive || new Date(row.updated_at) > new Date(prev.lastActive) ? row.updated_at : prev.lastActive,
          };
          return acc;
        }, {} as ConversationAggregate);
      }

      const mapped = profileList.map((row: ProfileRow) => {
        const stats = conversationsByUser[row.id] ?? { count: 0, totalMessages: 0, lastActive: null };
        return { ...row, conversation_count: stats.count, total_messages: stats.totalMessages, last_active: stats.lastActive };
      });
      mapped.sort((a, b) => (new Date(b.last_active || 0).getTime() - new Date(a.last_active || 0).getTime()));
      setUsers(mapped as UserStat[]);
      setLoading(false);
    };
    loadUsers();
  }, []);

  const filtered = users.filter(u => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || [u.full_name, u.email, u.phone, u.city].some(v => (v || '').toLowerCase().includes(q));
    const matchFilter = filter === 'all' || u.plan === filter;
    return matchSearch && matchFilter;
  });

  return (
    <AppShell>
      <div className="page-shell" style={{ padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>
        
        {/* Header Section */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '32px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', transform: 'translateZ(20px)', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30, 58, 138, 0.05)', display: 'grid', placeItems: 'center' }}>
                <User size={18} color="#1e3a8a" />
              </div>
              <AnimatedTitle text={t('users.title', 'Utilisateurs')} style={{ fontFamily: 'var(--font-serif)', fontSize: '2rem', fontWeight: 700, color: '#1e293b' }} />
            </div>
            <p style={{ fontSize: '14px', color: '#64748b', fontFamily: 'var(--font-body)' }}>
              {t('users.registeredClients', '{{count}} clients enregistrés', { count: users.length })}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
            {/* Elegant Search */}
            <div style={{ position: 'relative' }}>
              <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={t('users.search', 'Rechercher…')}
                style={{
                  padding: '10px 14px 10px 36px', borderRadius: 12, outline: 'none',
                  background: '#fff', border: '1px solid rgba(0,0,0,0.06)',
                  color: '#1e293b', fontSize: '13px',
                  fontFamily: 'var(--font-body)', width: '220px', maxWidth: '100%',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.02)',
                  transition: 'all 0.2s'
                }}
              />
            </div>
            {/* Filter Pills */}
            <div style={{ display: 'flex', background: 'rgba(0,0,0,0.03)', padding: 4, borderRadius: 12, gap: 2 }}>
              {(['all','free','pro','enterprise'] as const).map(f => (
                <button key={f} onClick={() => setFilter(f)} style={{
                  padding: '6px 12px', borderRadius: 9, cursor: 'pointer',
                  fontSize: '11px', fontWeight: 700, border: 'none',
                  background: filter === f ? '#fff' : 'transparent',
                  color: filter === f ? '#1e3a8a' : '#64748b',
                  boxShadow: filter === f ? '0 2px 6px rgba(0,0,0,0.05)' : 'none',
                  transition: 'all 0.2s',
                }}>
                  {f === 'all' ? 'TOUS' : f.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
        </motion.div>

        {loadWarning && (
          <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{
            marginBottom: '16px',
            padding: '10px 14px',
            borderRadius: '10px',
            border: '1px solid rgba(245, 158, 11, 0.35)',
            background: 'rgba(245, 158, 11, 0.12)',
            color: '#854d0e',
            fontSize: '13px',
            fontWeight: 600,
          }}>
            {loadWarning}
          </motion.div>
        )}

        {/* Content Table */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: '#ffffff',
          border: '1px solid rgba(0,0,0,0.05)', borderRadius: '24px', 
            overflowX: 'auto', overflowY: 'hidden', boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
          transform: 'translateZ(10px)'
        }}>
            <div style={{ minWidth: 860 }}>
          {/* Table Head */}
          <div style={{
            display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.2fr 100px 100px 120px 40px',
            padding: '16px 28px', borderBottom: '1px solid rgba(0,0,0,0.03)',
            fontSize: '11px', fontWeight: 800, color: '#1e3a8a', letterSpacing: '0.1em',
            background: 'rgba(0,0,0,0.01)'
          }}>
            <span>UTILISATEUR</span>
            <span>OFFRE</span>
            <span>DERNIÈRE ACTIVITÉ</span>
            <span style={{ textAlign: 'center' }}>CONVOS</span>
            <span style={{ textAlign: 'center' }}>MESSAGES</span>
            <span>INSCRIPTION</span>
            <span></span>
          </div>

            <div style={{ maxHeight: 'calc(100vh - 300px)', overflowY: 'auto', background: '#ffffff' }} className="chat-scroll">
            {loading ? (
              <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>Chargement des dossiers…</div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '60px', textAlign: 'center', color: '#94a3b8' }}>Aucun client trouvé.</div>
            ) : filtered.map((u) => {
              const theme = PLAN_THEME[u.plan] || PLAN_THEME.free;
              return (
                <motion.div
                  key={u.id}
                  variants={fadeUp}
                  whileHover={{ backgroundColor: '#f8fafc' }}
                  onClick={() => router.push(`/admin/users/${u.id}`)}
                  style={{
                    display: 'grid', gridTemplateColumns: '2.5fr 1fr 1.2fr 100px 100px 120px 40px',
                    padding: '16px 28px', alignItems: 'center', cursor: 'pointer',
                    borderBottom: '1px solid rgba(0,0,0,0.02)', transition: 'all 0.2s',
                    background: '#ffffff'
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 40, height: 40, borderRadius: 12, 
                      background: `linear-gradient(135deg, ${theme.text}, #1e293b)`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '13px', fontWeight: 800, color: '#fff', boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                    }}>
                      {u.full_name ? u.full_name.charAt(0).toUpperCase() : 'U'}
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b' }}>{u.full_name || 'Sans nom'}</div>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>{u.email}</div>
                    </div>
                  </div>

                  <div>
                    <span style={{ 
                      padding: '4px 10px', borderRadius: 8, fontSize: '10px', fontWeight: 800,
                      background: theme.bg, color: theme.text, border: `1px solid ${theme.border}`
                    }}>{u.plan.toUpperCase()}</span>
                  </div>

                  <span style={{ fontSize: '13px', color: '#4b5563', fontWeight: 500 }}>{timeAgo(u.last_active)}</span>
                  <span style={{ fontSize: '14px', color: '#1e293b', fontWeight: 700, textAlign: 'center' }}>{u.conversation_count}</span>
                  <span style={{ fontSize: '14px', color: '#1e293b', fontWeight: 700, textAlign: 'center' }}>{u.total_messages}</span>
                  <span style={{ fontSize: '12px', color: '#94a3b8' }}>{new Date(u.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
                  <ChevronRight size={16} color="#cbd5e1" />
                </motion.div>
              );
            })}
          </div>
            </div>
        </motion.div>

      </div>
    </AppShell>
  );
}
