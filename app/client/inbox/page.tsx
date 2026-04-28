'use client';
import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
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

interface UnavailableSlot {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  status?: 'available' | 'busy';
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
  const [showUnavailableModal, setShowUnavailableModal] = useState(false);
  const [knownUnavailableSlots, setKnownUnavailableSlots] = useState<UnavailableSlot[]>([]);
  const [conflictUnavailableSlots, setConflictUnavailableSlots] = useState<UnavailableSlot[]>([]);

  const displayName = profile?.full_name || user?.email?.split('@')[0] || '';
  const initials = displayName ? displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2) : 'U';

  const loadHandoffs = useCallback(async () => {
    try {
      const rows = await listClientHandoffs();
      setItems(rows);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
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
  }, [user?.id]);

  const loadUnavailableSlots = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch('/api/client/appointments?view=unavailable');
      if (!res.ok) return;
      const data = await res.json();
      setKnownUnavailableSlots(Array.isArray(data) ? (data as UnavailableSlot[]) : []);
    } catch {
      // Keep empty slots list on network errors.
      setKnownUnavailableSlots([]);
    }
  }, [user?.id]);

  useEffect(() => {
    loadHandoffs();
    loadAppointments();
    loadUnavailableSlots();
  }, [loadHandoffs, loadAppointments, loadUnavailableSlots]);

  useEffect(() => {
    if (!showBookingModal) return;
    loadUnavailableSlots();
  }, [showBookingModal, loadUnavailableSlots]);

  const isSlotUnavailable = (dateText: string, timeText: string, slots: UnavailableSlot[]) => {
    if (!dateText || !timeText) return false;
    const point = new Date(`${dateText}T${timeText}:00`);
    if (Number.isNaN(point.getTime())) return false;

    return slots.some(slot => {
      const start = new Date(slot.start_time);
      const end = new Date(slot.end_time);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
      return point.getTime() >= start.getTime() && point.getTime() < end.getTime();
    });
  };

  const blockedRangesForSelectedDate = bookingDate
    ? knownUnavailableSlots.filter(slot => {
        const dayStart = new Date(`${bookingDate}T00:00:00`);
        const dayEnd = new Date(`${bookingDate}T23:59:59.999`);
        const start = new Date(slot.start_time);
        const end = new Date(slot.end_time);
        if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return false;
        return end.getTime() > dayStart.getTime() && start.getTime() <= dayEnd.getTime();
      })
    : [];

  const timeOptions = Array.from({ length: 48 }, (_, i) => {
    const hours = String(Math.floor(i / 2)).padStart(2, '0');
    const minutes = i % 2 === 0 ? '00' : '30';
    return `${hours}:${minutes}`;
  });

  const handleBookAppointment = async () => {
    if (!bookingTitle.trim() || !bookingDate || !bookingTime) {
      alert(t('clientInbox.fillAllFields', 'Veuillez remplir tous les champs.'));
      return;
    }

    if (isSlotUnavailable(bookingDate, bookingTime, knownUnavailableSlots)) {
      setConflictUnavailableSlots(knownUnavailableSlots);
      setShowBookingModal(false);
      setShowUnavailableModal(true);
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
        setShowUnavailableModal(false);
        setConflictUnavailableSlots([]);
        await loadAppointments();
        await loadUnavailableSlots();
      } else {
        const errData = await res.json().catch(() => ({}));

        if (errData?.code === 'UNAVAILABLE_SLOT') {
          const slots = Array.isArray(errData.unavailable_slots)
            ? (errData.unavailable_slots as UnavailableSlot[])
            : [];

          setConflictUnavailableSlots(slots);
          setKnownUnavailableSlots(slots);
          setShowBookingModal(false);
          setShowUnavailableModal(true);
          return;
        }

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

  const formatSlotRange = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
      return `${start} - ${end}`;
    }

    return `${startDate.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    })} • ${startDate.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })} - ${endDate.toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit',
    })}`;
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
          <Image
            src="/images/app-logo.svg"
            alt="Al Moustachaar"
            width={6528}
            height={2724}
            priority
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
                      color: apt.status === 'confirmed' ? '#34d399' : apt.status === 'pending' ? '#C9A84C' : 'rgba(255,255,255,0.85)',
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
                className="booking-modal-field"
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
                  background: '#fff',
                  color: '#111827',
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
                className="booking-modal-field booking-modal-date"
                value={bookingDate}
                onChange={e => {
                  setBookingDate(e.target.value);
                  setBookingTime('');
                }}
                min={new Date().toISOString().split('T')[0]}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(201,168,76,0.20)',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                  background: '#fff',
                  color: '#111827',
                }}
                disabled={bookingSubmitting}
              />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 500, color: '#fff', marginBottom: '4px' }}>
                {t('clientInbox.bookModal.time', 'Heure')}
              </label>
              <select
                className="booking-modal-field booking-modal-time-select"
                value={bookingTime}
                onChange={e => setBookingTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '8px',
                  border: '1px solid rgba(201,168,76,0.20)',
                  fontSize: '13px',
                  boxSizing: 'border-box',
                  background: '#fff',
                  color: '#111827',
                }}
                disabled={bookingSubmitting || !bookingDate}
              >
                <option value="" style={{ color: '#6B7280' }}>
                  {t('clientInbox.bookModal.pickTime', 'Choisir une heure')}
                </option>
                {timeOptions.map(time => {
                  const blocked = isSlotUnavailable(bookingDate, time, knownUnavailableSlots);
                  return (
                    <option
                      key={time}
                      value={time}
                      disabled={blocked}
                      style={{
                        color: blocked ? '#9CA3AF' : '#111827',
                        background: blocked ? '#F3F4F6' : '#FFFFFF',
                      }}
                    >
                      {blocked ? `${time} (${t('clientInbox.unavailable', 'Indisponible')})` : time}
                    </option>
                  );
                })}
              </select>

              {blockedRangesForSelectedDate.length > 0 && (
                <div
                  style={{
                    marginTop: '8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    maxHeight: '160px',
                    overflowY: 'auto',
                    paddingRight: '4px',
                  }}
                >
                  <p style={{ margin: 0, fontSize: '11px', color: 'rgba(255,255,255,0.75)' }}>
                    {t('clientInbox.bookModal.blockedTitle', 'Créneaux indisponibles pour cette date:')}
                  </p>
                  {blockedRangesForSelectedDate.map(slot => (
                    <span
                      key={slot.id}
                      style={{
                        fontSize: '11px',
                        borderRadius: '999px',
                        padding: '3px 10px',
                        background: 'rgba(201,168,76,0.15)',
                        color: '#C9A84C',
                        border: '1px solid rgba(201,168,76,0.28)',
                        width: 'fit-content',
                      }}
                    >
                      {formatSlotRange(slot.start_time, slot.end_time)}
                    </span>
                  ))}
                </div>
              )}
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

      {/* Unavailable Slots Modal */}
      {showUnavailableModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 60,
          }}
          onClick={() => setShowUnavailableModal(false)}
        >
          <div
            style={{
              background: 'rgba(22,34,54,0.92)',
              borderRadius: '14px',
              padding: '22px',
              maxWidth: 560,
              width: '92%',
              border: '1px solid rgba(201,168,76,0.25)',
              boxShadow: '0 10px 40px rgba(0,0,0,0.22)',
            }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#f0f4f8', marginBottom: '10px' }}>
              {t('clientInbox.unavailableModal.title', 'Créneau indisponible')}
            </h3>
            <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.82)', marginBottom: '12px' }}>
              {t('clientInbox.unavailableModal.subtitle', 'Ce créneau est déjà bloqué. Voici les périodes actuellement indisponibles :')}
            </p>

            <div
              style={{
                maxHeight: 280,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                marginBottom: '14px',
              }}
            >
              {conflictUnavailableSlots.length === 0 && (
                <div
                  style={{
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: '10px',
                    padding: '12px',
                    color: 'rgba(255,255,255,0.75)',
                    fontSize: '13px',
                  }}
                >
                  {t('clientInbox.unavailableModal.empty', 'Aucune plage indisponible trouvée pour le moment.')}
                </div>
              )}

              {conflictUnavailableSlots.map(slot => (
                <div
                  key={slot.id}
                  style={{
                    border: '1px solid rgba(201,168,76,0.24)',
                    borderRadius: '10px',
                    padding: '10px 12px',
                    background: 'rgba(201,168,76,0.10)',
                  }}
                >
                  <div style={{ color: '#f0f4f8', fontSize: '13px', fontWeight: 600, marginBottom: '3px' }}>
                    {slot.title || t('clientInbox.unavailableModal.defaultTitle', 'Indisponible')}
                  </div>
                  <div style={{ color: 'rgba(255,255,255,0.82)', fontSize: '12px' }}>
                    {formatSlotRange(slot.start_time, slot.end_time)}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => {
                  setShowUnavailableModal(false);
                  setShowBookingModal(true);
                }}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: '1px solid rgba(201,168,76,0.30)',
                  background: 'transparent',
                  color: '#f0f4f8',
                  fontSize: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {t('clientInbox.unavailableModal.pickAnother', 'Choisir un autre horaire')}
              </button>
              <button
                onClick={() => setShowUnavailableModal(false)}
                style={{
                  padding: '9px 12px',
                  borderRadius: '8px',
                  border: 'none',
                  background: '#C9A84C',
                  color: '#fff',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {t('clientInbox.unavailableModal.close', 'Fermer')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
