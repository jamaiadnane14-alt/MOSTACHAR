'use client';

import { useState, useEffect, useCallback } from 'react';
import { Bot, Cog, Info, Search, UserRound } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';

const PROMPT_GROUPS = [
  {
    title: 'Utilisateurs',
    prompts: [
      'Quels utilisateurs ont besoin d\'un suivi urgent aujourd\'hui ?',
      'Donne-moi les 5 risques clients les plus prioritaires.',
    ],
  },
  {
    title: 'Conversations & Dossiers',
    prompts: [
      'Propose un plan d\'appointments pour les dossiers en attente.',
      'Quels dossiers doivent passer en status "in_review" ?',
    ],
  },
  {
    title: 'Analytiques',
    prompts: ['Fais un résumé business (activité, charge, signaux) de la semaine.'],
  },
];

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

function toLocalDateTimeInput(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

function normalizeReminderStatus(value: string): ReminderStatus | null {
  const cleaned = value.trim().toLowerCase();
  if (cleaned === 'pending' || cleaned === 'done' || cleaned === 'canceled') {
    return cleaned;
  }
  return null;
}

const STATUS_LABEL: Record<ReminderStatus, string> = {
  pending:  'En attente',
  done:     'Fait',
  canceled: 'Annule',
};

const STATUS_THEME: Record<ReminderStatus, { color: string; bg: string; border: string }> = {
  pending: {
    color: '#8B5E00',
    bg: 'rgba(201,168,76,0.22)',
    border: 'rgba(201,168,76,0.42)',
  },
  done: {
    color: '#3B4556',
    bg: 'rgba(148,163,184,0.22)',
    border: 'rgba(148,163,184,0.40)',
  },
  canceled: {
    color: '#8A1C1C',
    bg: 'rgba(220,38,38,0.16)',
    border: 'rgba(220,38,38,0.34)',
  },
};

export default function AssistantPage() {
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
  const [reminders, setReminders] = useState<UserReminder[]>([]);
  const [clientDirectory, setClientDirectory] = useState<Record<string, ClientLite>>({});
  const [dataLoading, setDataLoading] = useState(true);
  const [logRefreshTick, setLogRefreshTick] = useState(0);
  const [reminderSavingId, setReminderSavingId] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setDataLoading(true);

    const db = getBrowserClient();
    const [logsRes, remindersRes] = await Promise.all([
      db
        .from('assistant_user_logs')
        .select('id, user_id, query, response, actions, created_at')
        .order('created_at', { ascending: false })
        .limit(40),
      db
        .from('user_reminders')
        .select('id, user_id, title, notes, reminder_at, status, created_at')
        .order('reminder_at', { ascending: true })
        .limit(60),
    ]);

    const nextLogs = !logsRes.error ? ((logsRes.data ?? []) as AssistantLogRow[]) : [];
    const nextReminders = !remindersRes.error ? ((remindersRes.data ?? []) as UserReminder[]) : [];

    setLogs(nextLogs);
    setReminders(nextReminders);

    const userIds = new Set<string>();
    for (const row of nextReminders) {
      if (row.user_id) userIds.add(row.user_id);
    }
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

    setDataLoading(false);
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory, logRefreshTick]);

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
        setLogRefreshTick(t => t + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue.');
    } finally {
      setLoading(false);
    }
  };

  const updateReminder = async (
    reminderId: string,
    patch: Partial<Pick<UserReminder, 'title' | 'notes' | 'reminder_at' | 'status'>>
  ) => {
    setReminderSavingId(reminderId);
    setError(null);

    const { error: err } = await getBrowserClient()
      .from('user_reminders')
      .update(patch)
      .eq('id', reminderId);

    if (err) {
      setError(`Mise a jour du rappel impossible: ${err.message}`);
    } else {
      setReminders(prev => prev.map(r => (r.id === reminderId ? { ...r, ...patch } : r)));
    }

    setReminderSavingId(null);
  };

  const postponeReminder = async (reminder: UserReminder) => {
    const current = new Date(reminder.reminder_at);
    const plusOneDay = Number.isNaN(current.getTime())
      ? reminder.reminder_at
      : new Date(current.getTime() + 24 * 60 * 60 * 1000).toISOString();

    const nextRaw = window.prompt(
      'Nouvelle date/heure du rappel (ex: 2026-05-20T15:00)',
      toLocalDateTimeInput(plusOneDay)
    );

    if (nextRaw === null) return;

    const parsed = new Date(nextRaw);
    if (Number.isNaN(parsed.getTime())) {
      setError('Date/heure invalide pour le report.');
      return;
    }

    await updateReminder(reminder.id, {
      reminder_at: parsed.toISOString(),
      status: 'pending',
    });
  };

  const editReminder = async (reminder: UserReminder) => {
    const titleRaw = window.prompt('Titre du rappel', reminder.title);
    if (titleRaw === null) return;

    const title = titleRaw.trim();
    if (!title) {
      setError('Le titre du rappel ne peut pas etre vide.');
      return;
    }

    const notesRaw = window.prompt('Notes (optionnel)', reminder.notes ?? '');
    if (notesRaw === null) return;

    const dateRaw = window.prompt(
      'Date/heure du rappel (ex: 2026-05-20T15:00)',
      toLocalDateTimeInput(reminder.reminder_at)
    );
    if (dateRaw === null) return;

    const parsedDate = new Date(dateRaw);
    if (Number.isNaN(parsedDate.getTime())) {
      setError('Date/heure invalide.');
      return;
    }

    const statusRaw = window.prompt('Statut (pending, done, canceled)', reminder.status);
    if (statusRaw === null) return;

    const status = normalizeReminderStatus(statusRaw);
    if (!status) {
      setError('Statut invalide. Utilisez pending, done ou canceled.');
      return;
    }

    await updateReminder(reminder.id, {
      title,
      notes: notesRaw.trim() ? notesRaw.trim() : null,
      reminder_at: parsedDate.toISOString(),
      status,
    });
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

  const getClientLabel = (userId: string) => {
    const known = clientDirectory[userId];
    if (known?.full_name && known.full_name.trim()) return known.full_name.trim();
    if (known?.email) return known.email;
    return `Client ${userId.slice(0, 8)}...`;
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
        <div
          style={{
            background: 'rgba(255,255,255,0.86)',
            border: '1px solid rgba(185,155,84,0.38)',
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
                <Bot size={18} color="#1E293B" />
                <h1
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-display)',
                    fontWeight: 500,
                    fontSize: '30px',
                    lineHeight: 1.05,
                    color: '#0D1B3E',
                  }}
                >
                  Assistant interne
                </h1>
                <span
                  style={{
                    border: '1px solid rgba(185,155,84,0.34)',
                    background: 'rgba(246,240,227,0.78)',
                    color: '#8B5E00',
                    borderRadius: 999,
                    padding: '3px 10px',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                >
                  cockpit
                </span>
              </div>
              <p style={{ marginTop: 8, fontSize: 12.5, color: 'rgba(13,27,62,0.75)' }}>
                Analyse des utilisateurs, conversations, cas et risques operationnels.
              </p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  border: '1px solid rgba(13,27,62,0.20)',
                  background: 'rgba(255,255,255,0.78)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#0D1B3E',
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
                  border: '1px solid rgba(13,27,62,0.20)',
                  background: 'rgba(255,255,255,0.78)',
                  display: 'grid',
                  placeItems: 'center',
                  color: '#0D1B3E',
                }}
              >
                <UserRound size={17} />
              </button>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <p style={{ marginBottom: 6, fontSize: 15, fontWeight: 600, color: '#1E293B' }}>
                Client ciblé (facultatif)
              </p>

              {/* Selected client chip */}
              {targetUserId && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  padding: '7px 10px', borderRadius: 10,
                  border: '2px solid rgba(185,155,84,0.60)',
                  background: 'rgba(246,240,227,0.92)',
                  marginBottom: 6,
                }}>
                  <UserRound size={14} color="#8B5E00" />
                  <span style={{ flex: 1, fontSize: 13.5, color: '#0D1B3E', fontWeight: 500 }}>
                    {linkedClient?.full_name?.trim() || linkedClient?.email || clientSearch}
                  </span>
                  {linkedClient?.email && linkedClient.full_name && (
                    <span style={{ fontSize: 11.5, color: 'rgba(13,27,62,0.45)' }}>{linkedClient.email}</span>
                  )}
                  <button
                    type="button"
                    onClick={clearLinkedClient}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#8B5E00', padding: 0, lineHeight: 1 }}
                  >
                    ✕
                  </button>
                </div>
              )}

              {/* Search input */}
              {!targetUserId && (
                <div style={{ position: 'relative' }}>
                  <Search size={14} color="rgba(13,27,62,0.40)" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
                  <input
                    value={clientSearch}
                    onChange={e => setClientSearch(e.target.value)}
                    placeholder="Rechercher un client par nom ou email…"
                    style={{
                      width: '100%',
                      borderRadius: 10,
                      border: '2px solid rgba(185,155,84,0.60)',
                      background: 'rgba(255,255,255,0.86)',
                      padding: '9px 10px 9px 32px',
                      fontSize: 13.5,
                      color: '#0D1B3E',
                      outline: 'none',
                    }}
                  />
                </div>
              )}

              {/* Dropdown results */}
              {!targetUserId && clientMatches.length > 0 && (
                <div style={{
                  position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 20,
                  background: '#fff', border: '1px solid rgba(185,155,84,0.45)',
                  borderRadius: 10, boxShadow: '0 6px 20px rgba(0,0,0,0.10)',
                  overflow: 'hidden', marginTop: 4,
                }}>
                  {clientMatches.map(client => (
                    <button
                      key={client.id}
                      type="button"
                      onClick={() => selectClient(client)}
                      style={{
                        width: '100%', textAlign: 'left', background: 'none',
                        border: 'none', borderBottom: '1px solid rgba(185,155,84,0.15)',
                        padding: '9px 12px', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 8,
                      }}
                      onMouseEnter={e => { (e.currentTarget as HTMLButtonElement).style.background = 'rgba(246,240,227,0.80)'; }}
                      onMouseLeave={e => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <UserRound size={13} color="#8B5E00" style={{ flexShrink: 0 }} />
                      <span style={{ fontSize: 13.5, fontWeight: 600, color: '#0D1B3E', flex: 1 }}>
                        {client.full_name?.trim() || '—'}
                      </span>
                      <span style={{ fontSize: 11.5, color: 'rgba(13,27,62,0.45)', whiteSpace: 'nowrap' }}>
                        {client.email}
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {!targetUserId && clientSearching && (
                <p style={{ marginTop: 4, fontSize: 11.5, color: 'rgba(13,27,62,0.40)' }}>Recherche…</p>
              )}

              <p style={{ marginTop: 5, fontSize: 11, color: 'rgba(13,27,62,0.40)' }}>
                Si sélectionné, la réponse sera liée à ce client dans le journal.
              </p>
            </div>

            <textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder="Posez une question interne..."
              style={{
                width: '100%',
                minHeight: 106,
                resize: 'vertical',
                borderRadius: 10,
                border: '1px solid rgba(148,163,184,0.42)',
                background: 'linear-gradient(180deg, rgba(248,250,252,0.96) 0%, rgba(241,245,249,0.82) 100%)',
                padding: 12,
                color: '#0D1B3E',
                fontFamily: 'var(--font-body)',
                fontSize: 15,
                outline: 'none',
              }}
            />
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              alignItems: 'start',
            }}
          >
            {PROMPT_GROUPS.map(group => (
              <div key={group.title}>
                <p style={{ marginBottom: 8, fontSize: 18, color: '#1E293B', fontWeight: 600 }}>{group.title}</p>
                <div style={{ display: 'grid', gap: 8 }}>
                  {group.prompts.map(prompt => (
                    <button
                      key={prompt}
                      onClick={() => setQuery(prompt)}
                      style={{
                        borderRadius: 999,
                        border: '1px solid rgba(185,155,84,0.45)',
                        background: 'rgba(246,240,227,0.92)',
                        color: '#1E293B',
                        fontSize: 14,
                        textAlign: 'left',
                        padding: '8px 12px',
                        cursor: 'pointer',
                        lineHeight: 1.2,
                      }}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              borderTop: '1px solid rgba(185,155,84,0.45)',
              paddingTop: 10,
              display: 'flex',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <button
              onClick={handleAsk}
              disabled={loading || !query.trim()}
              style={{
                padding: '9px 15px',
                borderRadius: 10,
                border: '1px solid rgba(162,131,58,0.85)',
                background: loading ? 'rgba(201,168,76,0.50)' : 'rgba(201,168,76,0.82)',
                color: '#1E293B',
                fontSize: 16,
                fontWeight: 600,
                cursor: loading ? 'not-allowed' : 'pointer',
              }}
            >
              {loading ? 'Analyse...' : 'Demander a l\'assistant'}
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
                border: '1px solid rgba(148,163,184,0.58)',
                background: 'rgba(255,255,255,0.84)',
                color: '#334155',
                fontSize: 16,
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              Effacer
            </button>
          </div>

          <div
            style={{
              border: '1px solid rgba(185,155,84,0.52)',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.86)',
              padding: '12px 12px 14px',
            }}
          >
            <p style={{ marginBottom: 8, fontSize: 16, color: '#1E293B', fontWeight: 600 }}>Reponse</p>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                wordBreak: 'break-word',
                color: '#111827',
                fontFamily: 'var(--font-body)',
                fontSize: 14,
                lineHeight: 1.52,
              }}
            >
              {response || 'La reponse de l\'assistant s\'affichera ici.'}
            </pre>
          </div>

          <div
            style={{
              borderTop: '1px solid rgba(185,155,84,0.36)',
              paddingTop: 10,
              display: 'grid',
              gap: 10,
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 10,
                alignItems: 'center',
              }}
            >
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  color: '#1E293B',
                  fontWeight: 600,
                  fontSize: 16,
                }}
              >
                <input
                  type="checkbox"
                  checked={persistJournal}
                  onChange={e => setPersistJournal(e.target.checked)}
                  style={{ width: 18, height: 18, accentColor: '#B89B54' }}
                />
                Persister au Journal
              </label>

              <span style={{ color: '#1E293B', fontWeight: 600, fontSize: 16 }}>Lier au Client</span>

              <div style={{ position: 'relative', minWidth: 260, flex: 1 }}>
                <Search
                  size={16}
                  style={{
                    position: 'absolute',
                    left: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    color: 'rgba(100,116,139,0.85)',
                  }}
                />
                <input
                  value={clientSearch}
                  onChange={e => setClientSearch(e.target.value)}
                  placeholder="Client (Recherche par nom ou ID)"
                  style={{
                    width: '100%',
                    borderRadius: 10,
                    border: '1px solid rgba(148,163,184,0.46)',
                    background: 'rgba(248,250,252,0.85)',
                    padding: '9px 12px 9px 34px',
                    color: '#1E293B',
                    fontSize: 15,
                    outline: 'none',
                  }}
                />

                {clientMatches.length > 0 && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 'calc(100% + 6px)',
                      left: 0,
                      right: 0,
                      zIndex: 20,
                      background: '#FFFFFF',
                      border: '1px solid rgba(148,163,184,0.42)',
                      borderRadius: 10,
                      boxShadow: '0 14px 30px rgba(15,23,42,0.10)',
                      overflow: 'hidden',
                    }}
                  >
                    {clientMatches.map(client => (
                      <button
                        key={client.id}
                        type="button"
                        onClick={() => selectClient(client)}
                        style={{
                          width: '100%',
                          textAlign: 'left',
                          border: 0,
                          borderBottom: '1px solid rgba(226,232,240,0.85)',
                          background: '#FFFFFF',
                          padding: '9px 12px',
                          cursor: 'pointer',
                        }}
                      >
                        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 600, color: '#0D1B3E' }}>
                          {client.full_name?.trim() || client.email || client.id}
                        </p>
                        <p style={{ margin: '3px 0 0', fontSize: 11.5, color: 'rgba(71,85,105,0.85)' }}>
                          {client.id}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setShowMeta(prev => !prev)}
                style={{
                  borderRadius: 10,
                  border: '1px solid rgba(148,163,184,0.38)',
                  background: 'rgba(255,255,255,0.82)',
                  color: '#1E293B',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '8px 11px',
                  fontWeight: 600,
                  fontSize: 15,
                  cursor: 'pointer',
                }}
              >
                <Info size={15} />
                Metadonnees
              </button>
            </div>

            {(linkedClient || targetUserId || clientSearching) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <p style={{ margin: 0, fontSize: 12.5, color: 'rgba(30,41,59,0.72)' }}>
                  Client lie:
                  {' '}
                  <strong>
                    {linkedClient?.full_name?.trim() || linkedClient?.email || (targetUserId || 'Aucun')}
                  </strong>
                </p>

                {targetUserId && (
                  <button
                    type="button"
                    onClick={clearLinkedClient}
                    style={{
                      border: '1px solid rgba(148,163,184,0.42)',
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.8)',
                      color: '#334155',
                      fontSize: 12,
                      padding: '2px 8px',
                      cursor: 'pointer',
                    }}
                  >
                    Delier
                  </button>
                )}

                {clientSearching && (
                  <span style={{ fontSize: 12, color: 'rgba(148,163,184,0.95)' }}>Recherche...</span>
                )}
              </div>
            )}

            {error && (
              <div
                style={{
                  borderRadius: 10,
                  border: '1px solid rgba(220,38,38,0.25)',
                  background: 'rgba(220,38,38,0.08)',
                  color: '#991B1B',
                  fontSize: 12,
                  padding: '10px 12px',
                }}
              >
                {error}
              </div>
            )}

            {!error && topSummary && (
              <div
                style={{
                  borderRadius: 10,
                  border: '1px solid rgba(185,155,84,0.35)',
                  background: 'rgba(246,240,227,0.52)',
                  color: '#1E293B',
                  fontSize: 12.5,
                  padding: '9px 12px',
                }}
              >
                {topSummary}
              </div>
            )}

            {showMeta && responseMeta && (
              <div
                style={{
                  border: '1px solid rgba(148,163,184,0.35)',
                  borderRadius: 12,
                  background: 'rgba(248,250,252,0.85)',
                  padding: 12,
                  display: 'grid',
                  gap: 10,
                }}
              >
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                    gap: 8,
                  }}
                >
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Provider: <strong>{responseMeta.provider || 'N/A'}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Modele: <strong>{responseMeta.model || 'N/A'}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Source donnees: <strong>{responseMeta.users ?? 0} users / {responseMeta.conversations ?? 0} conv</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Messages: <strong>{responseMeta.messages ?? 0}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Rendez-vous: <strong>{responseMeta.appointments ?? 0}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Actions detectees: <strong>{responseMeta.actionsDetected ?? 0}</strong>
                  </p>
                  <p style={{ margin: 0, fontSize: 12, color: '#334155' }}>
                    Log: <strong>{responseMeta.logSaved ? 'enregistre' : 'non enregistre'}</strong>
                  </p>
                </div>

                {responseMeta.persistenceWarning && (
                  <p style={{ margin: 0, fontSize: 12, color: '#7F1D1D' }}>
                    Attention: {responseMeta.persistenceWarning}
                  </p>
                )}

                {logs.length > 0 && (
                  <div>
                    <p style={{ margin: '0 0 6px', fontSize: 12, color: '#334155', fontWeight: 600 }}>
                      Dernieres requetes journalisees
                    </p>
                    <div style={{ display: 'grid', gap: 6 }}>
                      {logs.slice(0, 3).map(log => (
                        <p
                          key={log.id}
                          style={{
                            margin: 0,
                            fontSize: 12,
                            color: '#1E293B',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {timeAgo(log.created_at)} - {log.query}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div
            style={{
              border: '1px solid rgba(185,155,84,0.46)',
              borderRadius: 12,
              background: 'rgba(255,255,255,0.82)',
              padding: '10px 12px',
            }}
          >
            <p style={{ margin: '0 0 10px', fontSize: 32, fontWeight: 500, color: '#1E293B', lineHeight: 1.1 }}>
              Gestion des Rappels (Journal et Workflow)
            </p>

            {dataLoading && (
              <p style={{ margin: 0, fontSize: 13, color: 'rgba(71,85,105,0.80)' }}>Chargement...</p>
            )}

            {!dataLoading && reminders.length === 0 && (
              <p style={{ margin: 0, fontSize: 13, color: 'rgba(71,85,105,0.80)' }}>
                Aucun rappel pour le moment.
              </p>
            )}

            {!dataLoading && reminders.length > 0 && (
              <div style={{ display: 'grid' }}>
                {reminders.map((reminder, index) => (
                  <div
                    key={reminder.id}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                      alignItems: 'start',
                      gap: 12,
                      padding: '9px 4px',
                      borderTop: index === 0 ? '1px solid rgba(226,232,240,0.84)' : '1px solid rgba(226,232,240,0.75)',
                    }}
                  >
                    <div>
                      <p style={{ margin: 0, fontSize: 17, color: '#1E293B', fontWeight: 500 }}>
                        {getClientLabel(reminder.user_id)}
                      </p>
                      <p style={{ margin: '2px 0 0', fontSize: 11.5, color: 'rgba(71,85,105,0.78)' }}>
                        {formatDateTime(reminder.reminder_at)}
                      </p>
                    </div>

                    <div>
                      <p style={{ margin: 0, fontSize: 17, color: '#1E293B', fontWeight: 500 }}>{reminder.title}</p>
                      {reminder.notes && (
                        <p
                          style={{
                            margin: '2px 0 0',
                            fontSize: 12,
                            color: 'rgba(71,85,105,0.86)',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                        >
                          {reminder.notes}
                        </p>
                      )}
                    </div>

                    <span
                      style={{
                        justifySelf: 'start',
                        fontSize: 14,
                        fontWeight: 600,
                        borderRadius: 999,
                        padding: '4px 12px',
                        color: STATUS_THEME[reminder.status].color,
                        background: STATUS_THEME[reminder.status].bg,
                        border: `1px solid ${STATUS_THEME[reminder.status].border}`,
                      }}
                    >
                      {STATUS_LABEL[reminder.status]}
                    </span>

                    <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        onClick={() => postponeReminder(reminder)}
                        disabled={reminderSavingId === reminder.id}
                        style={{
                          borderRadius: 10,
                          border: '1px solid rgba(162,131,58,0.85)',
                          background: 'rgba(201,168,76,0.82)',
                          color: '#1E293B',
                          fontSize: 15,
                          fontWeight: 600,
                          padding: '7px 12px',
                          cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Reporter
                      </button>
                      <button
                        type="button"
                        onClick={() => editReminder(reminder)}
                        disabled={reminderSavingId === reminder.id}
                        style={{
                          borderRadius: 10,
                          border: '1px solid rgba(148,163,184,0.56)',
                          background: 'rgba(255,255,255,0.90)',
                          color: '#1E293B',
                          fontSize: 15,
                          fontWeight: 600,
                          padding: '7px 12px',
                          cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Modifier
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
