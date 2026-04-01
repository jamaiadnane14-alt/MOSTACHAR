'use client';
import { useState, useEffect } from 'react';

export interface StoragePDF {
  name: string;
  folder: string;
  path: string;
  publicUrl: string;
  size: number | null;
  updatedAt: string | null;
}

export function useStoragePDFs() {
  const [pdfs, setPdfs] = useState<StoragePDF[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function fetchPDFs() {
      try {
        setLoading(true);
        setError(null);

        const res = await fetch('/api/storage/pdfs');
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body.error ?? `HTTP ${res.status}`);
        }

        const data: StoragePDF[] = await res.json();
        if (!cancelled) setPdfs(data);
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load PDFs');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchPDFs();
    return () => { cancelled = true; };
  }, []);

  return { pdfs, loading, error };
}
