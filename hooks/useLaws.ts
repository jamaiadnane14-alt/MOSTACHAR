'use client';
import { useState, useEffect } from 'react';
import { getSupabase } from '@/lib/supabase';
import type { LawSource, LegalDomain } from '@/lib/types';

export function useLaws() {
  const [laws, setLaws] = useState<LawSource[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchLaws() {
      try {
        setLoading(true);
        setError(null);

        const supabase = getSupabase();

        const { data, error: sbError } = await supabase
          .from('legal_chunks')
          .select('law_name, domain, language, source_url, created_at');

        if (sbError) throw sbError;
        if (cancelled) return;

        // Group by law_name in JavaScript
        const grouped: Record<string, LawSource> = {};
        for (const row of data ?? []) {
          const key = row.law_name;
          if (!grouped[key]) {
            grouped[key] = {
              law_name: row.law_name,
              domain: row.domain as LegalDomain,
              language: row.language,
              chunk_count: 0,
              source_url: row.source_url || '',
              last_updated: row.created_at,
            };
          }
          grouped[key].chunk_count++;
          if (row.created_at > grouped[key].last_updated) {
            grouped[key].last_updated = row.created_at;
          }
        }

        const result = Object.values(grouped).sort(
          (a, b) => b.chunk_count - a.chunk_count
        );

        setLaws(result);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load laws');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchLaws();
    return () => { cancelled = true; };
  }, []);

  return { laws, loading, error };
}
