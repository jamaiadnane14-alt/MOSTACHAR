'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { listClientHandoffs, type ClientHandoffItem, type HandoffStatus } from '@/lib/case-management';
import { useAuth } from '@/hooks/useAuth';
import { signOut } from '@/lib/auth';

export interface Appointment {
  id: string;
  user_id: string;
  title: string;
  scheduled_at: string;
  created_at: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

const STATUS_LABEL: Record<HandoffStatus, string> = {
  requested: 'En attente',
  in_review: 'En cours',
  resolved: 'Traitée',
  closed: 'Clôturée',
};

function statusStyle(status: HandoffStatus): { bg: string; color: string; border: string } {
  if (status === 'requested') return { bg: '#FEF3C7', color: '#9A6D00', border: '#FDE68A' };
  if (status === 'in_review') return { bg: '#f5ecce', color: '#a88632', border: '#e4cf8e' };
  if (status === 'resolved') return { bg: '#D1FAE5', color: '#0F766E', border: '#86EFAC' };
  return { bg: '#E5E7EB', color: '#374151', border: '#D1D5DB' };
}

function formatDate(date: string) {
  return new Date(date).toLocaleString('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function ClientInboxPage() {
  const router = useRouter();
  const { user, profile } = useAuth();
  const [items, setItems] = useState<ClientHandoffItem[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [appointmentsLoading, setAppointmentsLoading] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [bookingTitle, setBookingTitle] = useState('');
  const [bookingDate, setBookingDate] = useState('');
  const [bookingTime, setBookingTime] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const loadHandoffs = async () => {
    try {
      const rows = await listClientHandoffs();
      setItems(rows);
    } finally {
      setLoading(false);
    }
  };

  const loadAppointments = async () => {
    if (!user?.id) return;
    setAppointmentsLoading(true);
    try {
      const res = await fetch('/api/client/appointments');
      if (res.ok) {
        const data = await res.json();
        setAppointments(data || []);
      }
    } finally {
      setAppointmentsLoading(false);
    }
  };

  useEffect(() => {
    loadHandoffs();
    loadAppointments();
  }, [user?.id]);

  const handleBookAppointment = async () => {
    if (!bookingTitle.trim() || !bookingDate || !bookingTime) {
      alert('Veuillez remplir tous les champs.');
      return;
    }

    setBookingSubmitting(true);
    try {
      const scheduled_at = new Date(`${bookingDate}T${bookingTime}`).toISOString();
      const res = await fetch('/api/client/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: bookingTitle.trim(),
          scheduled_at,
        }),
      });

      if (res.ok) {
        setBookingTitle('');
        setBookingDate('');
        setBookingTime('');
        setShowBookingModal(false);
        await loadAppointments();
      } else {
        const errData = await res.json().catch(() => ({}));
        const errorMsg = errData.error || 'Erreur lors de la réservation.';
        console.error('Booking error:', errorMsg, errData);
        alert(errorMsg);
      }
    } catch (err) {
      console.error('Booking request error:', err);
      alert('Erreur réseau lors de la réservation.');
    } finally {
      setBookingSubmitting(false);
    }
  };

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 640);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const handleSignOut = async () => {
    await signOut();
    router.push('/client/login');
  };

  return (
    <div style={{ minHeight: '100vh', background: '#F9F7F2', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header
        style={{
          padding: isMobile ? '10px 12px' : '0 20px',
          minHeight: 56,
          background: '#fff',
          borderBottom: '1px solid #E5E7EB',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: isMobile ? 8 : 12,
          flexWrap: isMobile ? 'wrap' : 'nowrap',
          position: 'sticky',
          top: 0,
          zIndex: 10,
          boxShadow: '0 1px 8px rgba(0,0,0,0.06)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '20px', fontWeight: 700, color: '#1a1a2e', direction: 'rtl' }}>المستشار</span>
          <span
            style={{
              fontSize: '10px',
              color: '#9CA3AF',
              letterSpacing: '0.16em',
              background: '#F3F4F6',
              padding: '2px 8px',
              borderRadius: '4px',
            }}
          >
            JURIDIQUE
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          <button
            onClick={() => router.push('/client/chat')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              background: '#F9F7F2',
              border: '1px solid #E5E7EB',
              color: '#6B7280',
              fontSize: isMobile ? '11.5px' : '12.5px',
              fontWeight: 500,
            }}
          >
            Chat
          </button>
          <button
            onClick={() => router.push('/client/history')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              background: '#F9F7F2',
              border: '1px solid #E5E7EB',
              color: '#6B7280',
              fontSize: isMobile ? '11.5px' : '12.5px',
              fontWeight: 500,
            }}
          >
            Historique
          </button>
          <button
            onClick={() => router.push('/client/chat?suivi=1')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              background: '#F9F7F2',
              border: '1px solid #E5E7EB',
              color: '#6B7280',
              fontSize: isMobile ? '11.5px' : '12.5px',
              fontWeight: 500,
            }}
          >
            Suivi
          </button>
          <div
            style={{
              width: 32,
              height: 32,
              borderRadius: '50%',
              background: '#C9A84C',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '12px',
              fontWeight: 700,
            }}
          >
            {initials}
          </div>
          <button
            onClick={handleSignOut}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', padding: '4px' }}
            title="Se déconnecter"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
          </button>
        </div>
      </header>

      <div style={{ maxWidth: 840, margin: '0 auto', padding: '32px 16px' }}>
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>Inbox avocat</h1>
          <p style={{ fontSize: '13px', color: '#6B7280' }}>Suivez l'etat de vos demandes de suivi.</p>
        </div>

        {loading && <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '48px', fontSize: '14px' }}>Chargement...</div>}

        {!loading && items.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px 16px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: '14px' }}>
            <div style={{ fontSize: '38px', marginBottom: '10px' }}>📭</div>
            <p style={{ color: '#6B7280', fontSize: '14px' }}>Aucune demande pour le moment.</p>
            <button
              onClick={() => router.push('/client/chat')}
              style={{
                marginTop: '14px',
                padding: '10px 18px',
                borderRadius: '10px',
                border: 'none',
                background: '#C9A84C',
                color: '#fff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Ouvrir le chat
            </button>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {items.map(item => {
            const status = statusStyle(item.status);
            return (
              <div
                key={item.id}
                style={{
                  background: '#fff',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  border: '1px solid #E5E7EB',
                  display: 'grid',
                  gridTemplateColumns: '1fr auto',
                  gap: '10px',
                  alignItems: 'center',
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <p
                    style={{
                      fontSize: '14px',
                      fontWeight: 600,
                      color: '#111827',
                      marginBottom: '4px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.conversation_title || 'Conversation'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#6B7280', marginBottom: '5px' }}>{item.reason}</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        borderRadius: '999px',
                        padding: '2px 9px',
                        background: item.priority === 'urgent' ? '#FEE2E2' : '#FEF3C7',
                        color: item.priority === 'urgent' ? '#B91C1C' : '#9A6D00',
                        border: `1px solid ${item.priority === 'urgent' ? '#FCA5A5' : '#FDE68A'}`,
                      }}
                    >
                      {item.priority === 'urgent' ? 'Urgente' : 'Normale'}
                    </span>
                    <span style={{ fontSize: '11px', color: '#9CA3AF' }}>{formatDate(item.requested_at)}</span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
                  <span
                    style={{
                      fontSize: '11px',
                      borderRadius: '999px',
                      padding: '3px 10px',
                      background: status.bg,
                      color: status.color,
                      border: `1px solid ${status.border}`,
                      fontWeight: 600,
                    }}
                  >
                    {STATUS_LABEL[item.status]}
                  </span>
                  <button
                    onClick={() => router.push(`/client/chat?conversation=${item.conversation_id}`)}
                    style={{
                      padding: '7px 11px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      background: '#F9F7F2',
                      border: '1px solid #E5E7EB',
                      color: '#6B7280',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    Ouvrir
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Appointments Section */}
        <div style={{ marginTop: '48px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#111827' }}>Rendez-vous</h2>
            <button
              onClick={() => setShowBookingModal(true)}
              style={{
                padding: '8px 14px',
                borderRadius: '8px',
                border: 'none',
                background: '#C9A84C',
                color: '#fff',
                fontSize: '13px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Réserver
            </button>
          </div>

          {appointmentsLoading && <div style={{ textAlign: 'center', color: '#9CA3AF', padding: '24px', fontSize: '13px' }}>Chargement...</div>}

          {!appointmentsLoading && appointments.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 16px', background: '#fff', border: '1px solid #E5E7EB', borderRadius: '12px', color: '#6B7280', fontSize: '14px' }}>
              Aucun rendez-vous pour le moment.
            </div>
          )}

          {!appointmentsLoading && appointments.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {appointments.map(apt => (
                <div
                  key={apt.id}
                  style={{
                    background: '#fff',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    border: '1px solid #E5E7EB',
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: '#111827', marginBottom: '4px' }}>{apt.title}</p>
                    <p style={{ fontSize: '12px', color: '#6B7280' }}>
                      {new Date(apt.scheduled_at).toLocaleString('fr-FR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </p>
                  </div>
                  <span
                    style={{
                      fontSize: '11px',
                      borderRadius: '999px',
                      padding: '3px 9px',
                      background: apt.status === 'confirmed' ? '#D1FAE5' : apt.status === 'pending' ? '#FEF3C7' : '#E5E7EB',
                      color: apt.status === 'confirmed' ? '#0F766E' : apt.status === 'pending' ? '#9A6D00' : '#6B7280',
                      fontWeight: 600,
                    }}
                  >
                    {apt.status === 'confirmed' ? 'Confirmé' : apt.status === 'pending' ? 'En attente' : 'Annulé'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Booking Modal */}
      {showBookingModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
          }}
          onClick={() => !bookingSubmitting && setShowBookingModal(false)}
        >
          <div
            style={{
              background: '#fff',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: 400,
              width: '90%',
              boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginBottom: '16px' }}>Réserver un rendez-vous</h3>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>
                Objet
              </label>
              <input
                type="text"
                value={bookingTitle}
                onChange={e => setBookingTitle(e.target.value)}
                placeholder="Ex: Consultation juridique"
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>
                Date
              </label>
              <input
                type="date"
                value={bookingDate}
                onChange={e => setBookingDate(e.target.value)}
                min={new Date().toISOString().split('T')[0]}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#6B7280', marginBottom: '4px' }}>
                Heure
              </label>
              <input
                type="time"
                value={bookingTime}
                onChange={e => setBookingTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={() => setShowBookingModal(false)}
                disabled={bookingSubmitting}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid #E5E7EB',
                  background: '#F9F7F2',
                  color: '#6B7280',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: bookingSubmitting ? 'not-allowed' : 'pointer',
                  opacity: bookingSubmitting ? 0.6 : 1,
                }}
              >
                Annuler
              </button>
              <button
                onClick={handleBookAppointment}
                disabled={bookingSubmitting}
                style={{
                  flex: 1,
                  padding: '10px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#C9A84C',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: bookingSubmitting ? 'not-allowed' : 'pointer',
                  opacity: bookingSubmitting ? 0.6 : 1,
                }}
              >
                {bookingSubmitting ? 'Création...' : 'Réserver'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
