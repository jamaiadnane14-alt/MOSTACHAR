'use client';
import { useState, useEffect } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { DashboardStats, LegalDomain } from '@/lib/types';

const CONFIDENCE_MAP: Record<string, number> = {
  high: 1,
  medium: 0.7,
  low: 0.4,
  uncertain: 0.2,
};

export function useDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchStats() {
      try {
        setLoading(true);
        setError(null);

        const supabase = getSupabase();

        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        // Run all queries in parallel
        const [
          totalRes,
          todayRes,
          escalationRes,
          allCasesRes,
        ] = await Promise.all([
          // Total cases
          supabase
            .from('case_logs')
            .select('*', { count: 'exact', head: true }),
          // Cases today
          supabase
            .from('case_logs')
            .select('*', { count: 'exact', head: true })
            .gte('created_at', todayStart.toISOString()),
          // Escalations
          supabase
            .from('case_logs')
            .select('*', { count: 'exact', head: true })
            .eq('escalation_flag', true),
          // All cases for aggregation (domain, confidence, timeline)
          supabase
            .from('case_logs')
            .select('domain, confidence, created_at')
            .order('created_at', { ascending: false }),
        ]);

        if (cancelled) return;

        const totalCases = totalRes.count ?? 0;
        const casesToday = todayRes.count ?? 0;
        const escalations = escalationRes.count ?? 0;
        const allCases = allCasesRes.data ?? [];

        // Domain breakdown
        const domainCounts: Record<string, number> = {};
        let confidenceSum = 0;
        let confidenceCount = 0;

        for (const c of allCases) {
          domainCounts[c.domain] = (domainCounts[c.domain] || 0) + 1;
          if (c.confidence && CONFIDENCE_MAP[c.confidence] !== undefined) {
            confidenceSum += CONFIDENCE_MAP[c.confidence];
            confidenceCount++;
          }
        }

        const domainBreakdown = Object.entries(domainCounts)
          .map(([domain, count]) => ({ domain: domain as LegalDomain, count }))
          .sort((a, b) => b.count - a.count);

        const avgConfidence = confidenceCount > 0 ? confidenceSum / confidenceCount : 0;
        const topDomain = domainBreakdown[0]?.domain ?? 'other';

        // Timeline — last 7 days
        const timeline: { date: string; count: number }[] = [];
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const dateStr = d.toISOString().slice(0, 10);
          const count = allCases.filter(
            c => c.created_at?.slice(0, 10) === dateStr
          ).length;
          timeline.push({ date: dateStr, count });
        }

        setStats({
          total_cases: totalCases,
          cases_today: casesToday,
          escalations,
          avg_confidence: avgConfidence,
          top_domain: topDomain,
          domain_breakdown: domainBreakdown,
          timeline,
          recent_cases: [],
        });
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load dashboard');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchStats();
    return () => { cancelled = true; };
  }, []);

  return { stats, loading, error };
}
