'use client';

import { motion } from 'framer-motion';
import { Search, Phone, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ChatHeaderProps {
  clientName: string;
  isTyping?: boolean;
  lastSeen?: string;
  onMenuClick?: () => void;
  mode: 'agent' | 'human';
  onToggleMode: (mode: 'agent' | 'human') => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

const iconBtnStyle: Record<string, string | number> = {
  width: '34px',
  height: '34px',
  borderRadius: '8px',
  border: 'none',
  background: 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  transition: 'background 0.2s ease',
};

export default function ChatHeader({
  clientName,
  isTyping,
  lastSeen,
  onMenuClick,
  mode,
  onToggleMode,
}: ChatHeaderProps) {
  const { t } = useTranslation();
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '10px 20px',
        borderBottom: '1px solid rgba(0,0,0,0.05)',
        background: '#fff',
        flexShrink: 0,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #1e3a8a, #1e40af)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            fontWeight: 700,
            color: '#fff',
            flexShrink: 0,
          }}
        >
          {getInitials(clientName)}
        </div>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b' }}>{clientName}</div>
          <div style={{ fontSize: '12px', color: isTyping ? '#1e3a8a' : '#94a3b8', fontWeight: 500 }}>
            {isTyping
              ? t('messages.typing', 'En ligne')
              : lastSeen
                ? `${t('messages.last_seen', 'Vu')} ${lastSeen}`
                : t('messages.online', 'En ligne')}
          </div>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            padding: '4px',
            background: 'rgba(30, 58, 138, 0.06)',
            borderRadius: '999px',
            border: '1px solid rgba(30, 58, 138, 0.12)',
            marginRight: '6px',
          }}
        >
          <button
            onClick={() => onToggleMode('agent')}
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 700,
              background: mode === 'agent' ? '#1e3a8a' : 'transparent',
              color: mode === 'agent' ? '#fff' : '#1e3a8a',
              transition: 'all 0.2s ease',
            }}
          >
            AI
          </button>
          <button
            onClick={() => onToggleMode('human')}
            style={{
              padding: '6px 12px',
              borderRadius: '999px',
              border: 'none',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: 700,
              background: mode === 'human' ? '#1e3a8a' : 'transparent',
              color: mode === 'human' ? '#fff' : '#1e3a8a',
              transition: 'all 0.2s ease',
            }}
          >
            Humain
          </button>
        </div>
        <motion.button
          style={iconBtnStyle}
          whileHover={{ background: 'rgba(30, 58, 138, 0.08)' }}
          whileTap={{ scale: 0.92 }}
          title={t('messages.search', 'Rechercher')}
        >
          <Search size={17} color="#64748b" />
        </motion.button>
        <motion.button
          style={iconBtnStyle}
          whileHover={{ background: 'rgba(30, 58, 138, 0.08)' }}
          whileTap={{ scale: 0.92 }}
          title={t('messages.call', 'Appeler')}
        >
          <Phone size={17} color="#64748b" />
        </motion.button>
        <div style={{ position: 'relative' }}>
          <motion.button
            style={iconBtnStyle}
            whileHover={{ background: 'rgba(30, 58, 138, 0.08)' }}
            whileTap={{ scale: 0.92 }}
            onClick={() => setShowMenu(!showMenu)}
          >
            <MoreHorizontal size={17} color="#64748b" />
          </motion.button>
          {showMenu && (
            <>
              <div
                style={{ position: 'fixed', inset: 0, zIndex: 9 }}
                onClick={() => setShowMenu(false)}
              />
              <motion.div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: '100%',
                  marginTop: '4px',
                  background: '#fff',
                  border: '1px solid rgba(0,0,0,0.08)',
                  borderRadius: '12px',
                  padding: '4px',
                  minWidth: '180px',
                  zIndex: 10,
                  boxShadow: '0 12px 32px rgba(0,0,0,0.1)',
                }}
                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.15 }}
              >
                {[
                  t('messages.menu.notes', 'Notes de dossier'),
                  t('messages.menu.history', 'Voir historique'),
                  t('messages.menu.handoff', 'Transférer'),
                  t('messages.menu.block', 'Bloquer'),
                ].map((item) => (
                  <div
                    key={item}
                    style={{
                      padding: '10px 14px',
                      fontSize: '13px',
                      color: '#334155',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: 500,
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(30, 58, 138, 0.05)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; }}
                    onClick={() => setShowMenu(false)}
                  >
                    {item}
                  </div>
                ))}
              </motion.div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
