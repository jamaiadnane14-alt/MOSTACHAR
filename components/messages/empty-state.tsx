'use client';

import { motion } from 'framer-motion';
import { MessageSquare } from 'lucide-react';
import { useTranslation } from 'react-i18next';

const styles = {
  container: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column' as const,
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    gap: '24px',
    padding: '40px',
  },
  iconWrapper: {
    width: '96px',
    height: '96px',
    borderRadius: '50%',
    background: 'rgba(30, 58, 138, 0.06)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    border: '1px solid rgba(30, 58, 138, 0.12)',
  },
  title: {
    fontSize: '20px',
    fontWeight: 700,
    color: '#1e293b',
    textAlign: 'center' as const,
    fontFamily: "'Playfair Display', serif",
  },
  subtitle: {
    fontSize: '14px',
    color: '#64748b',
    textAlign: 'center' as const,
    maxWidth: '360px',
    lineHeight: 1.6,
  },
  brand: {
    fontSize: '12px',
    color: '#1e3a8a',
    fontWeight: 700,
    letterSpacing: '1.5px',
    textTransform: 'uppercase' as const,
  },
};

export default function EmptyState() {
  const { t } = useTranslation();

  return (
    <motion.div
      style={styles.container}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        style={styles.iconWrapper}
        animate={{ scale: [1, 1.05, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <MessageSquare size={40} color="#1e3a8a" />
      </motion.div>
      <div style={styles.title}>{t('messages.empty.title', 'LexIA Messagerie')}</div>
      <div style={styles.subtitle}>
        {t('messages.empty.subtitle', 'Sélectionnez une conversation pour consulter les échanges avec vos clients, ou lancez une nouvelle discussion.')}
      </div>
      <div style={styles.brand}>LEXIA MAROC</div>
    </motion.div>
  );
}
