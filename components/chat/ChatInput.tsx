'use client';
import { useRef, useState, useEffect } from 'react';
import { Paperclip, Mic, Send, MoreHorizontal } from 'lucide-react';
import { motion } from 'framer-motion';

interface ChatInputProps {
  value: string;
  onChange: (v: string) => void;
  onSend: () => void;
  loading?: boolean;
  placeholder?: string;
}

export default function ChatInput({ value, onChange, onSend, loading, placeholder }: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { 
      e.preventDefault(); 
      if (value.trim() && !loading) onSend(); 
    }
  };

  const handleInput = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  };

  // Restore height on send
  useEffect(() => {
    if (value === '' && textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  }, [value]);

  return (
    <>
      <div 
        style={{ 
          padding: '10px 20px 12px', 
          position: 'relative', 
          zIndex: 50, 
          width: '100%',
          maxWidth: '980px',
          margin: '0 auto'
        }} 
        className="chat-input-wrap"
      >
        <motion.div
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          style={{
            display: 'flex', alignItems: 'flex-end', gap: 8,
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(14px) saturate(160%)',
            WebkitBackdropFilter: 'blur(14px) saturate(160%)',
            border: `1px solid ${focused ? '#1e3a8a' : 'rgba(0,0,0,0.08)'}`,
            borderRadius: 18, padding: '8px 8px 8px 14px',
            boxShadow: focused 
              ? '0 10px 24px rgba(30, 58, 138, 0.08), 0 0 0 1px rgba(30, 58, 138, 0.04)' 
              : '0 8px 20px rgba(0,0,0,0.03)',
            transition: 'all 0.2s ease',
            position: 'relative', zIndex: 1,
          }}
        >
          <textarea
            ref={textareaRef}
            value={value}
            onChange={e => { onChange(e.target.value); handleInput(); }}
            onKeyDown={handleKey}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={placeholder ?? 'Comment puis-je vous aider ?'}
            rows={1}
            style={{
              flex: 1, border: 'none', background: 'transparent', outline: 'none',
              fontSize: 14, fontFamily: "'DM Sans', sans-serif",
              color: '#1e293b', lineHeight: 1.45, resize: 'none',
              minHeight: 20, maxHeight: 92, padding: '3px 0',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', gap: 4, paddingBottom: 1 }}>
             <motion.button 
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(0,0,0,0.05)' }}
              whileTap={{ scale: 0.9 }}
              type="button"
              title="Options"
              style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: 'transparent', color: 'rgba(0,0,0,0.4)',
                cursor: 'pointer', display: 'grid', placeItems: 'center', transition: 'all 0.2s'
              }}
            >
              <MoreHorizontal size={16} />
            </motion.button>

            <motion.button 
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(0,0,0,0.05)' }}
              whileTap={{ scale: 0.9 }}
              type="button"
              title="Joindre un fichier"
              style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: 'transparent', color: 'rgba(0,0,0,0.4)',
                cursor: 'pointer', display: 'grid', placeItems: 'center', transition: 'all 0.2s'
              }}
            >
              <Paperclip size={16} />
            </motion.button>

            <motion.button 
              whileHover={{ scale: 1.05, backgroundColor: 'rgba(30, 58, 138, 0.05)', color: '#1e3a8a' }}
              whileTap={{ scale: 0.9 }}
              type="button"
              title="Message vocal"
              style={{
                width: 32, height: 32, borderRadius: '50%', border: 'none',
                background: 'transparent', color: 'rgba(0,0,0,0.4)',
                cursor: 'pointer', display: 'grid', placeItems: 'center', transition: 'all 0.2s'
              }}
            >
              <Mic size={16} />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.03, y: -1 }}
              whileTap={{ scale: 0.95 }}
              onClick={onSend}
              disabled={!value.trim() || loading}
              type="button"
              style={{
                width: 40, height: 34, borderRadius: 17, border: 'none',
                background: !value.trim() || loading
                  ? 'rgba(0,0,0,0.05)'
                  : 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
                cursor: !value.trim() || loading ? 'not-allowed' : 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                boxShadow: !value.trim() || loading ? 'none' : '0 6px 14px rgba(30, 58, 138, 0.2)',
                transition: 'all 0.25s ease',
                marginLeft: 2,
              }}
            >
              <Send size={16} strokeWidth={2.5} color={!value.trim() || loading ? 'rgba(0,0,0,0.15)' : '#ffffff'} />
            </motion.button>
          </div>
        </motion.div>
      </div>
    </>
  );
}
