"use client";

import Image from 'next/image';
import { motion } from "framer-motion";
import { fadeUp, scaleIn, staggerContainer } from "@/lib/animations";

const CHIPS = [
  { emoji: '⚖️', label: 'Code du Travail' },
  { emoji: '🏢', label: 'Création de société' },
  { emoji: '🏠', label: 'Droit immobilier' },
  { emoji: '👨‍👩‍👧', label: 'Droit de la famille' },
  { emoji: '📋', label: 'Démarches administratives' },
];

interface WelcomeBlockProps {
  onChipClick: (text: string) => void;
}

export default function WelcomeBlock({ onChipClick }: WelcomeBlockProps) {
  return (
    <motion.div 
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        width: '100%',
        maxWidth: 860,
        padding: '8px 10px',
        textAlign: 'center',
      }}
    >
      <div style={{ position: 'relative', marginBottom: 16 }}>
        <motion.div 
          animate={{ scale: [1, 1.08, 1], opacity: [0.18, 0.28, 0.18] }}
          transition={{ duration: 5, repeat: Infinity }}
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 150,
            height: 150,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(201,168,76,0.24) 0%, transparent 70%)',
            filter: 'blur(24px)',
            zIndex: 0,
          }}
        />
        <motion.div 
          animate={{ y: [0, -6, 0] }}
          transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
          style={{
            width: 86,
            height: 86,
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #c9a84c 0%, #f5d060 50%, #8a6d25 100%)',
            boxShadow: '0 10px 24px rgba(201,168,76,0.28), inset 0 0 18px rgba(255,255,255,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            zIndex: 1,
            border: '1px solid rgba(255,255,255,0.4)',
          }}
        >
          <Image
            src="/images/app-logo.svg"
            alt="Logo"
            width={6528}
            height={2724}
            priority
            style={{ height: 48, width: 'auto', filter: 'brightness(0) contrast(2) invert(1)' }}
          />
        </motion.div>
      </div>

      <motion.div
        variants={fadeUp}
        style={{ marginBottom: 8 }}
      >
        <h1 style={{
          fontFamily: "'Playfair Display', serif",
          fontSize: '2rem',
          fontWeight: 700,
          background: 'linear-gradient(to bottom, #1e3a8a 0%, #c9a84c 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
        }}>
          Lexia AI Assistant
        </h1>
      </motion.div>
      
      <motion.p
        variants={fadeUp}
        style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: 14,
          color: 'rgba(30, 58, 138, 0.65)',
          maxWidth: 580,
          lineHeight: 1.45,
          marginBottom: 16,
        }}
      >
        L&apos;intelligence juridique augmentée.
      </motion.p>

      <motion.div
        variants={staggerContainer}
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: 8,
          width: '100%',
          maxWidth: 760,
        }}
      >
        {CHIPS.map((chip, i) => (
          <motion.button
            key={i}
            variants={scaleIn}
            onClick={() => onChipClick(chip.label)}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              padding: '9px 12px',
              borderRadius: 12,
              border: '1px solid rgba(30,58,138,0.12)',
              background: 'rgba(255,255,255,0.84)',
              backdropFilter: 'blur(8px)',
              fontSize: 12,
              fontFamily: "'DM Sans', sans-serif",
              fontWeight: 700,
              color: '#1e293b',
              cursor: 'pointer',
              transition: 'all 0.22s ease',
              boxShadow: '0 6px 14px rgba(0,0,0,0.03)',
            }}
            whileHover={{
              y: -2,
              borderColor: 'rgba(30, 58, 138, 0.3)',
              backgroundColor: '#fff',
              boxShadow: '0 10px 20px rgba(30, 58, 138, 0.08)',
            }}
          >
            <motion.span 
              animate={{ y: [0, -2, 0] }}
              transition={{ duration: 3, repeat: Infinity, delay: i * 0.2 }}
              style={{ fontSize: 16 }}
            >{chip.emoji}</motion.span>
            <span>{chip.label}</span>
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}

