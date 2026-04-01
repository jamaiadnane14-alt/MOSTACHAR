'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';

interface Stats {
  total_users:         number;
  users_today:         number;
  total_conversations: number;
  total_messages:      number;
  avg_messages:        number;
  plan_breakdown:      { plan: string; count: number }[];
  daily_activity:      { date: string; conversations: number; messages: number }[];
}

interface AdminUserStatRow {
  id: string;
  plan: string;
  created_at: string;
}

interface ConversationMetricRow {
  id: string;
  message_count: number | null;
  created_at: string;
}

function KpiCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.10)',
      borderRadius: '14px', backdropFilter: 'blur(20px)',
      padding: '20px 22px',
    }}>
      <div style={{ fontSize: '10.5px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 600, color: '#0D1B3E', fontFamily: 'var(--font-display)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(13,27,62,0.45)', marginTop: '5px' }}>{sub}</div>}
    </div>
  );
}

const PLAN_COLOR: Record<string, string> = {
  free:       '#64748B',
  pro:        '#C9A84C',
  enterprise: '#818CF8',
};

export default function AdminAnalyticsPage() {
  const [stats,   setStats]   = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const db = getBrowserClient();
    Promise.all([
      db.from('admin_user_stats').select('id, plan, created_at'),
      db.from('conversations').select('id, message_count, created_at').order('created_at', { ascending: false }).limit(1000),
    ]).then(([{ data: users }, { data: convos }]) => {
      const u = (users ?? []) as AdminUserStatRow[];
      const c = (convos ?? []) as ConversationMetricRow[];

      const today     = new Date().toISOString().slice(0, 10);
      const usersToday = u.filter((x: AdminUserStatRow) => x.created_at.slice(0, 10) === today).length;

      const planCount: Record<string, number> = {};
      u.forEach((x: AdminUserStatRow) => { planCount[x.plan] = (planCount[x.plan] || 0) + 1; });

      const totalMsgs   = c.reduce((s, x: ConversationMetricRow) => s + (x.message_count || 0), 0);
      const avgMsgs     = c.length > 0 ? Math.round(totalMsgs / c.length) : 0;

      // Daily activity — last 7 days
      const days: Record<string, { conversations: number; messages: number }> = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        days[d.toISOString().slice(0, 10)] = { conversations: 0, messages: 0 };
      }
      c.forEach((x: ConversationMetricRow) => {
        const d = x.created_at.slice(0, 10);
        if (days[d]) {
          days[d].conversations += 1;
          days[d].messages      += x.message_count || 0;
        }
      });

      setStats({
        total_users:         u.length,
        users_today:         usersToday,
        total_conversations: c.length,
        total_messages:      totalMsgs,
        avg_messages:        avgMsgs,
        plan_breakdown:      Object.entries(planCount).map(([plan, count]) => ({ plan, count })),
        daily_activity:      Object.entries(days).map(([date, v]) => ({ date, ...v })),
      });
      setLoading(false);
    });
  }, []);

  const maxConvos = Math.max(...(stats?.daily_activity.map(d => d.conversations) ?? [1]), 1);

  return (
    <AppShell>
      <div className="page-shell">

        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '24px', fontWeight: 400, color: '#0D1B3E', letterSpacing: '0.04em', marginBottom: '4px' }}>
            Analytiques
          </h1>
          <p style={{ fontSize: '12.5px', color: 'rgba(201,168,76,0.55)' }}>Vue d'ensemble de la plateforme</p>
        </div>

        {loading ? (
          <div style={{ padding: '60px', textAlign: 'center', color: 'rgba(201,168,76,0.45)', fontSize: '13px' }}>Chargement…</div>
        ) : stats ? (
          <>
            {/* KPI row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '14px', marginBottom: '20px' }}>
              <KpiCard label="UTILISATEURS TOTAL"     value={stats.total_users}         sub={`+${stats.users_today} aujourd'hui`} />
              <KpiCard label="CONVERSATIONS"          value={stats.total_conversations}  />
              <KpiCard label="MESSAGES TOTAL"         value={stats.total_messages}       />
              <KpiCard label="MOY. MSG / CONVO"       value={stats.avg_messages}         />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '14px' }}>

              {/* Activity chart */}
              <div style={{
                background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.10)',
                borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '22px 24px',
              }}>
                <div style={{ fontSize: '11px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                  ACTIVITÉ — 7 DERNIERS JOURS
                </div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '100px' }}>
                  {stats.daily_activity.map(d => (
                    <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                      <div
                        title={`${d.conversations} conversations`}
                        style={{
                          width: '100%',
                          height: `${Math.max((d.conversations / maxConvos) * 80, 4)}px`,
                          background: d.conversations > 0
                            ? 'linear-gradient(180deg, rgba(201,168,76,0.75), rgba(201,168,76,0.30))'
                            : 'rgba(37,99,235,0.06)',
                          borderRadius: '4px 4px 2px 2px',
                          transition: 'height 0.3s ease',
                        }}
                      />
                      <span style={{ fontSize: '9px', color: 'rgba(13,27,62,0.40)' }}>
                        {new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Plan breakdown */}
              <div style={{
                background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.10)',
                borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '22px 24px',
              }}>
                <div style={{ fontSize: '11px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                  RÉPARTITION PAR PLAN
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {stats.plan_breakdown.map(({ plan, count }) => {
                    const pct = stats.total_users > 0 ? Math.round((count / stats.total_users) * 100) : 0;
                    return (
                      <div key={plan}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                          <span style={{ fontSize: '12px', color: PLAN_COLOR[plan] || '#C9A84C', fontWeight: 500 }}>{plan.toUpperCase()}</span>
                          <span style={{ fontSize: '12px', color: 'rgba(13,27,62,0.50)' }}>{count} ({pct}%)</span>
                        </div>
                        <div style={{ height: '5px', borderRadius: '3px', background: 'rgba(37,99,235,0.06)', overflow: 'hidden' }}>
                          <div style={{
                            height: '100%', borderRadius: '3px',
                            width: `${pct}%`,
                            background: PLAN_COLOR[plan] || '#C9A84C',
                            transition: 'width 0.5s ease',
                          }} />
                        </div>
                      </div>
                    );
                  })}
                  {stats.plan_breakdown.length === 0 && (
                    <p style={{ fontSize: '12.5px', color: 'rgba(13,27,62,0.40)' }}>Aucune donnée</p>
                  )}
                </div>
              </div>

            </div>
          </>
        ) : null}

      </div>
    </AppShell>
  );
}
