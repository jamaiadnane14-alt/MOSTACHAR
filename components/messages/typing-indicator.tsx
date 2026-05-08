'use client';

import { motion } from 'framer-motion';

const styles = {
  container: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '4px 20px',
  },
  bubble: {
    background: '#f1f5f9',
    borderRadius: '16px',
    padding: '12px 18px',
    display: 'flex',
    gap: '4px',
    alignItems: 'center',
  },
  dot: {
    width: '7px',
    height: '7px',
    borderRadius: '50%',
    background: '#94a3b8',
  },
  label: {
    fontSize: '12px',
    color: '#94a3b8',
    fontWeight: 500,
  },
};

const dotVariants = {
  animate: (i: number) => ({
    y: [0, -6, 0],
    transition: {
      duration: 0.6,
      repeat: Infinity,
      delay: i * 0.15,
      ease: 'easeInOut',
    },
  }),
};

export default function TypingIndicator({ name }: { name?: string }) {
  return (
    <div style={styles.container}>
      <div style={styles.bubble}>
        {[0, 1, 2].map((i) => (
          <motion.div
            key={i}
            style={styles.dot}
            custom={i}
            variants={dotVariants}
            animate="animate"
          />
        ))}
      </div>
      <span style={styles.label}>
        {name ? `${name} écrit...` : 'Écrit...'}
      </span>
    </div>
  );
}
