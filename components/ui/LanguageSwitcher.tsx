'use client';
import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';

const languages = [
  { code: 'en', label: 'English', flag: '🇺🇸' },
  { code: 'fr', label: 'Français', flag: '🇫🇷' },
  { code: 'ar', label: 'العربية', flag: '🇲🇦' }
];

export function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [ripple, setRipple] = useState<{ x: number, y: number, id: number } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const rippleIdRef = useRef(0);

  const currentLang = languages.find(l => l.code === i18n.language?.split('-')[0]) || languages[1];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const changeLanguage = (e: React.MouseEvent<HTMLButtonElement>, lng: string) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    rippleIdRef.current += 1;
    setRipple({ x, y, id: rippleIdRef.current });
    
    setTimeout(() => {
      i18n.changeLanguage(lng);
      localStorage.setItem('i18nextLng', lng);
      setIsOpen(false);
    }, 200); // Wait for ripple visual
  };

  return (
    <div 
      ref={containerRef} 
      style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 9999, display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 8 }}
    >
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            style={{
              background: 'rgba(10, 22, 40, 0.85)',
              backdropFilter: 'blur(16px)',
              WebkitBackdropFilter: 'blur(16px)',
              border: '1px solid rgba(212, 168, 67, 0.25)',
              borderRadius: 16,
              padding: 8,
              display: 'flex',
              flexDirection: 'column',
              minWidth: 160,
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.3)'
            }}
          >
            {languages.map((lng) => {
              const active = lng.code === currentLang.code;
              return (
                <button
                  key={lng.code}
                  onClick={(e) => changeLanguage(e, lng.code)}
                  style={{
                    position: 'relative',
                    overflow: 'hidden',
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '10px 14px', borderRadius: 10,
                    border: 'none', cursor: 'pointer',
                    background: active ? 'rgba(212, 168, 67, 0.1)' : 'transparent',
                    color: active ? '#d4a843' : 'rgba(255, 255, 255, 0.8)',
                    fontFamily: "'DM Sans', sans-serif", fontSize: 14, fontWeight: active ? 600 : 500,
                    transition: 'all 0.2s ease',
                    textAlign: 'left'
                  }}
                  onMouseEnter={(e) => {
                    if (!active) e.currentTarget.style.background = 'rgba(255, 255, 255, 0.05)';
                  }}
                  onMouseLeave={(e) => {
                    if (!active) e.currentTarget.style.background = 'transparent';
                  }}
                >
                  <span style={{ fontSize: 16 }}>{lng.flag}</span>
                  <span style={{ flex: 1, direction: lng.code === 'ar' ? 'rtl' : 'ltr' }}>{lng.label}</span>
                  {active && (
                    <motion.div
                      layoutId="activeLangIndicator"
                      style={{ width: 6, height: 6, borderRadius: '50%', background: '#d4a843' }}
                    />
                  )}
                  {ripple && active && (
                    <motion.span
                      key={ripple.id}
                      initial={{ scale: 0, opacity: 0.5 }}
                      animate={{ scale: 4, opacity: 0 }}
                      transition={{ duration: 0.4 }}
                      style={{
                        position: 'absolute',
                        left: ripple.x, top: ripple.y,
                        width: 100, height: 100,
                        marginLeft: -50, marginTop: -50,
                        background: 'radial-gradient(circle, rgba(212,168,67,0.4) 0%, transparent 70%)',
                        borderRadius: '50%',
                        pointerEvents: 'none'
                      }}
                    />
                  )}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>

      <motion.button
        onClick={() => setIsOpen(!isOpen)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        style={{
          height: 48,
          padding: '0 20px',
          borderRadius: 24,
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'rgba(10, 22, 40, 0.8)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid rgba(212, 168, 67, 0.3)',
          color: '#e8ecf2', fontSize: 14, fontWeight: 600,
          fontFamily: "'DM Sans', sans-serif", cursor: 'pointer',
          boxShadow: isOpen ? '0 0 20px rgba(212, 168, 67, 0.2)' : '0 4px 12px rgba(0, 0, 0, 0.2)',
          transition: 'all 0.3s cubic-bezier(0.32,0.72,0,1)',
          outline: 'none'
        }}
        onMouseEnter={e => {
          e.currentTarget.style.borderColor = 'rgba(212, 168, 67, 0.6)';
          e.currentTarget.style.boxShadow = '0 0 20px rgba(212, 168, 67, 0.15)';
        }}
        onMouseLeave={e => {
          if (!isOpen) {
            e.currentTarget.style.borderColor = 'rgba(212, 168, 67, 0.3)';
            e.currentTarget.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.2)';
          }
        }}
      >
        <span style={{ fontSize: 18 }}>{currentLang.flag}</span>
        <span style={{ letterSpacing: '0.5px' }}>{currentLang.code.toUpperCase()}</span>
      </motion.button>
    </div>
  );
}
