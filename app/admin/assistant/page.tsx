'use client';

import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Bot, Cog, Info, Search, UserRound } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';

function getPromptGroups(t: (key: string, fallback: string) => string) {
  return [
    {
      title: t('assistant.sections.users', 'Utilisateurs'),
      prompts: [
        'Quels utilisateurs ont besoin d\'un suivi urgent aujourd\'hui ?',
        'Donne-moi les 5 risques clients les plus prioritaires.',
      ],
    },
    {
      title: t('assistant.sections.conversationsDossiers', 'Conversations & Dossiers'),
      prompts: [
        'Propose un plan d\'appointments pour les dossiers en attente.',
        'Quels dossiers doivent passer en status "in_review" ?',
      ],
    },
    {
      title: t('assistant.sections.analytics', 'Analytiques'),
      prompts: ['Fais un résumé business (activité, charge, signaux) de la semaine.'],
    },
  ];
}

type ReminderStatus = 'pending' | 'done' | 'canceled';

interface AssistantLogRow {
  id: string;
  user_id: string | null;
  query: string;
  response: string;
  actions: unknown;
  created_at: string;
}

interface UserReminder {
  id: string;
  user_id: string;
  title: string;
  notes: string | null;
  reminder_at: string;
  status: ReminderStatus;
  created_at: string;
}

interface ClientLite {
  id: string;
  full_name: string | null;
  email: string | null;
}

interface AssistantMeta {
  persistRequested?: boolean;
  actionsDetected?: number;
  users?: number;
  conversations?: number;
  messages?: number;
  handoffs?: number;
  caseNotes?: number;
  appointments?: number;
  provider?: string;
  model?: string;
  scopedUserId?: string | null;
  logSaved?: boolean;
  remindersCreated?: number;
  persistenceWarning?: string;
}

function timeAgo(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return 'a l\'instant';
  if (diff < 3600)  return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    day: '2-digit', month: 'short',
    hour: '2-digit', minute: '2-digit',
  });
}

export default function AssistantPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [targetUserId, setTargetUserId] = useState('');
  const [persistJournal, setPersistJournal] = useState(true);
  const [clientSearch, setClientSearch] = useState('');
  const [clientMatches, setClientMatches] = useState<ClientLite[]>([]);
  const [clientSearching, setClientSearching] = useState(false);

  const [response, setResponse] = useState('');
  const [responseMeta, setResponseMeta] = useState<AssistantMeta | null>(null);
  const [showMeta, setShowMeta] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [logs, setLogs] = useState<AssistantLogRow[]>([]);
  const [clientDirectory, setClientDirectory] = useState<Record<string, ClientLite>>({});

  const loadHistory = useCallback(async () => {
    const db = getBrowserClient();
    const { data: logsData, error: logsError } = await db
      .from('assistant_user_logs')
      .select('id, user_id, query, response, actions, created_at')
      .order('created_at', { ascending: false })
      .limit(40);

    const nextLogs = !logsError ? ((logsData ?? []) as AssistantLogRow[]) : [];
    setLogs(nextLogs);

    const userIds = new Set<string>();
    for (const row of nextLogs) {
      if (row.user_id) userIds.add(row.user_id);
    }

    if (userIds.size > 0) {
      const { data: usersData } = await db
        .from('profiles')
        .select('id, full_name, email')
        .in('id', Array.from(userIds));

      if (usersData && usersData.length > 0) {
        setClientDirectory(prev => {
          const next = { ...prev };
          for (const row of usersData as ClientLite[]) {
            next[row.id] = row;
          }
          return next;
        });
      }
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    const term = clientSearch.trim();
    if (term.length < 2) {
      setClientMatches([]);
      setClientSearching(false);
      return;
    }

    let canceled = false;

    const timer = setTimeout(async () => {
      setClientSearching(true);

      const safeTerm = term.replace(/[,]/g, ' ').replace(/[%_]/g, '');
      const pattern = `%${safeTerm}%`;

      const { data, error: searchError } = await getBrowserClient()
        .from('profiles')
        .select('id, full_name, email')
        .eq('role', 'client')
        .or(`full_name.ilike.${pattern},email.ilike.${pattern},id.ilike.${pattern}`)
        .limit(8);

      if (canceled) return;

      if (searchError) {
        setClientMatches([]);
        setClientSearching(false);
        return;
      }

      const rows = (data ?? []) as ClientLite[];
      setClientMatches(rows);
      setClientDirectory(prev => {
        const next = { ...prev };
        for (const row of rows) {
          next[row.id] = row;
        }
        return next;
      });

      setClientSearching(false);
    }, 220);

    return () => {
      canceled = true;
      clearTimeout(timer);
    };
  }, [clientSearch]);

  const handleAsk = async () => {
    const cleanedQuery = query.trim();
    if (!cleanedQuery || loading) return;

    setLoading(true);
    setError(null);

    try {
      const scopedUserId = targetUserId.trim();
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: cleanedQuery,
          persist: persistJournal,
          ...(scopedUserId ? { targetUserId: scopedUserId } : {}),
        }),
      });

      const data = (await res.json()) as {
        response?: string;
        error?: string;
        details?: string;
        meta?: AssistantMeta;
      };

      if (!res.ok) {
        throw new Error(data.details ? `${data.error || 'Le service assistant est indisponible.'} (${data.details})` : data.error || 'Le service assistant est indisponible.');
      }

      if (typeof data.response !== 'string') {
        throw new Error('Réponse assistant invalide.');
      }

      setResponse(data.response);
      setResponseMeta(data.meta ?? null);
      setShowMeta(true);

      if (persistJournal) {
        await loadHistory();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue.');
    } finally {
      setLoading(false);
    }
  };

  const selectClient = (client: ClientLite) => {
    setTargetUserId(client.id);
    setClientSearch(client.full_name?.trim() || client.email || client.id);
    setClientMatches([]);
  };

  const clearLinkedClient = () => {
    setTargetUserId('');
    setClientSearch('');
    setClientMatches([]);
  };

  const topSummary = responseMeta
    ? [
        responseMeta.persistRequested === false ? 'Mode apercu (non persiste).' : 'Journal actif.',
        responseMeta.scopedUserId ? `Lie au client ${responseMeta.scopedUserId}.` : 'Mode global.',
        `Rappels crees: ${responseMeta.remindersCreated ?? 0}.`,
      ].join(' ')
    : '';

  const linkedClient = targetUserId ? clientDirectory[targetUserId] : null;

  return (
    <AppShell>
      <div className="page-shell" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          style={{
            background: 'rgba(22,34,54,0.80)',
            border: '1px solid rgba(201,168,76,0.20)',
            borderRadius: 16,
            padding: 14,
            backdropFilter: 'blur(16px)',
            display: 'grid',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <Bot size={18} color="#D4AF37" />
                <AnimatedTitle
                  text={t('assistant.title', 'Assistant interne')}
                  className="text-gradient"
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 500,
                    fontSize: '30px',
                    lineHeight: 1.05,
                  }}
                />
                <span
                  style={{
                    border: '1px solid rgba(201,168,76,0.40)',
                    background: 'rgba(201,168,76,0.12)',
                    color: '#D4AF37',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  {t('assistant.badge', 'cockpit')}
                </span>
              </div>
              <p style={{ marginTop: 8, fontSize: 12.5, color: 'rgba(255,255,255,0.85)' }}>
                {t('assistant.subtitle', 'Analyse des utilisateurs, conversations, cas et risques operationnels.')}
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(22,34,54,0.60)',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'rgba(255,255,255,0.60)',
                  cursor: 'pointer',
                }}
              >
                <Cog size={17} />
              </button>
              <button
                type="button"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(22,34,54,0.60)',
                  display: 'grid',
                  placeItems: 'center',
                  color: 'rgba(255,255,255,0.60)',
                  cursor: 'pointer',
                }}
              >
                <UserRound size={17} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <p style={{ marginBottom: 6, fontSize: 15, fontWeight: 600, color: '#e8ecf2' }}>
                {t('assistant.targetClient', 'Client ciblé (facultatif)')}
              </p>

              {/* Selected client chip */}
              {targetUserId && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '7px 10px', borderRadius: 10,
                  border: '2px solid rgba(201,168,76,0.50)',
                  background: 'rgba(201,168,76,0.10)',
                  marginBottom: 6,
                }}>
                  <UserRound size={14} color="#D4AF37" />
                  <span style={{ flex: 1, fontSize: 13.5, color: '#e8ecf2', fontWeight: 500 }}>
                    {linkedClient?.full_name?.trim() || linkedClient?.email || clientSearch}
                  </span>
                  {linkedClient?.email && linkedClient.full_name && (
                    <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.45)' }}>{linkedClient.email}</span>
                  )}
                  <button
                    type="button"
                    onClick={clearLinkedClient}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#D4AF37', padding: 0, lineHeight: 1 }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Search input */}
              {!targetUserId && (
                <div style={{ position: 'relative' }}>
                  <Search size={14} color="rgba(255,255,255,0.40)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <input
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                    placeholder="Rechercher un client par nom ou email…"
                    className="input-glow"
                    style={{
                      width: '100%',
                      borderRadius: 10,
                      border: '2px solid rgba(201,168,76,0.30)',
                      background: 'rgba(15,26,46,0.80)',
                      padding: '9px 10px 9px 32px',
                      fontSize: 13.5,
                      color: '#e8ecf2',
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* Dropdown results */}
              {!targetUserId && clientMatches.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20,
                  background: 'rgba(22,34,54,0.95)', border: '1px solid rgba(201,168,76,0.25)',
                  borderRadius: 10, boxShadow: '0 6px 20px rgba(0,0,0,0.25)',
                  overflow: 'hidden', marginTop: 4,
                  backdropFilter: 'blur(16px)',
                }}>
                  {clientMatches.map(client => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => selectClient(client)}
                      style={{
                        width: '100%', textAlign: 'left', background: 'none',
                        border: 'none', borderBottom: '1px solid rgba(201,168,76,0.10)',
                        padding: '9px 12px', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(201,168,76,0.08)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <UserRound size={13} color="#D4AF37" style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#e8ecf2', flex: 1 }}>
                        {client.full_name?.trim() || '—'}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.45)', whiteSpace: 'nowrap' }}>
                        {client.email}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {!targetUserId && clientSearching && (
                <p style={{ marginTop: 4, fontSize: 11.5, color: 'rgba(255,255,255,0.40)' }}>Recherche…</p>
              )}

              <p style={{ marginTop: 5, fontSize: 11, color: 'rgba(255,255,255,0.35)' }}>
                {t('assistant.linkedNote', 'Si sélectionné, la réponse sera liée à ce client dans le journal.')}
              </p>
            </div>

            <textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Posez une question interne..."
              className="input-glow"
              style={{
                width: '100%',
                minHeight: 106,
                resize: 'vertical',
                borderRadius: 10,
                border: '1px solid rgba(201,168,76,0.20)',
                background: 'rgba(15,26,46,0.80)',
                padding: 12,
                color: '#e8ecf2',
                fontFamily: 'var(--font-body)',
                fontSize: 15,
                outline: 'none',
              }}
            />
          </div>

          <motion.div
            variants={staggerContainer}
            initial="hidden"
            animate="visible"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              alignItems: 'start',
            }}
          >
            {getPromptGroups(t).map(group => (
              <motion.div key={group.title} variants={fadeUp}>
                <p style={{ marginBottom: 8, fontSize: 18, color: '#e8ecf2', fontWeight: 600 }}>{group.title}</p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {group.prompts.map(prompt => (
                    <button
                      key={prompt}
                      onClick={() => setQuery(prompt)}
                      style={{
                        borderRadius: 999,
                        border: '1px solid rgba(201,168,76,0.25)',
                        background: 'rgba(201,168,76,0.08)',
                        color: '#e8ecf2',
                        fontSize: 14,
                        textAlign: 'left',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        lineHeight: 1.2,
                        transition: 'all 0.2s',
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(201,168,76,0.15)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(201,168,76,0.40)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(201,168,76,0.08)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'rgba(201,168,76,0.25)'; }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </motion.div>
            ))}
          </motion.div>

          <div
            style={{
              borderTop: '1px solid rgba(201,168,76,0.15)',
              paddingTop: 10,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={handleAsk}
              disabled={loading || !query.trim()}
              className="shimmer-btn"
              style={{
                padding: '9px 15px',
                borderRadius: 10,
                border: '1px solid rgba(201,168,76,0.60)',
                background: loading ? 'rgba(201,168,76,0.30)' : 'linear-gradient(140deg, #D4AF37, #a88632)',
                color: '#fff',
                fontSize: 16,
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
                boxShadow: loading ? 'none' : '0 4px 16px rgba(201,168,76,0.25)',
                transition: 'all 0.2s',
              }}
            >
              {loading ? t('assistant.loading', 'Analyse...') : t('assistant.askAssistant', 'Demander a l\'assistant')}
            </button>

            <button
              onClick={() => {
                setQuery('');
                setResponse('');
                setResponseMeta(null);
                setError(null);
                setShowMeta(false);
              }}
              style={{
                padding: '9px 15px',
                borderRadius: 10,
                border: '1px solid rgba(255,255,255,0.12)',
                background: 'rgba(22,34,54,0.60)',
                color: 'rgba(255,255,255,0.70)',
                fontSize: 16,
                fontWeight: 500,
                cursor: 'pointer',
                transition: 'all 0.2s',
              }}
            >
              {t('assistant.clear', 'Effacer')}
            </button>
          </div>

          {error && (
            <div style={{
              padding: '10px 14px', borderRadius: 10,
              background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.25)',
              color: '#f87171', fontSize: 13,
            }}>
              ⚠ {error}
            </div>
          )}

          <div
            style={{
              border: '1px solid rgba(201,168,76,0.15)',
              borderRadius: 12,
              background: 'rgba(15,26,46,0.60)',
              padding: '12px 12px 14px',
            }}
          >
            <p style={{ marginBottom: 8, fontSize: 16, color: '#e8ecf2', fontWeight: 600 }}>{t('assistant.response', 'Reponse')}</p>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: 'rgba(255,255,255,0.80)',
                fontFamily: 'var(--font-body)',
                fontSize: 14,
                lineHeight: 1.52,
              }}
            >
              {response || t('assistant.responsePlaceholder', 'La reponse de l\'assistant s\'affichera ici.')}
            </pre>
          </div>

        </motion.div>
      </div>
    </AppShell>
  );
}
