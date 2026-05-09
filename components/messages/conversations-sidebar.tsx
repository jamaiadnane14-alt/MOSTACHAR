'use client';

import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Search, MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import ConversationCard from './conversation-card';

interface WhatsAppUser {
  full_name: string | null;
  phone: string | null;
}

interface ConversationItem {
  id: string;
  wa_user_id: string;
  title: string;
  last_message: string | null;
  updated_at: string;
  message_count: number;
  mode: 'agent' | 'human' | null;
  whatsapp_users: WhatsAppUser | null;
}

interface ConversationsSidebarProps {
  conversations: ConversationItem[];
  activeId: string | null;
  onSelect: (conv: ConversationItem) => void;
  loading?: boolean;
}

export default function ConversationsSidebar({
  conversations,
  activeId,
  onSelect,
  loading,
}: ConversationsSidebarProps) {
  const { t } = useTranslation();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.toLowerCase();
    return conversations.filter((c) => {
      const name = c.whatsapp_users?.full_name || '';
      const phone = c.whatsapp_users?.phone || '';
      return (
        name.toLowerCase().includes(q) ||
        phone.toLowerCase().includes(q) ||
        (c.last_message?.toLowerCase() || '').includes(q)
      );
    });
  }, [conversations, search]);

  return (
    <div
      style={{
        width: '340px',
        minWidth: '340px',
        display: 'flex',
        flexDirection: 'column',
        borderRight: '1px solid rgba(0,0,0,0.05)',
        background: '#fff',
        height: '100%',
      }}
    >
      <div
        style={{
          padding: '16px',
          borderBottom: '1px solid rgba(0,0,0,0.05)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '14px',
          }}
        >
          <MessageSquare size={18} color="#1e3a8a" />
          <span style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b' }}>
            {t('messages.conversations', 'Conversations')}
          </span>
          <span
            style={{
              fontSize: '11px',
              color: '#64748b',
              background: 'rgba(30, 58, 138, 0.06)',
              padding: '2px 8px',
              borderRadius: '10px',
              marginLeft: 'auto',
              fontWeight: 600,
            }}
          >
            {conversations.length}
          </span>
        </div>

        <div style={{ position: 'relative' }}>
          <Search
            size={15}
            color="#94a3b8"
            style={{
              position: 'absolute',
              left: '12px',
              top: '50%',
              transform: 'translateY(-50%)',
              pointerEvents: 'none',
            }}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('messages.search_placeholder', 'Rechercher une conversation...')}
            style={{
              width: '100%',
              background: '#f8fafc',
              border: '1px solid rgba(0,0,0,0.06)',
              borderRadius: '10px',
              padding: '9px 12px 9px 36px',
              fontSize: '13px',
              color: '#1e293b',
              outline: 'none',
              boxSizing: 'border-box',
            }}
            onFocus={(e) => {
              e.currentTarget.style.borderColor = '#1e3a8a';
              e.currentTarget.style.boxShadow = '0 0 0 3px rgba(30, 58, 138, 0.08)';
            }}
            onBlur={(e) => {
              e.currentTarget.style.borderColor = 'rgba(0,0,0,0.06)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          />
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', overflowX: 'hidden' }}>
        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 500 }}>
            {t('messages.loading', 'Chargement...')}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8', fontSize: '13px', fontWeight: 500 }}>
            {search
              ? t('messages.no_results', 'Aucun résultat')
              : t('messages.no_conversations', 'Aucune conversation')}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.3 }}>
            {filtered.map((conv) => (
              <ConversationCard
                key={conv.id}
                id={conv.id}
                clientName={
                  conv.whatsapp_users?.full_name ||
                  conv.whatsapp_users?.phone ||
                  conv.title ||
                  'Client'
                }
                lastMessage={conv.last_message}
                updatedAt={conv.updated_at}
                unread={0}
                active={conv.id === activeId}
                onClick={() => onSelect(conv)}
              />
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
