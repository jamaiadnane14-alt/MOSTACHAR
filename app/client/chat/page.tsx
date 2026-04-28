'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Plus, Clock, Inbox, LogOut, MessageSquare, X, Calendar } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

import { useChat } from '@/hooks/useChat';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';
import {
  getConversationHandoff,
  listClientHandoffs,
  requestLawyerHandoff,
  type ClientHandoffItem,
  type HandoffPriority,
  type HandoffStatus,
} from '@/lib/case-management';

import AppShell from '@/components/layout/AppShell';
import TopBar from '@/components/layout/TopBar';
import ChatContainer from '@/components/chat/ChatContainer';
import ChatInput from '@/components/chat/ChatInput';

const HANDOFF_LABEL: Record<HandoffStatus, string> = {
  requested: 'Avocat: en attente',
  in_review: 'Avocat: en cours',
  resolved:  'Avocat: traitée',
  closed:    'Avocat: clôturée',
};

const HANDOFF_UPDATE_LABEL: Record<HandoffStatus, string> = {
  requested: 'Demande envoyée',
  in_review: 'En cours chez l\'avocat',
  resolved: 'Suivi traité',
  closed: 'Suivi clôturé',
};

function ClientTopBar({ 
  handoffStatus, 
  onNewChat, 
  onSuivi, 
  hasMessages 
}: { 
  handoffStatus: HandoffStatus | null;
  onNewChat: () => void;
  onSuivi: () => void;
  hasMessages: boolean;
}) {
  const router = useRouter();
  const { profile } = useAuth();
  const isResolved = handoffStatus === 'resolved' || handoffStatus === 'closed';

  const displayName = profile?.full_name?.trim() || profile?.email || 'Client';
  const initials = displayName.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  const navItemStyle = (active = false) => ({
    display: 'flex', alignItems: 'center', gap: 7,
    padding: '8px 16px', borderRadius: 10,
    background: active ? 'rgba(30, 58, 138, 0.06)' : 'transparent',
    color: active ? '#1e3a8a' : '#64748b',
    fontSize: '13px', fontFamily: "'DM Sans', sans-serif", fontWeight: 700,
    textDecoration: 'none', transition: 'all 0.2s',
    border: 'none', cursor: 'pointer',
  });

  return (
    <TopBar 
      centerContent={
        <nav style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          {hasMessages && (
            <button onClick={onNewChat} style={navItemStyle()}>
              <Plus size={18} strokeWidth={2.2} />
              Nouveau chat
            </button>
          )}
          <button onClick={onSuivi} style={navItemStyle()}>
            <MessageSquare size={18} strokeWidth={2.2} />
            Suivi
          </button>
          <Link href="/client/history" style={navItemStyle()}>
            <Clock size={18} strokeWidth={2.2} />
            Historique
          </Link>
          <Link href="/client/inbox" style={navItemStyle()}>
            <Inbox size={18} strokeWidth={2.2} />
            Inbox avocat
          </Link>
        </nav>
      }
      rightContent={
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
           {handoffStatus && (
              <span style={{
                fontSize: '10px', fontWeight: 800, padding: '4px 12px',
                borderRadius: 999, whiteSpace: 'nowrap',
                background: isResolved ? 'rgba(16,185,129,0.08)' : 'rgba(201,168,76,0.08)',
                border: `1px solid ${isResolved ? 'rgba(16,185,129,0.15)' : 'rgba(201,168,76,0.15)'}`,
                color: isResolved ? '#059669' : '#854d0e',
              }}>
                {HANDOFF_LABEL[handoffStatus].toUpperCase()}
              </span>
            )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
             <span style={{ fontSize: '13px', color: '#1e293b', fontWeight: 700 }}>{displayName}</span>
             <div style={{
                width: 32, height: 32, borderRadius: 10,
                background: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: '0 4px 10px rgba(30,58,138,0.2)'
              }}>
                <span style={{ fontFamily: "'Playfair Display', serif", fontSize: '12px', fontWeight: 700, color: '#fff' }}>
                  {initials}
                </span>
              </div>
              <button 
                onClick={async () => { await signOut(); router.push('/client/login'); }}
                style={{ background: 'rgba(0,0,0,0.03)', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 6, borderRadius: 8 }}
              >
                <LogOut size={16} />
              </button>
          </div>
        </div>
      }
    />
  );
}

export default function ClientChatPage() {
  const { messages, loading, conversationId, sendMessage, clearChat, bottomRef } = useChat();
  const [input, setInput] = useState('');
  
  // Handoff states
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [handoffReason, setHandoffReason] = useState('');
  const [handoffPriority, setHandoffPriority] = useState<HandoffPriority>('normal');
  const [handoffSubmitting, setHandoffSubmitting] = useState(false);
  const [handoffStatus, setHandoffStatus] = useState<HandoffStatus | null>(null);
  const [handoffMessage, setHandoffMessage] = useState('');

  // Follow-up states
  const [followUpOpen, setFollowUpOpen] = useState(false);
  const [appointmentAt, setAppointmentAt] = useState('');
  const [appointmentNote, setAppointmentNote] = useState('');
  const [appointmentPriority] = useState<HandoffPriority>('normal');
  const [, setFollowUpLoading] = useState(false);
  const [followUpItems, setFollowUpItems] = useState<ClientHandoffItem[]>([]);
  const [followUpMsg, setFollowUpMsg] = useState('');

  useEffect(() => {
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, []);

  useEffect(() => {
    if (!conversationId) { setHandoffStatus(null); setHandoffMessage(''); return; }
    getConversationHandoff(conversationId)
      .then(data => setHandoffStatus(data?.status ?? null))
      .catch(() => setHandoffStatus(null));
  }, [conversationId]);

  useEffect(() => {
    if (!followUpOpen) return;
    setFollowUpLoading(true);
    listClientHandoffs()
      .then(setFollowUpItems)
      .catch(() => setFollowUpItems([]))
      .finally(() => setFollowUpLoading(false));
  }, [followUpOpen, conversationId]);

  const handleSend = async () => {
    const q = input.trim();
    if (!q || loading) return;
    setInput('');
    await sendMessage(q);
  };

  const submitHandoff = async () => {
    if (!conversationId) { setHandoffMessage('Envoyez un premier message.'); return; }
    setHandoffSubmitting(true);
    try {
      const result = await requestLawyerHandoff(conversationId, handoffReason, handoffPriority);
      setHandoffMessage(result.message);
      if (result.ok) {
        setHandoffStatus(result.status ?? 'requested');
        setHandoffOpen(false);
        setHandoffReason('');
      }
    } finally { setHandoffSubmitting(false); }
  };

  const submitFollowUpBooking = async () => {
    if (!conversationId || !appointmentAt) return;
    setHandoffSubmitting(true);
    try {
      const reason = `RDV le ${new Date(appointmentAt).toLocaleString('fr-FR')}. ${appointmentNote}`;
      const result = await requestLawyerHandoff(conversationId, reason, appointmentPriority);
      setFollowUpMsg(result.message);
      if (result.ok) { setAppointmentAt(''); setAppointmentNote(''); }
      const items = await listClientHandoffs();
      setFollowUpItems(items);
    } finally { setHandoffSubmitting(false); }
  };

  return (
    <AppShell 
      topBar={
        <ClientTopBar 
          handoffStatus={handoffStatus} 
          onNewChat={clearChat}
          onSuivi={() => setFollowUpOpen(true)}
          hasMessages={messages.length > 0}
        />
      }
    >
      <div style={{
        flex: 1,
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        maxWidth: '980px',
        margin: '0 auto',
      }}>
        <ChatContainer 
          messages={messages} 
          onChipClick={(q) => sendMessage(q)}
          bottomRef={bottomRef}
        />
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginBottom: 2 }}>
          <motion.button
            whileHover={{ y: -2, backgroundColor: 'rgba(30, 58, 138, 0.08)' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setHandoffOpen(true)}
            disabled={!conversationId || handoffSubmitting}
            style={{
              padding: '8px 18px', borderRadius: 12, cursor: 'pointer', border: '1px solid rgba(30, 58, 138, 0.15)',
              background: 'rgba(30, 58, 138, 0.04)', color: '#1e3a8a', fontSize: '12px', fontWeight: 800,
              transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(0,0,0,0.02)'
            }}
          >
            Demander un suivi avec l&apos;avocat
          </motion.button>
          {handoffMessage && <span style={{ fontSize: '12px', color: '#94a3b8', fontWeight: 500 }}>{handoffMessage}</span>}
        </div>

        <ChatInput value={input} onChange={setInput} onSend={handleSend} loading={loading} />
      </div>

      <AnimatePresence>
        {/* Handoff Modal */}
        {handoffOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(30, 58, 138, 0.1)', backdropFilter: 'blur(12px)' }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} style={{ background: '#fff', padding: 32, borderRadius: 24, border: '1px solid rgba(0,0,0,0.05)', width: '100%', maxWidth: 480, boxShadow: '0 40px 100px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
                <h3 style={{ color: '#1e293b', fontSize: '20px', fontFamily: "'Playfair Display', serif", fontWeight: 700 }}>Demande de suivi avocat</h3>
                <X size={20} color="#94a3b8" cursor="pointer" onClick={() => setHandoffOpen(false)} />
              </div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#1e3a8a', marginBottom: 8 }}>NIVEAU D&apos;URGENCE</label>
              <select value={handoffPriority} onChange={e => setHandoffPriority(e.target.value as HandoffPriority)} style={{ width: '100%', padding: '12px 14px', marginBottom: 20, borderRadius: 12, background: 'rgba(0,0,0,0.03)', color: '#1e293b', border: '1px solid rgba(0,0,0,0.05)', fontWeight: 600 }}>
                <option value="normal">Priorité Normale</option>
                <option value="urgent">Priorité Urgente</option>
              </select>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#1e3a8a', marginBottom: 8 }}>MOTIF DU SUIVI</label>
              <textarea value={handoffReason} onChange={e => setHandoffReason(e.target.value)} placeholder="Expliquez brièvement votre besoin..." rows={4} style={{ width: '100%', padding: '14px', borderRadius: 12, background: 'rgba(0,0,0,0.03)', color: '#1e293b', border: '1px solid rgba(0,0,0,0.05)', resize: 'none', outline: 'none', fontSize: '15px' }} />
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 24 }}>
                <button onClick={() => setHandoffOpen(false)} style={{ padding: '10px 20px', color: '#64748b', fontWeight: 700, border: 'none', background: 'transparent', cursor: 'pointer' }}>Annuler</button>
                <button onClick={submitHandoff} style={{ padding: '12px 28px', background: 'linear-gradient(135deg, #1e3a8a, #1e40af)', color: '#fff', borderRadius: 12, fontWeight: 800, border: 'none', cursor: 'pointer', boxShadow: '0 10px 25px rgba(30,58,138,0.2)' }}>Envoyer la demande</button>
              </div>
            </motion.div>
          </motion.div>
        )}

        {/* Follow-up / Appointment Modal */}
        {followUpOpen && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(30, 58, 138, 0.1)', backdropFilter: 'blur(12px)' }}>
            <motion.div initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }} style={{ background: '#fff', padding: 32, borderRadius: 28, border: '1px solid rgba(0,0,0,0.05)', width: '100%', maxWidth: 760, boxShadow: '0 40px 100px rgba(0,0,0,0.1)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                   <div style={{ width: 40, height: 40, borderRadius: 12, background: 'rgba(30,58,138,0.05)', display: 'grid', placeItems: 'center' }}><Calendar size={20} color="#1e3a8a" /></div>
                   <h3 style={{ color: '#1e293b', fontSize: '24px', fontFamily: "'Playfair Display', serif", fontWeight: 700 }}>Suivi & Rendez-vous</h3>
                </div>
                <X size={24} color="#94a3b8" cursor="pointer" onClick={() => setFollowUpOpen(false)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.2fr', gap: 32 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#1e3a8a', marginBottom: 8 }}>DATE & HEURE SOUHAITÉE</label>
                  <input type="datetime-local" value={appointmentAt} onChange={e => setAppointmentAt(e.target.value)} style={{ width: '100%', padding: '12px', marginBottom: 20, borderRadius: 12, background: 'rgba(0,0,0,0.03)', color: '#1e293b', border: '1px solid rgba(0,0,0,0.05)', fontSize: '14px', fontWeight: 600 }} />
                  <label style={{ display: 'block', fontSize: '11px', fontWeight: 800, color: '#1e3a8a', marginBottom: 8 }}>NOTES COMPLÉMENTAIRES</label>
                  <textarea value={appointmentNote} onChange={e => setAppointmentNote(e.target.value)} placeholder="Précisez l'objet du rendez-vous..." rows={3} style={{ width: '100%', padding: '14px', borderRadius: 12, background: 'rgba(0,0,0,0.03)', color: '#1e293b', border: '1px solid rgba(0,0,0,0.05)', resize: 'none', outline: 'none', fontSize: '14px' }} />
                  <button onClick={submitFollowUpBooking} style={{ width: '100%', padding: '14px', marginTop: 20, background: 'linear-gradient(135deg, #1e3a8a, #1e40af)', color: '#fff', borderRadius: 12, fontWeight: 800, border: 'none', cursor: 'pointer', boxShadow: '0 10px 25px rgba(30,58,138,0.2)' }}>Confirmer le créneau</button>
                  {followUpMsg && <p style={{ fontSize: '12px', marginTop: 12, color: '#c9a84c', fontWeight: 700, textAlign: 'center' }}>{followUpMsg}</p>}
                </div>
                <div style={{ maxHeight: 350, overflowY: 'auto', background: 'rgba(0,0,0,0.02)', padding: 20, borderRadius: 20, border: '1px solid rgba(0,0,0,0.03)' }} className="chat-scroll">
                  <h4 style={{ fontSize: '12px', fontWeight: 800, color: '#94a3b8', marginBottom: 16, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Historique des échanges</h4>
                  {followUpItems.map(item => (
                    <div key={item.id} style={{ padding: '12px 0', borderBottom: '1px solid rgba(0,0,0,0.04)' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span style={{ color: '#1e3a8a', fontWeight: 800, fontSize: '11px' }}>{HANDOFF_UPDATE_LABEL[item.status].toUpperCase()}</span>
                        <span style={{ color: '#94a3b8', fontSize: '11px', fontWeight: 600 }}>{new Date(item.updated_at).toLocaleDateString()}</span>
                      </div>
                      <p style={{ fontSize: '13px', color: '#4b5563', lineHeight: 1.5 }}>{item.reason}</p>
                    </div>
                  ))}
                  {followUpItems.length === 0 && <div style={{ textAlign: 'center', padding: 40, color: '#cbd5e1', fontSize: '13px' }}>Aucun suivi pour le moment.</div>}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
