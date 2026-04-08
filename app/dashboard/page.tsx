'use client';
import { useState, useEffect } from 'react';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG } from '@/lib/api';
import { useDashboard } from '@/hooks/useDashboard';
import { getBrowserClient } from '@/lib/supabase-browser';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';

interface Stats {
  total_users: number;
  users_today: number;
  total_conversations: number;
  total_messages: number;
  avg_messages: number;
  plan_breakdown: { plan: string; count: number }[];
  daily_activity: { date: string; conversations: number; messages: number }[];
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

interface Appointment {
  id: string;
  title: string;
  scheduled_at: string;
  status: string;
  client?: { full_name?: string };
}

function StatCard({ value, label, sub, color, icon }: { value: string | number; label: string; sub?: string; color: string; icon: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
      border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px',
      padding: '24px', position: 'relative', overflow: 'hidden',
      boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
    }}>
      <div style={{
        position: 'absolute', top: 0, right: 0, width: '80px', height: '80px',
        background: `radial-gradient(circle at top right, ${color}14, transparent 70%)`,
      }} />
      <div style={{ fontSize: '24px', marginBottom: '12px' }}>{icon}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 400, color, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: '13px', color: 'rgba(15,23,42,0.65)', marginTop: '6px', fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(15,23,42,0.40)', marginTop: '4px' }}>{sub}</div>}
    </div>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(201,168,76,0.10)',
      borderRadius: '14px', backdropFilter: 'blur(20px)',
      padding: '20px 22px',
    }}>
      <div style={{ fontSize: '10.5px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 600, color: '#0D1B3E', fontFamily: 'var(--font-display)', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(13,27,62,0.45)', marginTop: '5px' }}>{sub}</div>}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(255,255,255,0.95)', backdropFilter: 'blur(16px)',
      border: '1px solid rgba(201,168,76,0.15)', borderRadius: '10px', padding: '10px 14px',
      boxShadow: '0 4px 16px rgba(15,23,42,0.08)',
    }}>
      <p style={{ fontSize: '11px', color: 'rgba(15,23,42,0.50)', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '14px', color: '#c9a84c', fontWeight: 600 }}>{payload[0].value} cas</p>
    </div>
  );
};

const PLAN_COLOR: Record<string, string> = {
  free: '#64748B',
  pro: '#C9A84C',
  enterprise: '#818CF8',
};

export default function DashboardPage() {
  const { stats: caseStats, loading: caseLoading } = useDashboard();
  const [analyticsStats, setAnalyticsStats] = useState<Stats | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(true);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);

  // Load analytics stats
  useEffect(() => {
    const db = getBrowserClient();
    Promise.all([
      db.from('admin_user_stats').select('id, plan, created_at'),
      db.from('conversations').select('id, message_count, created_at').order('created_at', { ascending: false }).limit(1000),
    ]).then(([{ data: users }, { data: convos }]) => {
      const u = (users ?? []) as AdminUserStatRow[];
      const c = (convos ?? []) as ConversationMetricRow[];

      const today = new Date().toISOString().slice(0, 10);
      const usersToday = u.filter((x: AdminUserStatRow) => x.created_at.slice(0, 10) === today).length;

      const planCount: Record<string, number> = {};
      u.forEach((x: AdminUserStatRow) => { planCount[x.plan] = (planCount[x.plan] || 0) + 1; });

      const totalMsgs = c.reduce((s, x: ConversationMetricRow) => s + (x.message_count || 0), 0);
      const avgMsgs = c.length > 0 ? Math.round(totalMsgs / c.length) : 0;

      const days: Record<string, { conversations: number; messages: number }> = {};
      for (let i = 6; i >= 0; i--) {
        const d = new Date(); d.setDate(d.getDate() - i);
        days[d.toISOString().slice(0, 10)] = { conversations: 0, messages: 0 };
      }
      c.forEach((x: ConversationMetricRow) => {
        const d = x.created_at.slice(0, 10);
        if (days[d]) {
          days[d].conversations += 1;
          days[d].messages += x.message_count || 0;
        }
      });

      setAnalyticsStats({
        total_users: u.length,
        users_today: usersToday,
        total_conversations: c.length,
        total_messages: totalMsgs,
        avg_messages: avgMsgs,
        plan_breakdown: Object.entries(planCount).map(([plan, count]) => ({ plan, count })),
        daily_activity: Object.entries(days).map(([date, v]) => ({ date, ...v })),
      });
      setAnalyticsLoading(false);
    });
  }, []);

  // Load today's appointments
  useEffect(() => {
    const db = getBrowserClient();
    const today = new Date().toISOString().slice(0, 10);
    const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);

    db.from('client_appointments')
      .select('id, title, scheduled_at, status')
      .gte('scheduled_at', `${today}T00:00:00`)
      .lt('scheduled_at', `${tomorrow}T00:00:00`)
      .order('scheduled_at', { ascending: true })
      .then((result: { data: Appointment[] | null; error: unknown | null }) => {
        const { data, error } = result;
        if (!error && data) {
          setAppointments(data);
        }
        setAppointmentsLoading(false);
      });
  }, []);

  const loading = caseLoading || analyticsLoading || appointmentsLoading;

  if (loading) {
    return (
      <AppShell>
        <div style={{ padding: '32px', overflowY: 'auto', height: '100vh' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: '#0D1B3E' }}>Tableau de Bord</h1>
          <p style={{ fontSize: '13px', color: 'rgba(15,23,42,0.45)', marginTop: '4px' }}>Chargement des données...</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '24px' }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ background: 'rgba(255,255,255,0.60)', borderRadius: '16px', padding: '24px', height: '120px', animation: 'pulseGold 2s ease-in-out infinite', border: '1px solid rgba(15,23,42,0.06)' }} />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  const maxConvos = Math.max(...(analyticsStats?.daily_activity.map(d => d.conversations) ?? [1]), 1);

  return (
    <AppShell>
      <div className="page-shell" style={{ paddingBottom: '32px' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: '#0D1B3E' }}>
            Tableau de Bord
          </h1>
          <p style={{ fontSize: '13px', color: 'rgba(15,23,42,0.45)', marginTop: '4px' }}>
            Vue d'ensemble complète · Analyse et rendez-vous d'aujourd'hui
          </p>
        </div>

        {/* ── LEGAL CASES SECTION ── */}
        <div style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0D1B3E', marginBottom: '16px', letterSpacing: '0.02em' }}>Consultations juridiques</h2>
          <div className="dash-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
            {caseStats && (
              <>
                <StatCard value={caseStats.total_cases} label="Cas totaux" sub="Depuis le début" color="#c9a84c" icon="◈" />
                <StatCard value={caseStats.cases_today} label="Aujourd'hui" sub="Dernières 24h" color="#F97316" icon="◉" />
                <StatCard value={caseStats.escalations} label="Escalades" sub="Consultation urgente" color="#EF4444" icon="⚠" />
                <StatCard value={`${Math.round(caseStats.avg_confidence * 100)}%`} label="Confiance moy." sub="Précision RAG" color="#10B981" icon="◎" />
              </>
            )}
          </div>

          {/* Domains + Timeline */}
          <div className="dash-charts-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '16px' }}>
            <div style={{
              background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px', padding: '24px',
              boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#0D1B3E', marginBottom: '20px' }}>Répartition par domaine</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {caseStats?.domain_breakdown.map(d => {
                  const cfg = DOMAIN_CONFIG[d.domain] ?? { label: d.domain, emoji: '📄', color: '#6B7280' };
                  const pct = caseStats.total_cases > 0 ? Math.round((d.count / caseStats.total_cases) * 100) : 0;
                  return (
                    <div key={d.domain}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '12px', color: 'rgba(15,23,42,0.65)' }}>{cfg.emoji} {cfg.label}</span>
                        <span style={{ fontSize: '12px', color: cfg.color, fontWeight: 600 }}>{d.count}</span>
                      </div>
                      <div style={{ height: '4px', background: 'rgba(15,23,42,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, background: cfg.color, borderRadius: '2px', transition: 'width 1s ease' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={{
              background: 'rgba(255,255,255,0.70)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(15,23,42,0.08)', borderRadius: '16px', padding: '24px',
              boxShadow: '0 2px 12px rgba(15,23,42,0.04)',
            }}>
              <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#0D1B3E', marginBottom: '20px' }}>Activité — 7 derniers jours</h3>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={caseStats?.timeline} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(15,23,42,0.06)" />
                  <XAxis dataKey="date" tickFormatter={d => d.slice(8)} tick={{ fontSize: 11, fill: 'rgba(15,23,42,0.40)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'rgba(15,23,42,0.40)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="count" stroke="#c9a84c" strokeWidth={2} dot={{ fill: '#c9a84c', r: 3 }} activeDot={{ r: 5, fill: '#e4cf8e' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* ── PLATFORM ANALYTICS SECTION ── */}
        <div style={{ marginBottom: '28px' }}>
          <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0D1B3E', marginBottom: '16px', letterSpacing: '0.02em' }}>Analyse de la plateforme</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '14px', marginBottom: '20px' }}>
            {analyticsStats && (
              <>
                <KpiCard label="UTILISATEURS TOTAL" value={analyticsStats.total_users} sub={`+${analyticsStats.users_today} aujourd'hui`} />
                <KpiCard label="CONVERSATIONS" value={analyticsStats.total_conversations} />
                <KpiCard label="MESSAGES TOTAL" value={analyticsStats.total_messages} />
                <KpiCard label="MOY. MSG / CONVO" value={analyticsStats.avg_messages} />
              </>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '14px' }}>
            {/* Activity chart */}
            <div style={{
              background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(201,168,76,0.10)',
              borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '22px 24px',
            }}>
              <div style={{ fontSize: '11px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                ACTIVITÉ — 7 DERNIERS JOURS
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '100px' }}>
                {analyticsStats?.daily_activity.map(d => (
                  <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <div
                      title={`${d.conversations} conversations`}
                      style={{
                        width: '100%',
                        height: `${Math.max((d.conversations / maxConvos) * 80, 4)}px`,
                        background: d.conversations > 0
                          ? 'linear-gradient(180deg, rgba(201,168,76,0.75), rgba(201,168,76,0.30))'
                          : 'rgba(201,168,76,0.06)',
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
              background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(201,168,76,0.10)',
              borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '22px 24px',
            }}>
              <div style={{ fontSize: '11px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                RÉPARTITION PAR PLAN
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {analyticsStats?.plan_breakdown.map(({ plan, count }) => {
                  const pct = analyticsStats.total_users > 0 ? Math.round((count / analyticsStats.total_users) * 100) : 0;
                  return (
                    <div key={plan}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '12px', color: PLAN_COLOR[plan] || '#C9A84C', fontWeight: 500 }}>{plan.toUpperCase()}</span>
                        <span style={{ fontSize: '12px', color: 'rgba(13,27,62,0.50)' }}>{count} ({pct}%)</span>
                      </div>
                      <div style={{ height: '5px', borderRadius: '3px', background: 'rgba(201,168,76,0.06)', overflow: 'hidden' }}>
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
              </div>
            </div>
          </div>
        </div>

        {/* ── TODAY'S APPOINTMENTS SECTION ── */}
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#0D1B3E', marginBottom: '16px', letterSpacing: '0.02em' }}>📅 Rendez-vous d'aujourd'hui</h2>
          <div style={{
            background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(201,168,76,0.10)',
            borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '20px 24px',
          }}>
            {appointments.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'rgba(13,27,62,0.45)', textAlign: 'center', padding: '20px' }}>
                Aucun rendez-vous prévu pour aujourd'hui
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {appointments.map((appt, idx) => {
                  const time = new Date(appt.scheduled_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                  const statusColor = appt.status === 'confirmed' ? '#10B981' : appt.status === 'cancelled' ? '#EF4444' : '#F97316';
                  const statusLabel = appt.status === 'confirmed' ? 'Confirmé' : appt.status === 'cancelled' ? 'Annulé' : 'En attente';
                  return (
                    <div
                      key={appt.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '12px 14px', borderRadius: '10px', background: 'rgba(201,168,76,0.04)',
                        border: '1px solid rgba(201,168,76,0.12)',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1 }}>
                        <div style={{ fontSize: '20px' }}>🕐</div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 500, color: '#0D1B3E' }}>{time} — {appt.title}</div>
                          <div style={{ fontSize: '11px', color: 'rgba(13,27,62,0.50)' }}>Client</div>
                        </div>
                      </div>
                      <span style={{
                        fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '6px',
                        background: `${statusColor}14`, color: statusColor,
                      }}>
                        {statusLabel}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
