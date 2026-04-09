'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslation } from 'react-i18next';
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
  if (status === 'requested') return { bg: 'rgba(201,168,76,0.15)', color: '#C9A84C', border: 'rgba(201,168,76,0.35)' };
  if (status === 'in_review') return { bg: '#f5ecce', color: '#a88632', border: '#e4cf8e' };
  if (status === 'resolved') return { bg: 'rgba(16,185,129,0.15)', color: '#34d399', border: 'rgba(16,185,129,0.35)' };
  return { bg: 'rgba(201,168,76,0.20)', color: '#e8ecf2', border: 'rgba(201,168,76,0.40)' };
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
  const { t } = useTranslation();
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
      alert(t('clientInbox.fillAllFields', 'Veuillez remplir tous les champs.'));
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
    <div style={{ minHeight: '100vh', background: 'transparent', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header
        style={{
          padding: isMobile ? '10px 12px' : '0 20px',
          minHeight: 56,
          background: 'rgba(22,34,54,0.70)',
          borderBottom: '1px solid rgba(201,168,76,0.20)',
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
          <img
            src="/images/app-logo.svg"
            alt="Al Moustachaar"
            style={{ height: 46, width: 'auto', display: 'block' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', width: isMobile ? '100%' : 'auto' }}>
          <button
            onClick={() => router.push('/client/chat')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              background: 'transparent',
              border: '1px solid rgba(201,168,76,0.20)',
              color: '#fff',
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
              background: 'transparent',
              border: '1px solid rgba(201,168,76,0.20)',
              color: '#fff',
              fontSize: isMobile ? '11.5px' : '12.5px',
              fontWeight: 500,
            }}
          >
            {t('clientNav.myConsultations', 'Historique')}
          </button>
          <button
            onClick={() => router.push('/client/chat?suivi=1')}
            style={{
              padding: isMobile ? '6px 10px' : '6px 14px',
              borderRadius: '8px',
              cursor: 'pointer',
              background: 'transparent',
              border: '1px solid rgba(201,168,76,0.20)',
              color: '#fff',
              fontSize: isMobile ? '11.5px' : '12.5px',
              fontWeight: 500,
            }}
          >
            {t('clientNav.followUp', 'Suivi')}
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
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'rgba(255,255,255,0.45)', padding: '4px' }}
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
          <h1 style={{ fontSize: '22px', fontWeight: 600, color: '#e8ecf2', marginBottom: '4px' }}>{t('clientInbox.title', 'Inbox avocat')}</h1>
          <p style={{ fontSize: '13px', color: '#fff' }}>{t('clientInbox.subtitle', "Suivez l'état de vos demandes de suivi.")}</p>
        </div>

        {loading && <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '48px', fontSize: '14px' }}>{t('clientInbox.loading', 'Chargement...')}</div>}

        {!loading && items.length === 0 && (
          <div style={{ textAlign: 'center', padding: '64px 16px', background: 'rgba(22,34,54,0.70)', border: '1px solid rgba(201,168,76,0.20)', borderRadius: '14px' }}>
            <div style={{ fontSize: '38px', marginBottom: '10px' }}>📭</div>
            <p style={{ color: '#fff', fontSize: '14px' }}>{t('clientInbox.noRequests', 'Aucune demande pour le moment.')}</p>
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
              {t('clientInbox.openChat', 'Ouvrir le chat')}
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
                  background: 'rgba(22,34,54,0.70)',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  border: '1px solid rgba(201,168,76,0.20)',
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
                      color: '#e8ecf2',
                      marginBottom: '4px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {item.conversation_title || 'Conversation'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#fff', marginBottom: '5px' }}>{item.reason}</p>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                    <span
                      style={{
                        fontSize: '11px',
                        borderRadius: '999px',
                        padding: '2px 9px',
                        background: item.priority === 'urgent' ? '#FEE2E2' : 'rgba(201,168,76,0.15)',
                        color: item.priority === 'urgent' ? '#B91C1C' : '#C9A84C',
                        border: `1px solid ${item.priority === 'urgent' ? '#FCA5A5' : 'rgba(201,168,76,0.35)'}`,
                      }}
                    >
                      {item.priority === 'urgent' ? t('clientInbox.urgent', 'Urgente') : t('clientInbox.normal', 'Normale')}
                    </span>
                    <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)' }}>{formatDate(item.requested_at)}</span>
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
                      background: 'transparent',
                      border: '1px solid rgba(201,168,76,0.20)',
                      color: '#fff',
                      fontSize: '12px',
                      fontWeight: 600,
                    }}
                  >
                    {t('clientInbox.open', 'Ouvrir')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Appointments Section */}
        <div style={{ marginTop: '48px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#e8ecf2' }}>{t('clientInbox.appointments', 'Rendez-vous')}</h2>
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
              {t('clientInbox.book', 'Réserver')}
            </button>
          </div>

          {appointmentsLoading && <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.45)', padding: '24px', fontSize: '13px' }}>{t('clientInbox.loading', 'Chargement...')}</div>}

          {!appointmentsLoading && appointments.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px 16px', background: 'rgba(22,34,54,0.70)', border: '1px solid rgba(201,168,76,0.20)', borderRadius: '12px', color: '#fff', fontSize: '14px' }}>
              {t('clientInbox.noAppointments', 'Aucun rendez-vous pour le moment.')}
            </div>
          )}

          {!appointmentsLoading && appointments.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {appointments.map(apt => (
                <div
                  key={apt.id}
                  style={{
                    background: 'rgba(22,34,54,0.70)',
                    borderRadius: '12px',
                    padding: '14px 16px',
                    border: '1px solid rgba(201,168,76,0.20)',
                    display: 'grid',
                    gridTemplateColumns: '1fr auto',
                    gap: '10px',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <p style={{ fontSize: '14px', fontWeight: 600, color: '#e8ecf2', marginBottom: '4px' }}>{apt.title}</p>
                    <p style={{ fontSize: '12px', color: '#fff' }}>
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
                      background: apt.status === 'confirmed' ? 'rgba(16,185,129,0.15)' : apt.status === 'pending' ? 'rgba(201,168,76,0.15)' : 'rgba(201,168,76,0.20)',
                      color: apt.status === 'confirmed' ? '#34d399' : apt.status === 'pending' ? '#C9A84C' : 'rgba(255,255,255,0.55)',
                      fontWeight: 600,
                    }}
                  >
                    {apt.status === 'confirmed' ? t('clientInbox.appointmentStatus.confirmed', 'Confirmé') : apt.status === 'pending' ? t('clientInbox.appointmentStatus.pending', 'En attente') : t('clientInbox.appointmentStatus.cancelled', 'Annulé')}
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
              background: 'rgba(22,34,54,0.70)',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: 400,
              width: '90%',
              boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#e8ecf2', marginBottom: '16px' }}>{t('clientInbox.bookModal.title', 'Réserver un rendez-vous')}</h3>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#fff', marginBottom: '4px' }}>
                {t('clientInbox.bookModal.subject', 'Objet')}
              </label>
              <input
                type="text"
                value={bookingTitle}
                onChange={e => setBookingTitle(e.target.value)}
                placeholder={t('clientInbox.bookModal.subjectPlaceholder', 'Ex: Consultation juridique')}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(201,168,76,0.20)',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#fff', marginBottom: '4px' }}>
                {t('clientInbox.bookModal.date', 'Date')}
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
                  border: '1px solid rgba(201,168,76,0.20)',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#fff', marginBottom: '4px' }}>
                {t('clientInbox.bookModal.time', 'Heure')}
              </label>
              <input
                type="time"
                value={bookingTime}
                onChange={e => setBookingTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(201,168,76,0.20)',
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
                  border: '1px solid rgba(201,168,76,0.20)',
                  background: 'transparent',
                  color: '#fff',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: bookingSubmitting ? 'not-allowed' : 'pointer',
                  opacity: bookingSubmitting ? 0.6 : 1,
                }}
              >
                {t('clientInbox.bookModal.cancel', 'Annuler')}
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
                {bookingSubmitting ? t('clientInbox.bookModal.submitting', 'Création...') : t('clientInbox.bookModal.submit', 'Réserver')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
