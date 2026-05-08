'use client';

import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

interface ConversationCardProps {
  id: string;
  clientName: string;
  lastMessage: string | null;
  updatedAt: string;
  unread?: number;
  active?: boolean;
  onClick: () => void;
}

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const date = new Date(dateStr).getTime();
  const diffMs = now - date;
  const diffMin = Math.floor(diffMs / 60000);
  const diffHr = Math.floor(diffMs / 3600000);
  const diffDay = Math.floor(diffMs / 86400000);

  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `${diffMin} min`;
  if (diffHr < 24) return `${diffHr}h`;
  if (diffDay < 7) return `${diffDay}j`;
  return new Date(dateStr).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export default function ConversationCard({
  clientName,
  lastMessage,
  updatedAt,
  unread = 0,
  active = false,
  onClick,
}: ConversationCardProps) {
  const { t } = useTranslation();
  const timeLabel = formatRelativeTime(updatedAt);

  return (
    <motion.div
      onClick={onClick}
      style={{
        display: 'flex',
        gap: '12px',
        padding: '12px 16px',
        cursor: 'pointer',
        background: active ? 'rgba(30, 58, 138, 0.06)' : 'transparent',
        borderLeft: active ? '3px solid #1e3a8a' : '3px solid transparent',
        transition: 'background 0.2s ease',
      }}
      onMouseEnter={(e) => {
        if (!active) e.currentTarget.style.background = 'rgba(30, 58, 138, 0.03)';
      }}
      onMouseLeave={(e) => {
        if (!active) e.currentTarget.style.background = 'transparent';
      }}
      whileHover={{ x: 4 }}
      transition={{ type: 'spring', stiffness: 300, damping: 25 }}
    >
      <div
        style={{
          width: '44px',
          height: '44px',
          borderRadius: '50%',
          background: active
            ? 'linear-gradient(135deg, #1e3a8a, #1e40af)'
            : 'rgba(30, 58, 138, 0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          fontSize: '14px',
          fontWeight: 700,
          color: active ? '#fff' : '#1e3a8a',
        }}
      >
        {getInitials(clientName || '?')}
      </div>

      <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '14px',
              fontWeight: active ? 700 : 600,
              color: '#1e293b',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {clientName || t('messages.unknown', 'Client')}
          </span>
          <span style={{ fontSize: '11px', color: '#94a3b8', flexShrink: 0 }}>
            {timeLabel}
          </span>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span
            style={{
              fontSize: '13px',
              color: '#64748b',
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              maxWidth: '180px',
            }}
          >
            {lastMessage || t('messages.no_messages', 'Aucun message')}
          </span>
          {unread > 0 && (
            <div
              style={{
                minWidth: '20px',
                height: '20px',
                borderRadius: '10px',
                background: '#1e3a8a',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '11px',
                fontWeight: 700,
                color: '#fff',
                padding: '0 6px',
              }}
            >
              {unread > 99 ? '99+' : unread}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
