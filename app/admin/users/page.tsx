'use client';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { useRouter } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';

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
  id: string;
  email: string | null;
  full_name: string;
  business_context: string | null;
  phone: string | null;
  city: string | null;
  id_number: string | null;
  profession: string | null;
  preferred_language: 'fr' | 'ar' | null;
  primary_legal_need: string | null;
  role: string;
  plan: string;
  created_at: string;
}

interface ConversationRow {
  user_id: string;
  message_count: number | null;
  updated_at: string;
}

const PLAN_COLORS: Record<string, string> = {
  free:       'rgba(100,116,139,0.18)',
  pro:        'rgba(201,168,76,0.18)',
  enterprise: 'rgba(99,102,241,0.18)',
};
const PLAN_TEXT: Record<string, string> = {
  free:       'rgba(100,116,139,0.85)',
  pro:        '#C9A84C',
  enterprise: 'rgba(165,180,252,0.90)',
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

      const { data: viewData, error: viewError } = await db
        .from('admin_user_stats')
        .select('*')
        .order('last_active', { ascending: false, nullsFirst: false });

      if (!viewError && viewData) {
        setUsers(viewData as UserStat[]);
        setLoading(false);
        return;
      }

      const { data: profileRows, error: profileError } = await db
        .from('profiles')
        .select('id, email, full_name, business_context, phone, city, id_number, profession, preferred_language, primary_legal_need, role, plan, created_at')
        .neq('role', 'admin');

      if (profileError || !profileRows) {
        setUsers([]);
        setLoadWarning('Impossible de charger les utilisateurs. Vérifiez la migration SQL (vue admin_user_stats).');
        setLoading(false);
        return;
      }

      const rows = profileRows as ProfileRow[];

      const userIds = rows.map((row: ProfileRow) => row.id);
      let conversationsByUser: Record<string, { count: number; totalMessages: number; lastActive: string | null }> = {};

      if (userIds.length > 0) {
        const { data: convRows } = await db
          .from('conversations')
          .select('user_id, message_count, updated_at')
          .in('user_id', userIds);

        conversationsByUser = ((convRows ?? []) as ConversationRow[]).reduce((acc, row: ConversationRow) => {
          const userId = row.user_id;
          const prev = acc[userId] ?? { count: 0, totalMessages: 0, lastActive: null as string | null };
          const updatedAt = row.updated_at;

          acc[userId] = {
            count: prev.count + 1,
            totalMessages: prev.totalMessages + (row.message_count ?? 0),
            lastActive: !prev.lastActive || new Date(updatedAt) > new Date(prev.lastActive) ? updatedAt : prev.lastActive,
          };
          return acc;
        }, {} as Record<string, { count: number; totalMessages: number; lastActive: string | null }>);
      }

      const mapped = rows.map((row: ProfileRow): UserStat => {
        const convoStats = conversationsByUser[row.id] ?? { count: 0, totalMessages: 0, lastActive: null };
        return {
          id: row.id,
          email: row.email,
          full_name: row.full_name || '',
          business_context: row.business_context ?? null,
          phone: row.phone ?? null,
          city: row.city ?? null,
          id_number: row.id_number ?? null,
          profession: row.profession ?? null,
          preferred_language: row.preferred_language ?? null,
          primary_legal_need: row.primary_legal_need ?? null,
          role: row.role || 'client',
          plan: row.plan || 'free',
          created_at: row.created_at,
          conversation_count: convoStats.count,
          total_messages: convoStats.totalMessages,
          last_active: convoStats.lastActive,
        };
      });

      mapped.sort((a, b) => {
        if (!a.last_active && !b.last_active) return 0;
        if (!a.last_active) return 1;
        if (!b.last_active) return -1;
        return new Date(b.last_active).getTime() - new Date(a.last_active).getTime();
      });

      setUsers(mapped);
      setLoadWarning('La vue admin_user_stats n\'est pas disponible, affichage via chargement de secours.');
      if (viewError) {
        console.warn('admin_user_stats fallback:', viewError.message);
      }
      setLoading(false);
    };

    loadUsers();
  }, []);

  const filtered = users.filter(u => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || [
      u.full_name,
      u.email,
      u.phone,
      u.city,
      u.preferred_language,
      u.primary_legal_need,
    ].some(v => (v || '').toLowerCase().includes(q));
    const matchFilter = filter === 'all' || u.plan === filter;
    return matchSearch && matchFilter;
  });

  return (
    <AppShell>
      <div className="page-shell">

        {/* Header */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '28px', display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <AnimatedTitle text={t('users.title', 'Utilisateurs')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 400, letterSpacing: '0.04em', marginBottom: '4px' }} />
            <p style={{ fontSize: '12.5px', color: 'rgba(201,168,76,0.55)' }}>
              {t('users.registeredClients', '{{count}} clients enregistrés', { count: users.length })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search */}
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder={t('users.search', 'Rechercher…')}
              className="input-glow"
              style={{
                padding: '8px 14px', borderRadius: '10px', outline: 'none',
                background: 'rgba(22,34,54,0.80)', border: '1px solid rgba(201,168,76,0.20)',
                color: '#e8ecf2', fontSize: '12.5px',
                fontFamily: 'var(--font-body)', width: '180px',
              }}
              onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.50)')}
              onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
            />
            {/* Plan filter */}
            {(['all','free','pro','enterprise'] as const).map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{
                padding: '7px 14px', borderRadius: '8px', cursor: 'pointer',
                fontSize: '12px', fontWeight: 500,
                background: filter === f ? 'rgba(201,168,76,0.18)' : 'rgba(22,34,54,0.60)',
                border: `1px solid ${filter === f ? 'rgba(201,168,76,0.40)' : 'rgba(255,255,255,0.08)'}`,
                color: filter === f ? '#C9A84C' : 'rgba(255,255,255,0.85)',
                transition: 'all 0.15s',
              }}>
                {f === 'all' ? t('documents.filters.all', 'Tous') : f.toUpperCase()}
              </button>
            ))}
          </div>
        </motion.div>

        {loadWarning && (
          <div style={{
            marginBottom: '12px',
            padding: '10px 12px',
            borderRadius: '10px',
            border: '1px solid rgba(201,168,76,0.25)',
            background: 'rgba(201,168,76,0.08)',
            color: '#e8ecf2',
            fontSize: '12px',
          }}>
            {loadWarning}
          </div>
        )}

        {/* Table */}
        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{
          background: 'rgba(22,34,54,0.70)', border: '1px solid rgba(201,168,76,0.12)',
          borderRadius: '16px', backdropFilter: 'blur(20px)', overflow: 'hidden',
        }}>
          {/* Table header */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '2fr 1fr 1fr 80px 80px 90px 60px',
            padding: '10px 20px',
            borderBottom: '1px solid rgba(201,168,76,0.10)',
            fontSize: '10.5px', fontWeight: 600,
            color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em',
          }}>
            <span>{t('users.tableHeaders.user', 'UTILISATEUR')}</span>
            <span>{t('users.tableHeaders.plan', 'PLAN')}</span>
            <span>{t('users.tableHeaders.lastActive', 'DERNIER ACTIF')}</span>
            <span style={{ textAlign: 'center' }}>{t('users.tableHeaders.convos', 'CONVOS')}</span>
            <span style={{ textAlign: 'center' }}>{t('users.tableHeaders.messages', 'MESSAGES')}</span>
            <span>{t('users.tableHeaders.registeredOn', 'INSCRIT LE')}</span>
            <span></span>
          </div>

          {loading && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(201,168,76,0.45)', fontSize: '13px' }}>
              Chargement…
            </div>
          )}

          {!loading && filtered.length === 0 && (
            <div style={{ padding: '40px', textAlign: 'center', color: 'rgba(255,255,255,0.40)', fontSize: '13px' }}>
              Aucun utilisateur trouvé
            </div>
          )}

          {filtered.map((u, i) => (
            <motion.div
              key={u.id}
              variants={fadeUp}
              style={{
                display: 'grid',
                gridTemplateColumns: '2fr 1fr 1fr 80px 80px 90px 60px',
                padding: '12px 20px',
                borderBottom: i < filtered.length - 1 ? '1px solid rgba(201,168,76,0.08)' : 'none',
                alignItems: 'center',
                transition: 'background 0.15s', cursor: 'pointer',
              }}
              onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(212,175,55,0.04)'}
              onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
              onClick={() => router.push(`/admin/users/${u.id}`)}
            >
              {/* Name */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: 'radial-gradient(circle, rgba(201,168,76,0.15), rgba(13,27,62,0.88))',
                  border: '1px solid rgba(201,168,76,0.25)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '11px', fontWeight: 700, color: '#C9A84C',
                }}>
                  {u.full_name ? u.full_name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() : 'U'}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '13px', fontWeight: 500, color: '#e8ecf2', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {u.full_name || '—'}
                  </div>
                  <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {u.email || 'Email non renseigné'}
                  </div>
                  <div style={{ fontSize: '10.5px', color: 'rgba(255,255,255,0.35)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {[
                      u.phone,
                      u.city,
                      u.preferred_language === 'ar' ? 'Arabe' : u.preferred_language === 'fr' ? 'Français' : null,
                      u.primary_legal_need,
                    ].filter(Boolean).join(' • ') || t('users.profileIncomplete', 'Profil incomplet')}
                  </div>
                </div>
              </div>

              {/* Plan */}
              <div>
                <span style={{
                  padding: '3px 9px', borderRadius: '6px', fontSize: '11px', fontWeight: 600,
                  background: PLAN_COLORS[u.plan] || PLAN_COLORS.free,
                  color: PLAN_TEXT[u.plan] || PLAN_TEXT.free,
                }}>
                  {u.plan.toUpperCase()}
                </span>
                {u.role === 'admin' && (
                  <span style={{ marginLeft: '6px', padding: '2px 7px', borderRadius: '5px', fontSize: '10px', fontWeight: 600, background: 'rgba(99,102,241,0.15)', color: 'rgba(165,180,252,0.85)' }}>
                    ADMIN
                  </span>
                )}
              </div>

              {/* Last active */}
              <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.50)' }}>
                {timeAgo(u.last_active)}
              </span>

              {/* Conversations */}
              <span style={{ fontSize: '13px', fontWeight: 500, color: '#e8ecf2', textAlign: 'center' }}>
                {u.conversation_count}
              </span>

              {/* Messages */}
              <span style={{ fontSize: '13px', fontWeight: 500, color: '#e8ecf2', textAlign: 'center' }}>
                {u.total_messages}
              </span>

              {/* Created */}
              <span style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.45)' }}>
                {new Date(u.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: '2-digit' })}
              </span>

              {/* Arrow */}
              <span style={{ fontSize: '14px', color: 'rgba(201,168,76,0.30)', textAlign: 'right' }}>›</span>
            </motion.div>
          ))}
        </motion.div>

      </div>
    </AppShell>
  );
}
