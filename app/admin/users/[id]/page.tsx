'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import AppShell from '@/components/layout/AppShell';
import { getBrowserClient } from '@/lib/supabase-browser';
import {
  getConversationCaseNote,
  listConversationHandoffs,
  saveConversationCaseNote,
  type CaseStatus,
  type ConversationHandoff,
} from '@/lib/case-management';
import type { Conversation } from '@/lib/types';

interface ConversationMessageRow {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

interface Profile {
  id:         string;
  email:      string | null;
  full_name:  string;
  business_context: string | null;
  phone:      string | null;
  city:       string | null;
  id_number:  string | null;
  profession: string | null;
  preferred_language: 'fr' | 'ar' | null;
  primary_legal_need: string | null;
  role:       string;
  plan:       string;
  created_at: string;
}

const PLAN_OPTIONS = ['free', 'pro', 'enterprise'] as const;
const CASE_STATUS_OPTIONS: Array<{ value: CaseStatus; label: string }> = [
  { value: 'new', label: 'Nouveau' },
  { value: 'follow_up', label: 'Suivi demandé' },
  { value: 'in_review', label: 'En cours avocat' },
  { value: 'waiting_client', label: 'En attente client' },
  { value: 'resolved', label: 'Résolu' },
];

function timeAgo(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60)    return 'à l\'instant';
  if (diff < 3600)  return `${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  return new Date(date).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short' });
}

export default function UserDetailPage() {
  const router    = useRouter();
  const { id }    = useParams<{ id: string }>();
  const [profile, setProfile]  = useState<Profile | null>(null);
  const [convos,  setConvos]   = useState<Conversation[]>([]);
  const [loading, setLoading]  = useState(true);
  const [saving,  setSaving]   = useState(false);
  const [saved,   setSaved]    = useState(false);
  const [plan,    setPlan]     = useState<string>('free');
  const [role,    setRole]     = useState<string>('user');
  const [selectedConversationId, setSelectedConversationId] = useState<string | null>(null);
  const [caseStatus, setCaseStatus] = useState<CaseStatus>('new');
  const [privateNote, setPrivateNote] = useState('');
  const [noteLoading, setNoteLoading] = useState(false);
  const [noteSaving, setNoteSaving] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [handoffsByConversation, setHandoffsByConversation] = useState<Record<string, ConversationHandoff>>({});
  const [modalConversation, setModalConversation] = useState<Conversation | null>(null);
  const [modalMessages, setModalMessages] = useState<ConversationMessageRow[]>([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    const db = getBrowserClient();
    Promise.all([
      db.from('profiles').select('*').eq('id', id).single(),
      db.from('conversations')
        .select('id, title, language, message_count, last_message, created_at, updated_at')
        .eq('user_id', id)
        .order('updated_at', { ascending: false })
        .limit(20),
    ]).then(([{ data: p }, { data: c }]) => {
      if (p) { setProfile(p as Profile); setPlan(p.plan); setRole(p.role); }
      if (c) {
        const rows = c as Conversation[];
        setConvos(rows);
        setSelectedConversationId(rows[0]?.id ?? null);
      }
      setLoading(false);
    });
  }, [id]);

  useEffect(() => {
    if (convos.length === 0) {
      setHandoffsByConversation({});
      return;
    }

    listConversationHandoffs(convos.map(c => c.id))
      .then(setHandoffsByConversation)
      .catch(() => setHandoffsByConversation({}));
  }, [convos]);

  useEffect(() => {
    if (!selectedConversationId) {
      setPrivateNote('');
      setCaseStatus('new');
      return;
    }

    setNoteLoading(true);
    getConversationCaseNote(selectedConversationId)
      .then(note => {
        setCaseStatus(note?.case_status ?? 'new');
        setPrivateNote(note?.private_note ?? '');
      })
      .finally(() => setNoteLoading(false));
  }, [selectedConversationId]);

  const saveChanges = async () => {
    if (!id) return;
    setSaving(true);
    await getBrowserClient().from('profiles').update({ plan }).eq('id', id);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const saveCaseNote = async () => {
    if (!selectedConversationId) return;
    setNoteSaving(true);
    try {
      await saveConversationCaseNote(selectedConversationId, caseStatus, privateNote);
      setNoteSaved(true);
      setTimeout(() => setNoteSaved(false), 2500);
    } finally {
      setNoteSaving(false);
    }
  };

  const openConversationModal = async (conversation: Conversation) => {
    setSelectedConversationId(conversation.id);
    setModalConversation(conversation);
    setModalLoading(true);
    setModalError(null);
    setModalMessages([]);

    const { data, error } = await getBrowserClient()
      .from('conversation_messages')
      .select('id, role, content, created_at')
      .eq('conversation_id', conversation.id)
      .order('created_at', { ascending: true });

    if (error) {
      setModalError('Impossible de charger cette conversation.');
      setModalLoading(false);
      return;
    }

    setModalMessages((data ?? []) as ConversationMessageRow[]);
    setModalLoading(false);
  };

  const selectStyle: React.CSSProperties = {
    padding: '8px 12px', borderRadius: '9px', outline: 'none',
    background: 'rgba(37,99,235,0.04)', border: '1px solid rgba(201,168,76,0.22)',
    color: '#0D1B3E', fontSize: '12.5px',
    fontFamily: 'var(--font-body)', cursor: 'pointer',
  };

  if (loading) return (
    <AppShell>
      <div className="page-shell" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh' }}>
        <span style={{ color: 'rgba(201,168,76,0.45)', fontSize: '13px' }}>Chargement…</span>
      </div>
    </AppShell>
  );

  if (!profile) return (
    <AppShell>
      <div className="page-shell">
        <p style={{ color: '#EF4444' }}>Utilisateur introuvable.</p>
      </div>
    </AppShell>
  );

  const initials = profile.full_name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2) || 'U';

  return (
    <AppShell>
      <div className="page-shell">

        {/* Back */}
        <button onClick={() => router.push('/admin/users')} style={{
          marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '6px',
          background: 'none', border: 'none', cursor: 'pointer',
          color: 'rgba(201,168,76,0.55)', fontSize: '12.5px',
          padding: 0, fontFamily: 'var(--font-body)',
        }}>
          ← Retour aux utilisateurs
        </button>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.6fr', gap: '20px', alignItems: 'start' }}>

          {/* ── Left: Profile card ── */}
          <div style={{
            background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.10)',
            borderRadius: '16px', backdropFilter: 'blur(20px)', padding: '28px 24px',
          }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '24px' }}>
              <div style={{
                width: 56, height: 56, borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(201,168,76,0.20), rgba(13,27,62,0.88))',
                border: '2px solid rgba(201,168,76,0.35)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: '18px', fontWeight: 700, color: '#C9A84C',
              }}>{initials}</div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: '16px', fontWeight: 600, color: '#0D1B3E' }}>{profile.full_name}</div>
                {profile.email && <div style={{ fontSize: '11px', color: 'rgba(13,27,62,0.40)', marginTop: '6px' }}>{profile.email}</div>}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ fontSize: '10.5px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', display: 'block', marginBottom: '6px' }}>PLAN</label>
                <select value={plan} onChange={e => setPlan(e.target.value)} style={selectStyle}>
                  {PLAN_OPTIONS.map(p => <option key={p} value={p}>{p.toUpperCase()}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '6px', borderTop: '1px solid rgba(201,168,76,0.08)', fontSize: '12px', color: 'rgba(13,27,62,0.45)' }}>
                <span>Inscrit : {new Date(profile.created_at).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}</span>
                <span>{convos.length} conversation{convos.length !== 1 ? 's' : ''}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', paddingTop: '6px', borderTop: '1px solid rgba(201,168,76,0.08)', fontSize: '12px', color: 'rgba(13,27,62,0.50)' }}>
                <span>Téléphone : {profile.phone || '—'}</span>
                <span>Ville : {profile.city || '—'}</span>
                <span>Langue : {profile.preferred_language === 'ar' ? 'Arabe' : profile.preferred_language === 'fr' ? 'Français' : '—'}</span>
                <span>Sujet principal : {profile.primary_legal_need || '—'}</span>
              </div>
              <button onClick={saveChanges} disabled={saving} style={{
                padding: '10px', borderRadius: '10px', cursor: saving ? 'not-allowed' : 'pointer',
                background: saved ? 'rgba(16,185,129,0.18)' : 'rgba(201,168,76,0.16)',
                border: `1px solid ${saved ? 'rgba(16,185,129,0.35)' : 'rgba(201,168,76,0.35)'}`,
                color: saved ? '#6EE7B7' : '#C9A84C',
                fontSize: '13px', fontWeight: 500, transition: 'all 0.2s',
              }}>
                {saving ? 'Enregistrement…' : saved ? '✓ Sauvegardé' : 'Enregistrer les modifications'}
              </button>
            </div>
          </div>

          {/* ── Right: Conversation history ── */}
          <div style={{
            background: 'rgba(255,255,255,0.80)', border: '1px solid rgba(37,99,235,0.10)',
            borderRadius: '16px', backdropFilter: 'blur(20px)', overflow: 'hidden',
          }}>
            <div style={{ padding: '18px 20px', borderBottom: '1px solid rgba(201,168,76,0.10)' }}>
              <h2 style={{ fontSize: '14px', fontWeight: 500, color: '#0D1B3E' }}>
                Conversations récentes
              </h2>
            </div>
            {convos.length === 0 ? (
              <div style={{ padding: '32px', textAlign: 'center', color: 'rgba(13,27,62,0.40)', fontSize: '13px' }}>
                Aucune conversation
              </div>
            ) : (
              convos.map((conv, i) => (
                <div key={conv.id} style={{
                  padding: '12px 20px',
                  borderBottom: i < convos.length - 1 ? '1px solid rgba(201,168,76,0.06)' : 'none',
                  display: 'flex', alignItems: 'center', gap: '12px',
                  cursor: 'pointer',
                  background: selectedConversationId === conv.id ? 'rgba(201,168,76,0.08)' : 'transparent',
                }} onClick={() => openConversationModal(conv)}>
                  <div
                    style={{ flex: 1, minWidth: 0 }}
                  >
                    <p style={{ fontSize: '13px', fontWeight: 500, color: '#0D1B3E', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginBottom: '2px' }}>
                      {conv.title}
                    </p>
                    <div style={{ display: 'flex', gap: '10px', fontSize: '11px', color: 'rgba(13,27,62,0.40)' }}>
                      <span>{conv.message_count} msg</span>
                      <span>·</span>
                      <span>{timeAgo(conv.updated_at)}</span>
                      {conv.language === 'ar' && <span style={{ color: 'rgba(201,168,76,0.55)' }}>ع</span>}
                      {handoffsByConversation[conv.id]?.status && (
                        <span style={{ color: '#C9A84C' }}>
                          • suivi: {handoffsByConversation[conv.id].status}
                        </span>
                      )}
                    </div>
                    {conv.last_message && (
                      <p style={{ fontSize: '11px', color: 'rgba(13,27,62,0.35)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {conv.last_message}
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}

            <div style={{ borderTop: '1px solid rgba(201,168,76,0.10)', padding: '16px 20px' }}>
              <h3 style={{ fontSize: '13px', fontWeight: 600, color: '#0D1B3E', marginBottom: '10px' }}>
                Suivi avocat (privé)
              </h3>

              {!selectedConversationId ? (
                <p style={{ fontSize: '12px', color: 'rgba(13,27,62,0.45)' }}>Sélectionnez une conversation pour ajouter des notes.</p>
              ) : noteLoading ? (
                <p style={{ fontSize: '12px', color: 'rgba(201,168,76,0.55)' }}>Chargement des notes…</p>
              ) : (
                <>
                  <label style={{ display: 'block', fontSize: '10.5px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    STATUT DU DOSSIER
                  </label>
                  <select
                    value={caseStatus}
                    onChange={e => setCaseStatus(e.target.value as CaseStatus)}
                    style={{
                      width: '100%',
                      marginBottom: '10px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid rgba(201,168,76,0.25)',
                      background: 'rgba(37,99,235,0.04)',
                      color: '#0D1B3E',
                      fontSize: '12px',
                    }}
                  >
                    {CASE_STATUS_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>

                  <label style={{ display: 'block', fontSize: '10.5px', color: 'rgba(201,168,76,0.55)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                    NOTE PRIVÉE AVOCAT
                  </label>
                  <textarea
                    rows={4}
                    value={privateNote}
                    onChange={e => setPrivateNote(e.target.value)}
                    placeholder="Points juridiques, prochaines actions, rappel client..."
                    style={{
                      width: '100%',
                      boxSizing: 'border-box',
                      padding: '10px 12px',
                      borderRadius: '10px',
                      border: '1px solid rgba(201,168,76,0.2)',
                      background: 'rgba(37,99,235,0.04)',
                      color: '#0D1B3E',
                      fontSize: '12.5px',
                      resize: 'vertical',
                    }}
                  />

                  <button
                    onClick={saveCaseNote}
                    disabled={noteSaving}
                    style={{
                      marginTop: '10px',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      cursor: noteSaving ? 'not-allowed' : 'pointer',
                      background: noteSaved ? 'rgba(16,185,129,0.18)' : 'rgba(201,168,76,0.16)',
                      border: `1px solid ${noteSaved ? 'rgba(16,185,129,0.35)' : 'rgba(201,168,76,0.35)'}`,
                      color: noteSaved ? '#6EE7B7' : '#C9A84C',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    {noteSaving ? 'Sauvegarde…' : noteSaved ? '✓ Note sauvegardée' : 'Sauvegarder la note'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>

      </div>

      {modalConversation && (
        <div
          onClick={() => setModalConversation(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 80,
            background: 'rgba(0,0,0,0.62)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              width: 'min(860px, 100%)',
              maxHeight: '82vh',
              background: 'rgba(255,255,255,0.96)',
              border: '1px solid rgba(37,99,235,0.15)',
              borderRadius: '14px',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
          >
            <div style={{
              padding: '14px 16px',
              borderBottom: '1px solid rgba(201,168,76,0.14)',
              display: 'flex',
              justifyContent: 'space-between',
              gap: '8px',
              alignItems: 'center',
            }}>
              <div>
                <h3 style={{ fontSize: '14px', color: '#0D1B3E', fontWeight: 600 }}>
                  {modalConversation.title}
                </h3>
                <p style={{ fontSize: '11px', color: 'rgba(13,27,62,0.45)', marginTop: '2px' }}>
                  {modalConversation.message_count} messages • mise a jour {timeAgo(modalConversation.updated_at)}
                </p>
              </div>
              <button
                onClick={() => setModalConversation(null)}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: '8px',
                  border: '1px solid rgba(37,99,235,0.15)',
                  background: 'rgba(37,99,235,0.04)',
                  color: '#0D1B3E',
                  cursor: 'pointer',
                  fontSize: '16px',
                  lineHeight: 1,
                }}
              >
                ×
              </button>
            </div>

            <div style={{ padding: '14px 16px', overflowY: 'auto' }}>
              {modalLoading && (
                <p style={{ fontSize: '12px', color: 'rgba(201,168,76,0.60)' }}>Chargement de la conversation…</p>
              )}

              {!modalLoading && modalError && (
                <p style={{ fontSize: '12px', color: '#FCA5A5' }}>{modalError}</p>
              )}

              {!modalLoading && !modalError && modalMessages.length === 0 && (
                <p style={{ fontSize: '12px', color: 'rgba(13,27,62,0.45)' }}>Aucun message dans cette conversation.</p>
              )}

              {!modalLoading && !modalError && modalMessages.length > 0 && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {modalMessages.map(message => {
                    const userMessage = message.role === 'user';
                    return (
                      <div key={message.id} style={{ display: 'flex', justifyContent: userMessage ? 'flex-end' : 'flex-start' }}>
                        <div style={{
                          maxWidth: '82%',
                          padding: '10px 12px',
                          borderRadius: userMessage ? '12px 4px 12px 12px' : '4px 12px 12px 12px',
                          border: userMessage ? '1px solid rgba(201,168,76,0.40)' : '1px solid rgba(37,99,235,0.12)',
                          background: userMessage ? 'rgba(201,168,76,0.16)' : 'rgba(37,99,235,0.05)',
                        }}>
                          <p style={{ fontSize: '12.5px', color: '#0D1B3E', whiteSpace: 'pre-wrap', lineHeight: 1.6 }}>
                            {message.content}
                          </p>
                          <p style={{ marginTop: '6px', fontSize: '10px', color: 'rgba(13,27,62,0.45)' }}>
                            {message.role === 'user' ? 'Client' : 'Assistant'} • {new Date(message.created_at).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
