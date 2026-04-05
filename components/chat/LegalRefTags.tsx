import { FileText } from 'lucide-react';

export interface LegalRef {
  text: string;
  variant: 'primary' | 'secondary' | 'outline';
}

function Tag({ text, variant }: LegalRef) {
  const styles: Record<LegalRef['variant'], React.CSSProperties> = {
    primary: {
      background: 'linear-gradient(135deg, #c9a84c, #b89530)',
      color: '#0f1a30',
      border: 'none',
    },
    secondary: {
      background: '#1a2744',
      color: '#e4cf8e',
      border: '1px solid rgba(201,168,76,0.3)',
    },
    outline: {
      background: 'transparent',
      color: '#1a2744',
      border: '1px solid #c9a84c',
    },
  };

  return (
    <span
      style={{
        display: 'inline-flex', alignItems: 'center', gap: 5,
        padding: '5px 14px', borderRadius: 50,
        fontSize: 12, fontWeight: 600, letterSpacing: '0.3px',
        fontFamily: "'DM Sans', sans-serif",
        cursor: 'pointer', transition: 'all 0.25s',
        ...styles[variant],
      }}
      onMouseEnter={e => {
        const el = e.currentTarget as HTMLSpanElement;
        el.style.transform = 'translateY(-1px)';
        el.style.boxShadow = '0 4px 14px rgba(201,168,76,0.25)';
      }}
      onMouseLeave={e => {
        const el = e.currentTarget as HTMLSpanElement;
        el.style.transform = 'translateY(0)';
        el.style.boxShadow = 'none';
      }}
    >
      {variant === 'primary' && <FileText size={12} strokeWidth={2} />}
      {text}
    </span>
  );
}

export default function LegalRefTags({ refs }: { refs: LegalRef[] }) {
  if (!refs || refs.length === 0) return null;
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
      {refs.map((r, i) => <Tag key={i} {...r} />)}
    </div>
  );
}
