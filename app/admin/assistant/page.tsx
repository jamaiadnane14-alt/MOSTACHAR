'use client';

import { useState } from 'react';
import AppShell from '@/components/layout/AppShell';

const QUICK_PROMPTS = [
  'Quels utilisateurs ont besoin d\'un suivi urgent aujourd\'hui ?',
  'Donne-moi les 5 risques clients les plus prioritaires.',
  'Propose un plan d\'appointments pour les dossiers en attente.',
  'Quels dossiers doivent passer en case_status="in_review" ?',
  'Fais un résumé business (activité, charge, signaux) de la semaine.',
];

export default function AssistantPage() {
  const [query, setQuery] = useState('');
  const [response, setResponse] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAsk = async () => {
    const cleanedQuery = query.trim();
    if (!cleanedQuery || loading) return;

    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: cleanedQuery }),
      });

      const data = (await res.json()) as { response?: string; error?: string };

      if (!res.ok) {
        throw new Error(data.error || 'Le service assistant est indisponible.');
      }

      if (typeof data.response !== 'string') {
        throw new Error('Réponse assistant invalide.');
      }

      setResponse(data.response);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppShell>
      <div className="page-shell">
        <div style={{ marginBottom: '24px' }}>
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: '24px',
              fontWeight: 400,
              color: '#0D1B3E',
              letterSpacing: '0.04em',
              marginBottom: '4px',
            }}
          >
            Assistant interne
          </h1>
          <p style={{ fontSize: '12.5px', color: 'rgba(201,168,76,0.55)' }}>
            Analyse des utilisateurs, conversations, cas et risques opérationnels.
          </p>
        </div>

        <div
          style={{
            background: 'rgba(255,255,255,0.82)',
            border: '1px solid rgba(37,99,235,0.10)',
            borderRadius: '16px',
            backdropFilter: 'blur(20px)',
            padding: '16px',
            display: 'grid',
            gap: '12px',
          }}
        >
          <textarea
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Posez une question interne..."
            style={{
              width: '100%',
              minHeight: '120px',
              resize: 'vertical',
              borderRadius: '10px',
              border: '1px solid rgba(201,168,76,0.25)',
              background: 'rgba(37,99,235,0.03)',
              padding: '12px',
              color: '#0D1B3E',
              fontFamily: 'var(--font-body)',
              fontSize: '13.5px',
              outline: 'none',
            }}
          />

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {QUICK_PROMPTS.map(prompt => (
              <button
                key={prompt}
                onClick={() => setQuery(prompt)}
                style={{
                  borderRadius: '999px',
                  border: '1px solid rgba(201,168,76,0.25)',
                  background: 'rgba(201,168,76,0.10)',
                  color: '#0D1B3E',
                  fontSize: '12px',
                  padding: '6px 10px',
                  cursor: 'pointer',
                }}
              >
                {prompt}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={handleAsk}
              disabled={loading || !query.trim()}
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid rgba(201,168,76,0.35)',
                background: loading ? 'rgba(201,168,76,0.16)' : 'rgba(201,168,76,0.22)',
                color: '#0D1B3E',
                fontSize: '12.5px',
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Analyse en cours...' : 'Demander a l\'assistant'}
            </button>

            <button
              onClick={() => {
                setQuery('');
                setResponse('');
                setError(null);
              }}
              style={{
                padding: '10px 16px',
                borderRadius: '10px',
                border: '1px solid rgba(13,27,62,0.18)',
                background: 'rgba(255,255,255,0.75)',
                color: 'rgba(13,27,62,0.80)',
                fontSize: '12.5px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Effacer
            </button>
          </div>

          {error && (
            <div
              style={{
                borderRadius: '10px',
                border: '1px solid rgba(220,38,38,0.25)',
                background: 'rgba(220,38,38,0.08)',
                color: '#991B1B',
                fontSize: '12px',
                padding: '10px 12px',
              }}
            >
              {error}
            </div>
          )}

          <div
            style={{
              borderRadius: '10px',
              border: '1px solid rgba(201,168,76,0.20)',
              background: 'rgba(255,255,255,0.72)',
              padding: '12px',
              minHeight: '140px',
            }}
          >
            <p style={{ fontSize: '12px', fontWeight: 600, color: 'rgba(13,27,62,0.65)', marginBottom: '8px' }}>
              Réponse
            </p>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: '#0D1B3E',
                fontFamily: 'var(--font-body)',
                fontSize: '13px',
                lineHeight: 1.6,
              }}
            >
              {response || 'La réponse de l\'assistant s\'affichera ici.'}
            </pre>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
