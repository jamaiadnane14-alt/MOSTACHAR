'use client';

import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { motion } from 'framer-motion';
import { Send, Paperclip, Smile } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface MessageInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
}

export default function MessageInput({ onSend, disabled }: MessageInputProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [text]);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: '10px',
        padding: '12px 20px',
        borderTop: '1px solid rgba(0,0,0,0.05)',
        background: '#fff',
        flexShrink: 0,
      }}
    >
      <motion.button
        style={actionBtnStyle}
        whileHover={{ background: 'rgba(30, 58, 138, 0.08)' }}
        whileTap={{ scale: 0.92 }}
        title={t('messages.attach', 'Joindre')}
      >
        <Paperclip size={18} color="#94a3b8" />
      </motion.button>

      <motion.button
        style={actionBtnStyle}
        whileHover={{ background: 'rgba(30, 58, 138, 0.08)' }}
        whileTap={{ scale: 0.92 }}
        title={t('messages.emoji', 'Emoji')}
      >
        <Smile size={18} color="#94a3b8" />
      </motion.button>

      <div style={{ flex: 1, position: 'relative' }}>
        <textarea
          ref={textareaRef}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('messages.placeholder', 'Écrivez un message...')}
          rows={1}
          disabled={disabled}
          style={{
            width: '100%',
            background: '#f8fafc',
            border: '1px solid rgba(0,0,0,0.08)',
            borderRadius: '12px',
            padding: '10px 14px',
            fontSize: '14px',
            color: '#1e293b',
            outline: 'none',
            resize: 'none',
            fontFamily: 'inherit',
            lineHeight: 1.5,
            maxHeight: '120px',
            boxSizing: 'border-box',
          }}
          onFocus={(e) => {
            e.currentTarget.style.borderColor = '#1e3a8a';
            e.currentTarget.style.boxShadow = '0 0 0 3px rgba(30, 58, 138, 0.08)';
          }}
          onBlur={(e) => {
            e.currentTarget.style.borderColor = 'rgba(0,0,0,0.08)';
            e.currentTarget.style.boxShadow = 'none';
          }}
        />
      </div>

      <motion.button
        onClick={handleSend}
        disabled={disabled || !text.trim()}
        style={{
          ...sendBtnStyle,
          opacity: disabled || !text.trim() ? 0.4 : 1,
          cursor: disabled || !text.trim() ? 'not-allowed' : 'pointer',
        }}
        whileHover={!disabled && text.trim() ? { scale: 1.05 } : {}}
        whileTap={!disabled && text.trim() ? { scale: 0.92 } : {}}
      >
        <Send size={18} color="#fff" />
      </motion.button>
    </div>
  );
}

const actionBtnStyle: Record<string, string | number> = {
  width: '38px',
  height: '38px',
  borderRadius: '10px',
  border: 'none',
  background: 'transparent',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  cursor: 'pointer',
  flexShrink: 0,
  transition: 'background 0.2s ease',
};

const sendBtnStyle: Record<string, string | number> = {
  width: '38px',
  height: '38px',
  borderRadius: '10px',
  border: 'none',
  background: 'linear-gradient(135deg, #1e3a8a 0%, #1e40af 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flexShrink: 0,
  transition: 'opacity 0.2s ease',
};
