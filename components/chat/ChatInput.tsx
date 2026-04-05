'use client';
import { useRef, useState } from 'react';
import { Paperclip, Mic, Send } from 'lucide-react';

/* Text-format T icon (custom, no lucide equivalent) */
function TextFormatIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
      <text x="2" y="17" fontSize="14" fontWeight="700" fill="currentColor" fontFamily="serif">T</text>
      <text x="13" y="20" fontSize="10" fontWeight="700" fill="currentColor" fontFamily="serif">t</text>
    </svg>
  );
}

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
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); }
  };

  const handleInput = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = 'auto';
    ta.style.height = Math.min(ta.scrollHeight, 120) + 'px';
  };

  const ICON_BTN: React.CSSProperties = {
    width: 38, height: 38, borderRadius: 12, border: 'none',
    background: 'rgba(255,255,255,0.4)', cursor: 'pointer',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    color: '#6e6e73', transition: 'all 0.22s ease',
  };

  return (
    <div style={{ padding: '16px 60px 24px' }} className="chat-input-wrap">
      <div
        style={{
          display: 'flex', alignItems: 'flex-end', gap: 12,
          background: 'rgba(248,248,250,0.72)',
          backdropFilter: 'saturate(160%) blur(24px)', WebkitBackdropFilter: 'saturate(160%) blur(24px)',
          border: `1px solid ${focused ? 'rgba(10,132,255,0.45)' : 'rgba(60,60,67,0.18)'}`,
          borderRadius: 24, padding: '10px 10px 10px 22px',
          boxShadow: focused
            ? '0 14px 34px rgba(0,0,0,0.12), 0 0 0 1px rgba(10,132,255,0.2), inset 0 1px 0 rgba(255,255,255,0.6)'
            : '0 10px 28px rgba(0,0,0,0.08), inset 0 1px 0 rgba(255,255,255,0.5)',
          transition: 'border-color 0.24s ease, box-shadow 0.24s ease, background-color 0.24s ease',
        }}
      >
        {/* Textarea */}
        <textarea
          ref={textareaRef}
          value={value}
          onChange={e => { onChange(e.target.value); handleInput(); }}
          onKeyDown={handleKey}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          placeholder={placeholder ?? 'Posez une question juridique...'}
          rows={1}
          style={{
            flex: 1, border: 'none', background: 'transparent', outline: 'none',
            fontSize: 16,
            fontFamily: "-apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI', sans-serif",
            color: '#1d1d1f', letterSpacing: '-0.01em',
            lineHeight: 1.45, resize: 'none',
            minHeight: 24, maxHeight: 120, padding: 0,
          }}
          style-placeholder-color="#d4ccc0"
        />

        {/* Action buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
          {[
            { icon: <TextFormatIcon /> },
            { icon: <Paperclip size={20} strokeWidth={1.8} /> },
            { icon: <Mic size={20} strokeWidth={1.8} /> },
          ].map((btn, i) => (
            <button key={i} style={ICON_BTN}
              onMouseEnter={e => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(120,120,128,0.16)';
                el.style.color = '#1d1d1f';
              }}
              onMouseLeave={e => {
                const el = e.currentTarget as HTMLButtonElement;
                el.style.background = 'rgba(255,255,255,0.4)';
                el.style.color = '#6e6e73';
              }}
            >
              {btn.icon}
            </button>
          ))}

          {/* Send button */}
          <button
            onClick={onSend}
            disabled={!value.trim() || loading}
            style={{
              width: 42, height: 42, borderRadius: 14, border: 'none',
              background: !value.trim() || loading
                ? 'rgba(142,142,147,0.42)'
                : 'linear-gradient(140deg, #0A84FF, #0066CC)',
              cursor: !value.trim() || loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: !value.trim() || loading
                ? 'none'
                : '0 8px 18px rgba(10,132,255,0.32)',
              transition: 'all 0.22s ease', flexShrink: 0,
            }}
            onMouseEnter={e => {
              if (!value.trim() || loading) return;
              const el = e.currentTarget as HTMLButtonElement;
              el.style.transform = 'translateY(-1px)';
              el.style.boxShadow = '0 12px 24px rgba(10,132,255,0.4)';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.transform = 'translateY(0)';
              el.style.boxShadow = !value.trim() || loading
                ? 'none'
                : '0 8px 18px rgba(10,132,255,0.32)';
            }}
          >
            <Send size={19} strokeWidth={2.2} color="#ffffff" />
          </button>
        </div>
      </div>
    </div>
  );
}
