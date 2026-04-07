'use client';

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
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center',
      padding: '40px 20px 30px', animation: 'fadeUp 0.5s ease forwards',
      textAlign: 'center',
    }}>
      {/* Logo */}
      <div className="scales-float" style={{ marginBottom: 28 }}>
        <img
          src="/images/app-logo.svg"
          alt="Al Moustachaar"
          style={{ height: 160, width: 'auto', display: 'block' }}
        />
      </div>

      {/* Main heading */}
      <h1 style={{
        fontFamily: "'Playfair Display', serif",
        fontSize: 32, fontWeight: 600,
        color: '#c9a84c',
        backgroundImage: 'linear-gradient(120deg, #f7e3a2 0%, #d8b560 34%, #c9a84c 58%, #9c7520 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        lineHeight: 1.25, marginBottom: 6,
        textShadow: '0 0 8px rgba(201,168,76,0.95), 0 0 24px rgba(201,168,76,0.65), 0 0 48px rgba(201,168,76,0.35)',
      }}>
        Bonjour, comment puis-je vous aider&nbsp;?
      </h1>
      <span style={{
        display: 'block',
        fontFamily: "'Playfair Display', serif",
        fontSize: 22, fontWeight: 500,
        color: '#c9a84c',
        backgroundImage: 'linear-gradient(120deg, #f7e3a2 0%, #d8b560 34%, #c9a84c 58%, #9c7520 100%)',
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        marginTop: 4,
        textShadow: '0 0 6px rgba(201,168,76,1), 0 0 18px rgba(201,168,76,0.85), 0 0 36px rgba(201,168,76,0.55)',
      }}>
        كيف يمكنني مساعدتك؟
      </span>

      {/* Subtitle */}
      <p style={{
        fontFamily: "'Cormorant Garamond', serif",
        fontSize: 17, color: '#5a5a5a', maxWidth: 420,
        lineHeight: 1.6, marginTop: 16,
        textShadow: '0 0 10px rgba(201,168,76,0.70), 0 0 24px rgba(201,168,76,0.40), 0 0 44px rgba(201,168,76,0.20)',
      }}>
        Posez votre question juridique. Je réponds avec références aux textes de loi marocains.
      </p>

      {/* Quick action chips */}
      <div style={{
        display: 'flex', flexWrap: 'wrap', justifyContent: 'center',
        gap: 10, marginTop: 24,
      }}>
        {CHIPS.map((chip, i) => (
          <button
            key={i}
            onClick={() => onChipClick(chip.label)}
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '10px 20px', borderRadius: 50,
              border: '1px solid #d4ccc0',
              background: 'rgba(255,255,255,0.72)', backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              fontSize: 13, fontFamily: "'DM Sans', sans-serif",
              fontWeight: 500, color: '#1a2744',
              cursor: 'pointer', whiteSpace: 'nowrap',
              transition: 'all 0.25s',
              animationDelay: `${i * 0.08}s`,
            }}
            onMouseEnter={e => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.borderColor = '#c9a84c';
              el.style.background = '#f5ecce';
              el.style.transform = 'translateY(-2px)';
              el.style.boxShadow = '0 6px 20px rgba(201,168,76,0.15)';
            }}
            onMouseLeave={e => {
              const el = e.currentTarget as HTMLButtonElement;
              el.style.borderColor = '#d4ccc0';
              el.style.background = 'rgba(255,255,255,0.72)';
              el.style.transform = 'translateY(0)';
              el.style.boxShadow = 'none';
            }}
          >
            <span>{chip.emoji}</span>
            <span>{chip.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
