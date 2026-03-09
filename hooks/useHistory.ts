'use client';
import { useState, useEffect, useCallback } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { CaseLog, LegalDomain } from '@/lib/types';

const PAGE_SIZE = 20;

export function useHistory() {
  const [cases, setCases] = useState<CaseLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [domainFilter, setDomainFilter] = useState<LegalDomain | 'all'>('all');

  const fetchCases = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const supabase = getSupabase();

      let query = supabase
        .from('case_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

      if (domainFilter !== 'all') {
        query = query.eq('domain', domainFilter);
      }

      const { data, count, error: sbError } = await query;

      if (sbError) throw sbError;

      setCases(data ?? []);
      setTotal(count ?? 0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load history');
    } finally {
      setLoading(false);
    }
  }, [page, domainFilter]);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  // Reset page when filter changes
  const changeDomain = useCallback((d: LegalDomain | 'all') => {
    setDomainFilter(d);
    setPage(0);
  }, []);

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const hasNext = page < totalPages - 1;
  const hasPrev = page > 0;

  return {
    cases,
    loading,
    error,
    total,
    page,
    totalPages,
    hasNext,
    hasPrev,
    domainFilter,
    setDomainFilter: changeDomain,
    nextPage: () => setPage(p => p + 1),
    prevPage: () => setPage(p => Math.max(0, p - 1)),
  };
}
