'use client';
import AppShell from '@/components/layout/AppShell';
import { DOMAIN_CONFIG, CONFIDENCE_CONFIG } from '@/lib/api';
import { useDashboard } from '@/hooks/useDashboard';
import { RadialBarChart, RadialBar, ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';

function StatCard({ value, label, sub, color, icon }: { value: string | number; label: string; sub?: string; color: string; icon: string }) {
  return (
    <div style={{
      background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
      border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px',
      padding: '24px', position: 'relative', overflow: 'hidden',
    }}>
      <div style={{
        position: 'absolute', top: 0, right: 0, width: '80px', height: '80px',
        background: `radial-gradient(circle at top right, ${color}18, transparent 70%)`,
      }} />
      <div style={{ fontSize: '24px', marginBottom: '12px' }}>{icon}</div>
      <div style={{ fontFamily: 'var(--font-display)', fontSize: '36px', fontWeight: 400, color, lineHeight: 1 }}>
        {value}
      </div>
      <div style={{ fontSize: '13px', color: 'rgba(240,238,232,0.7)', marginTop: '6px', fontWeight: 500 }}>{label}</div>
      {sub && <div style={{ fontSize: '11px', color: 'rgba(240,238,232,0.35)', marginTop: '4px' }}>{sub}</div>}
    </div>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{
      background: 'rgba(13,17,23,0.95)', backdropFilter: 'blur(16px)',
      border: '1px solid rgba(201,168,76,0.2)', borderRadius: '10px', padding: '10px 14px',
    }}>
      <p style={{ fontSize: '11px', color: 'rgba(240,238,232,0.5)', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '14px', color: '#C9A84C', fontWeight: 600 }}>{payload[0].value} cas</p>
    </div>
  );
};

function DashboardSkeleton() {
  return (
    <div style={{ padding: '32px', overflowY: 'auto', height: '100vh' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: 'var(--white)' }}>Tableau de Bord</h1>
        <p style={{ fontSize: '13px', color: 'rgba(240,238,232,0.4)', marginTop: '4px' }}>Chargement des données...</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
        {[1,2,3,4].map(i => (
          <div key={i} style={{ background: 'rgba(255,255,255,0.04)', borderRadius: '16px', padding: '24px', height: '120px', animation: 'pulseGold 2s ease-in-out infinite', border: '1px solid rgba(255,255,255,0.08)' }} />
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { stats, loading, error } = useDashboard();

  if (loading || !stats) return <AppShell><DashboardSkeleton /></AppShell>;
  if (error) return <AppShell><div style={{ padding: '32px', color: '#EF4444' }}>Erreur: {error}</div></AppShell>;

  const radialData = stats.domain_breakdown.map(d => ({
    name: DOMAIN_CONFIG[d.domain]?.label ?? d.domain,
    value: d.count,
    fill: DOMAIN_CONFIG[d.domain]?.color ?? '#6B7280',
  }));

  return (
    <AppShell>
      <div style={{ padding: '32px', overflowY: 'auto', height: '100vh' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px' }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400, color: 'var(--white)' }}>
            Tableau de Bord
          </h1>
          <p style={{ fontSize: '13px', color: 'rgba(240,238,232,0.4)', marginTop: '4px' }}>
            Analyse des consultations juridiques · Mis à jour en temps réel
          </p>
        </div>

        {/* KPI Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '24px' }}>
          <StatCard value={stats.total_cases}  label="Cas totaux"       sub="Depuis le début"        color="#C9A84C" icon="◈" />
          <StatCard value={stats.cases_today}  label="Aujourd'hui"      sub="Dernières 24h"          color="#6366F1" icon="◉" />
          <StatCard value={stats.escalations} label="Escalades"         sub="Consultation urgente"   color="#EF4444" icon="⚠" />
          <StatCard value={`${Math.round(stats.avg_confidence * 100)}%`} label="Confiance moy." sub="Précision RAG" color="#10B981" icon="◎" />
        </div>

        {/* Charts row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '16px', marginBottom: '24px' }}>

          {/* Domain breakdown */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px',
          }}>
            <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--white)', marginBottom: '20px' }}>Répartition par domaine</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {stats.domain_breakdown.map(d => {
                const cfg = DOMAIN_CONFIG[d.domain] ?? { label: d.domain, emoji: '📄', color: '#6B7280' };
                const pct = stats.total_cases > 0 ? Math.round((d.count / stats.total_cases) * 100) : 0;
                return (
                  <div key={d.domain}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                      <span style={{ fontSize: '12px', color: 'rgba(240,238,232,0.7)' }}>{cfg.emoji} {cfg.label}</span>
                      <span style={{ fontSize: '12px', color: cfg.color, fontWeight: 600 }}>{d.count}</span>
                    </div>
                    <div style={{ height: '4px', background: 'rgba(255,255,255,0.06)', borderRadius: '2px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${pct}%`, background: cfg.color, borderRadius: '2px', transition: 'width 1s ease' }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Timeline chart */}
          <div style={{
            background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
            border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px',
          }}>
            <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--white)', marginBottom: '20px' }}>Activité — 7 derniers jours</h3>
            <ResponsiveContainer width="100%" height={180}>
              <LineChart data={stats.timeline} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.04)" />
                <XAxis dataKey="date" tickFormatter={d => d.slice(8)} tick={{ fontSize: 11, fill: 'rgba(240,238,232,0.35)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'rgba(240,238,232,0.35)' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Line type="monotone" dataKey="count" stroke="#C9A84C" strokeWidth={2} dot={{ fill: '#C9A84C', r: 3 }} activeDot={{ r: 5, fill: '#E8C97A' }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* System status */}
        <div style={{
          background: 'rgba(255,255,255,0.04)', backdropFilter: 'blur(20px)',
          border: '1px solid rgba(255,255,255,0.08)', borderRadius: '16px', padding: '24px',
        }}>
          <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--white)', marginBottom: '16px' }}>État du système</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px' }}>
            {[
              { label: 'Webhook n8n',       status: 'operational', dot: '#10B981' },
              { label: 'Base vectorielle',   status: 'operational', dot: '#10B981' },
              { label: 'Modèle RAG',         status: 'operational', dot: '#10B981' },
              { label: 'Logging Supabase',   status: 'operational', dot: '#10B981' },
            ].map(s => (
              <div key={s.label} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: s.dot, boxShadow: `0 0 8px ${s.dot}` }} />
                <span style={{ fontSize: '12px', color: 'rgba(240,238,232,0.6)' }}>{s.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
