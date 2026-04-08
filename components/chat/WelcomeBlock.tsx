"use client";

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
  const titleWords = "Bonjour, comment puis-je vous aider ?".split(" ");
  const titleArabicWords = "كيف يمكنني مساعدتك؟".split(" ");

  return (
    <motion.div 
      variants={staggerContainer}
      initial="hidden"
      animate="visible"
      style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        padding: '40px 20px 30px',
        textAlign: 'center',
      }}
    >
      {/* Logo */}
      <motion.div 
        className="animate-bob" 
        style={{ marginBottom: 28 }}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1, transition: { duration: 0.5 } }}
      >
        <img
          src="/images/app-logo.svg"
          alt="Al Moustachaar"
          style={{ height: 160, width: 'auto', display: 'block' }}
        />
      </motion.div>

      {/* Main heading */}
      <h1 style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 32, fontWeight: 600,
        color: '#c9a84c',
        lineHeight: 1.25, marginBottom: 6,
        textShadow: '0 0 8px rgba(201,168,76,0.95), 0 0 24px rgba(201,168,76,0.65), 0 0 48px rgba(201,168,76,0.35)',
      }}>
        {titleWords.map((word, i) => (
          <motion.span
            key={i}
            variants={fadeUp}
            custom={i}
            className="text-gradient hover:text-white transition-colors duration-300"
            style={{ display: 'inline-block', marginRight: '6px' }}
          >
            {word}
          </motion.span>
        ))}
      </h1>
      <span style={{
        display: 'block',
        fontFamily: "'Playfair Display', serif",
        fontSize: 22, fontWeight: 500,
        color: '#c9a84c',
        textShadow: '0 0 6px rgba(201,168,76,1), 0 0 18px rgba(201,168,76,0.85), 0 0 36px rgba(201,168,76,0.55)',
        marginTop: 4,
      }}>
        {titleArabicWords.map((word, i) => (
          <motion.span
            key={i}
            variants={fadeUp}
            custom={i + titleWords.length}
            className="text-gradient hover:text-white transition-colors duration-300"
            style={{ display: 'inline-block', marginLeft: '6px' }}
          >
            {word}
          </motion.span>
        ))}
      </span>

      {/* Subtitle */}
      <motion.p
        variants={fadeUp}
        custom={titleWords.length + titleArabicWords.length}
        style={{
          fontFamily: "'Cormorant Garamond', serif",
          fontSize: 17, color: '#909090', maxWidth: 420,
          lineHeight: 1.6, marginTop: 16,
          textShadow: '0 0 10px rgba(0,0,0,0.5)',
        }}
      >
        Posez votre question juridique. Je réponds avec références aux textes de loi marocains.
      </motion.p>

      {/* Quick action chips */}
      <motion.div
        variants={staggerContainer}
        style={{
          display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
          gap: 10, marginTop: 24,
        }}
      >
        {CHIPS.map((chip, i) => (
          <motion.button
            key={i}
            variants={scaleIn}
            custom={titleWords.length + titleArabicWords.length + 2 + i}
            onClick={() => onChipClick(chip.label)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', borderRadius: 50,
              border: '1px solid rgba(201,168,76,0.2)',
              background: 'rgba(22,34,54,0.85)', backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              fontSize: 13, fontFamily: "'DM Sans', sans-serif",
              fontWeight: 500, color: '#f0f4f8',
              cursor: 'pointer', whiteSpace: 'nowrap',
            }}
            whileHover={{
              y: -2,
              borderColor: '#c9a84c',
              backgroundColor: 'rgba(212,175,55,0.1)',
              boxShadow: '0 6px 20px rgba(201,168,76,0.15)'
            }}
            whileTap={{ scale: 0.95 }}
          >
            <motion.span className="animate-bob">{chip.emoji}</motion.span>
            <span>{chip.label}</span>
          </motion.button>
        ))}
      </motion.div>
    </motion.div>
  );
}
