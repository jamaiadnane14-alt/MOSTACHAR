'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signUp } from '@/lib/auth';

function MandalaLogo({ size = 42 }: { size?: number }) {
  const cx = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none">
      <circle cx={cx} cy={cx} r={cx - 1} stroke="#C9A84C" strokeWidth="1.2" strokeOpacity="0.55"/>
      <circle cx={cx} cy={cx} r={cx - 5} stroke="#C9A84C" strokeWidth="0.7" strokeOpacity="0.28"/>
      {[0,45,90,135,180,225,270,315].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const r = cx - 6;
        return <line key={i} x1={cx} y1={cx} x2={cx + r * Math.sin(a)} y2={cx - r * Math.cos(a)} stroke="#C9A84C" strokeWidth="0.9" strokeOpacity="0.50"/>;
      })}
      {[22.5,67.5,112.5,157.5,202.5,247.5,292.5,337.5].map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const r = cx - 9;
        return <circle key={i} cx={cx + r * Math.sin(a)} cy={cx - r * Math.cos(a)} r="1" fill="#C9A84C" fillOpacity="0.45"/>;
      })}
      <circle cx={cx} cy={cx} r="5" fill="#C9A84C" fillOpacity="0.85"/>
      <circle cx={cx} cy={cx} r="2.5" fill="#C9A84C"/>
    </svg>
  );
}

export default function RegisterPage() {
  const router    = useRouter();
  const [fullName,  setFullName]  = useState('');
  const [businessContext, setBusinessContext] = useState('');
  const [idNumber,  setIdNumber]  = useState('');
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [error,     setError]     = useState('');
  const [success,   setSuccess]   = useState(false);
  const [loading,   setLoading]   = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Les mots de passe ne correspondent pas.'); return; }
    if (password.length < 8)  { setError('Le mot de passe doit contenir au moins 8 caractères.'); return; }

    setLoading(true);
    try {
      await signUp(email, password, {
        fullName,
        businessContext: businessContext || undefined,
        idNumber,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la création du compte.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '11px 14px', boxSizing: 'border-box',
    background: 'rgba(37,99,235,0.04)',
    border: '1px solid rgba(201,168,76,0.20)',
    borderRadius: '10px', outline: 'none',
    color: '#0D1B3E', fontSize: '13.5px',
    fontFamily: 'var(--font-body)',
    transition: 'border-color 0.2s',
  };
  const labelStyle: React.CSSProperties = {
    display: 'block', fontSize: '11.5px',
    color: 'rgba(201,168,76,0.70)', marginBottom: '6px', letterSpacing: '0.06em',
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#F8FAFF',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px', position: 'relative', overflow: 'hidden',
    }}>
      <div className="pattern-bg" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
      <div className="futuristic-grid" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
      <div style={{
        position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none',
        background: 'radial-gradient(ellipse 70% 55% at 60% 0%, rgba(37,99,235,0.18) 0%, transparent 65%)',
      }} />

      <div style={{
        position: 'relative', zIndex: 1,
        width: '100%', maxWidth: '440px',
        background: 'rgba(255,255,255,0.92)',
        border: '1px solid rgba(201,168,76,0.22)',
        borderRadius: '20px',
        backdropFilter: 'blur(24px)',
        WebkitBackdropFilter: 'blur(24px)',
        padding: '40px 36px',
        boxShadow: '0 24px 64px rgba(37,99,235,0.10)',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', marginBottom: '28px', gap: '10px' }}>
          <MandalaLogo size={48} />
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontFamily: 'var(--font-arabic)', fontSize: '20px', fontWeight: 600, color: '#C9A84C', direction: 'rtl' }}>المستشار</div>
            <div style={{ fontSize: '9px', fontWeight: 600, color: 'rgba(201,168,76,0.75)', letterSpacing: '0.22em', marginTop: '2px' }}>Al Moustachaar</div>
          </div>
          <p style={{ fontSize: '13px', color: 'rgba(13,27,62,0.50)', marginTop: '4px' }}>Créer votre compte professionnel</p>
        </div>

        {success ? (
          <div style={{ textAlign: 'center', padding: '24px 0' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>✉️</div>
            <p style={{ color: '#C9A84C', fontSize: '15px', fontWeight: 500, marginBottom: '8px' }}>Vérifiez votre email</p>
            <p style={{ color: 'rgba(13,27,62,0.55)', fontSize: '13px', lineHeight: 1.6 }}>
              Un lien de confirmation a été envoyé à <strong style={{ color: '#0D1B3E' }}>{email}</strong>.
              Cliquez sur le lien pour activer votre compte.
            </p>
            <button
              onClick={() => router.push('/login')}
              style={{
                marginTop: '24px', padding: '10px 24px', borderRadius: '10px',
                background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.35)',
                color: '#C9A84C', fontSize: '13px', fontWeight: 500, cursor: 'pointer',
              }}
            >Aller à la connexion</button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>NOM COMPLET</label>
                <input
                  required value={fullName} onChange={e => setFullName(e.target.value)}
                  placeholder="Ahmed Benali" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>
              <div>
                <label style={labelStyle}>ENTREPRISE / SECTEUR (OPT.)</label>
                <input
                  value={businessContext} onChange={e => setBusinessContext(e.target.value)}
                  placeholder="Immobilier, finance, commerce..." style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>
            </div>

            <div>
              <label style={labelStyle}>NUMÉRO CIN</label>
              <input
                required value={idNumber} onChange={e => setIdNumber(e.target.value)}
                placeholder="AB123456" style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
              />
            </div>

            <div>
              <label style={labelStyle}>EMAIL</label>
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="votre@email.com" style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <label style={labelStyle}>MOT DE PASSE</label>
                <input
                  type="password" required value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="8+ caractères" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>
              <div>
                <label style={labelStyle}>CONFIRMER</label>
                <input
                  type="password" required value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Répéter" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.55)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>
            </div>

            {error && (
              <div style={{
                padding: '10px 14px', borderRadius: '8px',
                background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.25)',
                color: '#F87171', fontSize: '12.5px',
              }}>
                {error}
              </div>
            )}

            <button
              type="submit" disabled={loading}
              style={{
                padding: '12px', borderRadius: '12px',
                cursor: loading ? 'not-allowed' : 'pointer',
                background: loading
                  ? 'rgba(201,168,76,0.18)'
                  : 'linear-gradient(135deg, rgba(201,168,76,0.85), rgba(160,120,48,0.90))',
                border: '1px solid rgba(201,168,76,0.45)',
                color: loading ? 'rgba(201,168,76,0.45)' : '#0D1B3E',
                fontSize: '14px', fontWeight: 700,
                fontFamily: 'var(--font-body)', letterSpacing: '0.06em',
                transition: 'all 0.2s', marginTop: '4px',
              }}
            >
              {loading ? 'Création…' : 'Créer mon compte'}
            </button>
          </form>
        )}

        {!success && (
          <div style={{ marginTop: '20px', textAlign: 'center', borderTop: '1px solid rgba(201,168,76,0.10)', paddingTop: '18px' }}>
            <span style={{ fontSize: '12.5px', color: 'rgba(13,27,62,0.50)' }}>Déjà un compte ? </span>
            <Link href="/login" style={{ fontSize: '12.5px', color: '#C9A84C', textDecoration: 'none', fontWeight: 500 }}>
              Se connecter
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
