'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG } from '@/lib/api';
import { useDashboard } from '@/hooks/useDashboard';
import { getBrowserClient } from '@/lib/supabase-browser';
import { LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer } from 'recharts';
import { motion } from 'framer-motion';
import { AnimatedCard } from '@/components/ui/AnimatedCard';
import { AnimatedCounter } from '@/components/ui/AnimatedCounter';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';
import { staggerContainer, fadeUp } from '@/lib/animations';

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

interface CustomTooltipPayloadItem {
  value: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
}

function StatCard({ value, label, sub, color, icon }: { value: string | number; label: string; sub?: string; color: string; icon: string }) {
  const isNumber = typeof value === 'number';
  const displayValue = typeof value === 'string' && value.endsWith('%') ? parseInt(value.slice(0, -1)) : value;

  return (
    <AnimatedCard style={{ padding: '24px' }}>
      <div style={{
        position: 'absolute', top: 0, right: 0, width: '80px', height: '80px',
        background: `radial-gradient(circle at top right, ${color}35, transparent 70%)`,
      }} />
      <div style={{ fontSize: '24px', marginBottom: '12px' }} className="animate-bob">{icon}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 400, color, lineHeight: 1 }} className="pulseGlow">
        {isNumber || (typeof value === 'string' && value.endsWith('%')) ? (
          <AnimatedCounter target={displayValue as number} suffix={typeof value === 'string' && value.endsWith('%') ? '%' : ''} />
        ) : (
          value
        )}
      </div>
      <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.65)', marginTop: '6px', fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.40)', marginTop: '4px' }}>{sub}</div>}
    </AnimatedCard>
  );
}

function KpiCard({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div style={{
      background: 'rgba(22,34,54,0.80)', border: '1px solid rgba(201,168,76,0.15)',
      borderRadius: '14px', backdropFilter: 'blur(20px)',
      padding: '20px 22px', position: 'relative', overflow: 'hidden'
    }} className="card-glow">
      <div style={{ fontSize: '10.5px', color: 'rgba(212,175,55,0.7)', letterSpacing: '0.08em', marginBottom: '8px' }}>{label}</div>
      <div style={{ fontSize: '28px', fontWeight: 600, color: '#e8ecf2', fontFamily: 'var(--font-display)', lineHeight: 1 }}>
        {typeof value === 'number' ? <AnimatedCounter target={value} /> : value}
      </div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', marginTop: '5px' }}>{sub}</div>}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(22,34,54,0.95)', backdropFilter: 'blur(16px)',
      border: '1px solid rgba(201,168,76,0.20)', borderRadius: '10px', padding: '10px 14px',
      boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
    }}>
      <p style={{ fontSize: '11px', color: 'rgba(255,255,255,0.50)', marginBottom: '4px' }}>{label}</p>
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
  const { t } = useTranslation();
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
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: '#e8ecf2' }}>{t('dashboard.title', 'Tableau de Bord')}</h1>
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>Chargement des données...</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginTop: '24px' }}>
            {[1, 2, 3, 4].map(i => (
              <div key={i} style={{ background: 'rgba(22,34,54,0.60)', borderRadius: '16px', padding: '24px', height: '120px', animation: 'pulseGlow 2s ease-in-out infinite', border: '1px solid rgba(201,168,76,0.08)' }} />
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
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '32px' }}>
          <AnimatedTitle text={t('dashboard.title', 'Tableau de Bord')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '32px', fontWeight: 400 }} />
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>
            {t('dashboard.subtitle', "Vue d'ensemble complète · Analyse et rendez-vous d'aujourd'hui")}
          </p>
        </motion.div>

        {/* ── LEGAL CASES SECTION ── */}
        <div style={{ marginBottom: '28px' }}>
          <motion.h2 variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} style={{ fontSize: '16px', fontWeight: 500, color: '#f0f4f8', marginBottom: '16px', letterSpacing: '0.02em' }}>{t('dashboard.legalConsultations', 'Consultations juridiques')}</motion.h2>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }} className="dash-kpi-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
            {caseStats && (
              <>
                <StatCard value={caseStats.total_cases} label={t('dashboard.totalCases', 'Cas totaux')} sub={t('dashboard.sinceBeginning', 'Depuis le début')} color="#D4AF37" icon="◈" />
                <StatCard value={caseStats.cases_today} label={t('dashboard.today', "Aujourd'hui")} sub={t('dashboard.last24h', 'Dernières 24h')} color="#F97316" icon="◉" />
                <StatCard value={caseStats.escalations} label={t('dashboard.escalations', 'Escalades')} sub={t('dashboard.urgentConsultation', 'Consultation urgente')} color="#EF4444" icon="⚠" />
                <StatCard value={`${Math.round(caseStats.avg_confidence * 100)}%`} label={t('dashboard.avgConfidence', 'Confiance moy.')} sub={t('dashboard.ragPrecision', 'Précision RAG')} color="#10B981" icon="◎" />
              </>
            )}
          </motion.div>

          {/* Domains + Timeline */}
          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }} className="dash-charts-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr', gap: '16px' }}>
            <AnimatedCard delayOverride={0} style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#f0f4f8', marginBottom: '20px' }}>{t('dashboard.domainDistribution', 'Répartition par domaine')}</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {caseStats?.domain_breakdown.map(d => {
                  const cfg = DOMAIN_CONFIG[d.domain] ?? { label: d.domain, emoji: '📄', color: '#6B7280' };
                  const pct = caseStats.total_cases > 0 ? Math.round((d.count / caseStats.total_cases) * 100) : 0;
                  return (
                    <div key={d.domain}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.65)' }}>{cfg.emoji} {cfg.label}</span>
                        <span style={{ fontSize: '12px', color: cfg.color, fontWeight: 600 }}>{d.count}</span>
                      </div>
                      <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                        <motion.div initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.2 }} style={{ height: '100%', background: cfg.color, borderRadius: '2px' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </AnimatedCard>

            <AnimatedCard delayOverride={1} style={{ padding: '24px' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 500, color: '#f0f4f8', marginBottom: '20px' }}>{t('dashboard.activityLast7Days', 'Activité — 7 derniers jours')}</h3>
              <ResponsiveContainer width="100%" height={180}>
                <LineChart data={caseStats?.timeline} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" tickFormatter={d => d.slice(8)} tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.40)' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: 'rgba(255,255,255,0.40)' }} axisLine={false} tickLine={false} />
                  <Tooltip content={<CustomTooltip />} />
                  <Line type="monotone" dataKey="count" stroke="#D4AF37" strokeWidth={2} dot={{ fill: '#D4AF37', r: 3 }} activeDot={{ r: 5, fill: '#f5d060' }} />
                </LineChart>
              </ResponsiveContainer>
            </AnimatedCard>
          </motion.div>
        </div>

        {/* ── PLATFORM ANALYTICS SECTION ── */}
        <div style={{ marginBottom: '28px' }}>
          <motion.h2 variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }} style={{ fontSize: '16px', fontWeight: 500, color: '#f0f4f8', marginBottom: '16px', letterSpacing: '0.02em' }}>{t('dashboard.platformAnalysis', 'Analyse de la plateforme')}</motion.h2>
          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }} style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '14px', marginBottom: '20px' }}>
            {analyticsStats && (
              <>
                <KpiCard label={t('dashboard.totalUsers', 'UTILISATEURS TOTAL')} value={analyticsStats.total_users} sub={`+${analyticsStats.users_today} ${t('dashboard.today', "aujourd'hui")}`} />
                <KpiCard label={t('dashboard.conversations', 'CONVERSATIONS')} value={analyticsStats.total_conversations} />
                <KpiCard label={t('dashboard.totalMessages', 'MESSAGES TOTAL')} value={analyticsStats.total_messages} />
                <KpiCard label={t('dashboard.avgMsgPerConvo', 'MOY. MSG / CONVO')} value={analyticsStats.avg_messages} />
              </>
            )}
          </motion.div>

          <motion.div variants={staggerContainer} initial="hidden" whileInView="visible" viewport={{ once: true }} style={{ display: 'grid', gridTemplateColumns: '1.6fr 1fr', gap: '14px' }}>
            {/* Activity chart */}
            <AnimatedCard delayOverride={0} style={{ padding: '22px 24px' }}>
              <div style={{ fontSize: '11px', color: 'rgba(212,175,55,0.7)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                {t('dashboard.activityLast7Days', 'Activité — 7 derniers jours').toUpperCase()}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '8px', height: '100px' }}>
                {analyticsStats?.daily_activity.map((d, idx) => (
                  <div key={d.date} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
                    <motion.div
                      title={`${d.conversations} conversations`}
                      initial={{ height: 4 }}
                      whileInView={{ height: Math.max((d.conversations / maxConvos) * 80, 4) }}
                      viewport={{ once: true }}
                      transition={{ delay: 0.1 * idx, duration: 0.5 }}
                      style={{
                        width: '100%',
                        background: d.conversations > 0
                          ? 'linear-gradient(180deg, rgba(212,175,55,0.75), rgba(212,175,55,0.30))'
                          : 'rgba(212,175,55,0.1)',
                        borderRadius: '4px 4px 2px 2px',
                      }}
                    />
                    <span style={{ fontSize: '9px', color: 'rgba(255,255,255,0.40)' }}>
                      {new Date(d.date).toLocaleDateString('fr-FR', { weekday: 'short' }).slice(0, 2)}
                    </span>
                  </div>
                ))}
              </div>
            </AnimatedCard>

            {/* Plan breakdown */}
            <AnimatedCard delayOverride={1} style={{ padding: '22px 24px' }}>
              <div style={{ fontSize: '11px', color: 'rgba(212,175,55,0.7)', letterSpacing: '0.08em', marginBottom: '18px' }}>
                {t('dashboard.planDistribution', 'RÉPARTITION PAR PLAN')}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {analyticsStats?.plan_breakdown.map(({ plan, count }, idx) => {
                  const pct = analyticsStats.total_users > 0 ? Math.round((count / analyticsStats.total_users) * 100) : 0;
                  return (
                    <div key={plan}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                        <span style={{ fontSize: '12px', color: PLAN_COLOR[plan] || '#D4AF37', fontWeight: 500 }}>{plan.toUpperCase()}</span>
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.50)' }}>{count} ({pct}%)</span>
                      </div>
                      <div style={{ height: '5px', borderRadius: '3px', background: 'rgba(212,175,55,0.1)', overflow: 'hidden' }}>
                        <motion.div initial={{ width: 0 }} whileInView={{ width: `${pct}%` }} viewport={{ once: true }} transition={{ delay: 0.1 * idx, duration: 0.5 }} style={{
                          height: '100%', borderRadius: '3px',
                          background: PLAN_COLOR[plan] || '#D4AF37',
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </AnimatedCard>
          </motion.div>
        </div>

        {/* ── TODAY'S APPOINTMENTS SECTION ── */}
        <div>
          <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#e8ecf2', marginBottom: '16px', letterSpacing: '0.02em' }}>📅 {t('dashboard.todaysAppointments', "Rendez-vous d'aujourd'hui")}</h2>
          <div style={{
            background: 'rgba(22,34,54,0.80)', border: '1px solid rgba(201,168,76,0.12)',
            borderRadius: '14px', backdropFilter: 'blur(20px)', padding: '20px 24px',
          }}>
            {appointments.length === 0 ? (
              <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', textAlign: 'center', padding: '20px' }}>
                {t('dashboard.noAppointments', "Aucun rendez-vous prévu pour aujourd'hui")}
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {appointments.map((appt) => {
                  const time = new Date(appt.scheduled_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
                  const statusColor = appt.status === 'confirmed' ? '#10B981' : appt.status === 'cancelled' ? '#EF4444' : '#F97316';
                  const statusLabel = appt.status === 'confirmed' ? 'Confirmé' : appt.status === 'cancelled' ? 'Annulé' : t('dashboard.pending', 'En attente');
                  return (
                    <div
                      key={appt.id}
                      style={{
                        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                        padding: '12px 14px', borderRadius: '10px', background: 'rgba(201,168,76,0.06)',
                        border: '1px solid rgba(201,168,76,0.15)',
                      }}
                    >
                      <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flex: 1 }}>
                        <div style={{ fontSize: '20px' }}>🕐</div>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 500, color: '#e8ecf2' }}>{time} — {appt.title}</div>
                          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.50)' }}>Client</div>
                        </div>
                      </div>
                      <span style={{
                        fontSize: '11px', fontWeight: 600, padding: '4px 10px', borderRadius: '6px',
                        background: `${statusColor}20`, color: statusColor,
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
