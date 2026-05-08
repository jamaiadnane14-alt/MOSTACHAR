'use client';
export const dynamic = 'force-dynamic';

import { useState, useEffect, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import { motion } from 'framer-motion';
import { fadeUp, staggerContainer } from '@/lib/animations';
import { AnimatedTitle } from '@/components/ui/AnimatedTitle';

type ReminderStatus = 'pending' | 'done' | 'canceled';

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

function getStatusLabel(t: (key: string, fallback: string) => string, status: ReminderStatus): string {
  const labels: Record<ReminderStatus, [string, string]> = {
    pending: ['reminders.status.pending', 'En attente'],
    done: ['reminders.actions.done', 'Fait'],
    canceled: ['reminders.status.cancelled', 'Annulé'],
  };
  const [key, fallback] = labels[status];
  return t(key, fallback);
}

const STATUS_THEME: Record<ReminderStatus, { color: string; bg: string; border: string }> = {
  pending: {
    color: '#1e3a8a',
    bg: 'rgba(30,58,138,0.08)',
    border: 'rgba(30,58,138,0.2)',
  },
  done: {
    color: '#166534',
    bg: 'rgba(22,163,74,0.12)',
    border: 'rgba(22,163,74,0.25)',
  },
  canceled: {
    color: '#b91c1c',
    bg: 'rgba(220,38,38,0.12)',
    border: 'rgba(220,38,38,0.25)',
  },
};

function formatDateTime(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toLocalDateTimeInput(date: string) {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return '';
  const local = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export default function RemindersPage() {
  const { t } = useTranslation();
  const [reminders, setReminders] = useState<UserReminder[]>([]);
  const [clientDirectory, setClientDirectory] = useState<Record<string, ClientLite>>({});
  const [loading, setLoading] = useState(true);
  const [reminderSavingId, setReminderSavingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReminders = useCallback(async () => {
    setLoading(true);
    setError(null);

    const db = getBrowserClient();
    const { data: remindersData, error: remindersError } = await db
      .from('user_reminders')
      .select('id, user_id, title, notes, reminder_at, status, created_at')
      .order('reminder_at', { ascending: true });

    if (remindersError) {
      setError('Erreur lors du chargement des rappels.');
      setLoading(false);
      return;
    }

    const nextReminders = (remindersData ?? []) as UserReminder[];
    setReminders(nextReminders);

    const userIds = new Set<string>();
    for (const reminder of nextReminders) {
      if (reminder.user_id) userIds.add(reminder.user_id);
    }

    if (userIds.size > 0) {
      const { data: usersData } = await db
        .from('profiles')
        .select('id, full_name, email')
        .in('id', Array.from(userIds));

      if (usersData && usersData.length > 0) {
        const directory: Record<string, ClientLite> = {};
        for (const user of usersData as ClientLite[]) {
          directory[user.id] = user;
        }
        setClientDirectory(directory);
      }
    }

    setLoading(false);
  }, []);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadReminders();
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loadReminders]);

  const getClientLabel = (userId: string) => {
    const known = clientDirectory[userId];
    if (known?.full_name && known.full_name.trim()) return known.full_name.trim();
    if (known?.email) return known.email;
    return `Client ${userId.slice(0, 8)}...`;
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
      setError(`Mise à jour impossible: ${err.message}`);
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

  const markAsDone = async (reminder: UserReminder) => {
    await updateReminder(reminder.id, { status: 'done' });
  };

  const markAsCanceled = async (reminder: UserReminder) => {
    await updateReminder(reminder.id, { status: 'canceled' });
  };

  const editReminder = async (reminder: UserReminder) => {
    const titleRaw = window.prompt('Titre du rappel', reminder.title);
    if (titleRaw === null) return;

    const title = titleRaw.trim();
    if (!title) {
      setError('Le titre du rappel ne peut pas être vide.');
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

    await updateReminder(reminder.id, {
      title,
      notes: notesRaw.trim() ? notesRaw.trim() : null,
      reminder_at: parsedDate.toISOString(),
    });
  };

  return (
    <AppShell>
      <div className="page-shell" style={{ display: 'flex', flexDirection: 'column', gap: 16, padding: '32px 48px', transformStyle: 'preserve-3d', perspective: '1200px' }}>
        <motion.div
          variants={fadeUp} initial="hidden" animate="visible"
          style={{
            marginBottom: 8,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            transform: 'translateZ(18px)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: 'rgba(30,58,138,0.05)', display: 'grid', placeItems: 'center' }}>
              <Clock size={18} color="#1e3a8a" />
            </div>
            <div>
              <AnimatedTitle text={t('reminders.title', 'Gestion des Rappels')} style={{ margin: 0, fontSize: '2rem', fontWeight: 700, color: '#1e293b', fontFamily: 'var(--font-serif)' }} />
              <p style={{ margin: '4px 0 0', fontSize: 14, color: '#64748b' }}>
                {t('reminders.subtitle', 'Journal et workflow des rendez-vous et tâches')}
              </p>
            </div>
          </div>
        </motion.div>

        {error && (
          <div
            style={{
              background: 'rgba(220,38,38,0.08)',
              border: '1px solid rgba(220,38,38,0.2)',
              borderRadius: 12,
              padding: '12px 16px',
              color: '#b91c1c',
              fontSize: 13,
            }}
          >
            {error}
          </div>
        )}

        <motion.div
          variants={staggerContainer} initial="hidden" animate="visible"
          style={{
            border: '1px solid rgba(0,0,0,0.05)',
            borderRadius: 24,
            background: 'rgba(255,255,255,0.8)',
            display: 'flex',
            backdropFilter: 'blur(20px)',
            flexDirection: 'column',
            boxShadow: '0 20px 50px rgba(0,0,0,0.03)',
            overflow: 'hidden',
          }}
        >
          {loading && (
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', padding: 22 }}>Chargement...</p>
          )}

          {!loading && reminders.length === 0 && (
            <p style={{ margin: 0, fontSize: 13, color: '#94a3b8', padding: 22 }}>
              Aucun rappel pour le moment.
            </p>
          )}

          {!loading && reminders.length > 0 && (
            <div style={{ display: 'grid', width: '100%' }}>
              {reminders.map((reminder, index) => (
                <motion.div
                  variants={fadeUp}
                  key={reminder.id}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    alignItems: 'start',
                    gap: 12,
                    padding: '14px 20px',
                    borderTop: index === 0 ? '1px solid rgba(0,0,0,0.05)' : '1px solid rgba(0,0,0,0.04)',
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(30,58,138,0.03)'}
                  onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'transparent'}
                >
                  <div>
                    <p style={{ margin: 0, fontSize: 15, color: '#1e293b', fontWeight: 700 }}>
                      {getClientLabel(reminder.user_id)}
                    </p>
                    <p style={{ margin: '2px 0 0', fontSize: '11.5px', color: '#64748b' }}>
                      {formatDateTime(reminder.reminder_at)}
                    </p>
                  </div>

                  <div>
                    <p style={{ margin: 0, fontSize: 15, color: '#1e293b', fontWeight: 700 }}>
                      {reminder.title}
                    </p>
                    {reminder.notes && (
                      <p
                        style={{
                          margin: '2px 0 0',
                          fontSize: 12,
                          color: '#64748b',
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
                      fontSize: 12,
                      fontWeight: 600,
                      borderRadius: 999,
                      padding: '4px 10px',
                      color: STATUS_THEME[reminder.status].color,
                      background: STATUS_THEME[reminder.status].bg,
                      border: `1px solid ${STATUS_THEME[reminder.status].border}`,
                    }}
                  >
                    {getStatusLabel(t, reminder.status)}
                  </span>

                  <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                    {reminder.status === 'pending' && (
                      <>
                        <button
                          type="button"
                          onClick={() => postponeReminder(reminder)}
                          disabled={reminderSavingId === reminder.id}
                          style={{
                            borderRadius: '8px',
                            border: '1px solid rgba(30,58,138,0.18)',
                            background: 'rgba(30,58,138,0.08)',
                            color: '#1e3a8a',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '6px 10px',
                            cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                            opacity: reminderSavingId === reminder.id ? 0.6 : 1,
                          }}
                        >
                          {t('reminders.actions.postpone', 'Reporter')}
                        </button>
                        <button
                          type="button"
                          onClick={() => markAsDone(reminder)}
                          disabled={reminderSavingId === reminder.id}
                          style={{
                            borderRadius: '8px',
                            border: '1px solid rgba(22,163,74,0.25)',
                            background: 'rgba(34,197,94,0.12)',
                            color: '#166534',
                            fontSize: '12px',
                            fontWeight: 600,
                            padding: '6px 10px',
                            cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                            opacity: reminderSavingId === reminder.id ? 0.6 : 1,
                          }}
                        >
                          {t('reminders.actions.done', 'Fait')}
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => editReminder(reminder)}
                      disabled={reminderSavingId === reminder.id}
                      style={{
                        borderRadius: '8px',
                        border: '1px solid rgba(148,163,184,0.25)',
                        background: 'rgba(148,163,184,0.12)',
                        color: '#334155',
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '6px 10px',
                        cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                        opacity: reminderSavingId === reminder.id ? 0.6 : 1,
                      }}
                    >
                      {t('reminders.actions.edit', 'Modifier')}
                    </button>
                    {reminder.status !== 'canceled' && (
                      <button
                        type="button"
                        onClick={() => markAsCanceled(reminder)}
                        disabled={reminderSavingId === reminder.id}
                        style={{
                          borderRadius: '8px',
                          border: '1px solid rgba(220,38,38,0.25)',
                          background: 'rgba(220,38,38,0.12)',
                          color: '#b91c1c',
                          fontSize: '12px',
                          fontWeight: 600,
                          padding: '6px 10px',
                          cursor: reminderSavingId === reminder.id ? 'not-allowed' : 'pointer',
                          opacity: reminderSavingId === reminder.id ? 0.6 : 1,
                        }}
                      >
                        {t('reminders.actions.cancel', 'Annuler')}
                      </button>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>
    </AppShell>
  );
}
