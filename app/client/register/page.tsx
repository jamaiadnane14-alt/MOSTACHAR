'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { signUp } from '@/lib/auth';
import ScalesOfJustice from '@/components/icons/ScalesOfJustice';

export default function ClientRegisterPage() {
  const router    = useRouter();
  const [fullName,  setFullName]  = useState('');
  const [idNumber, setIdNumber] = useState('');
  const [phone,     setPhone]     = useState('');
  const [city,      setCity]      = useState('');
  const [preferredLanguage, setPreferredLanguage] = useState<'fr' | 'ar'>('fr');
  const [primaryLegalNeed, setPrimaryLegalNeed] = useState('');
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
    if (password.length < 8)  { setError('Le mot de passe doit faire au moins 8 caractères.'); return; }
    if (!idNumber.trim()) { setError('Le numéro CIN est obligatoire.'); return; }
    if (!phone.trim()) { setError('Le téléphone est obligatoire.'); return; }
    if (!city.trim()) { setError('La ville est obligatoire.'); return; }
    if (!primaryLegalNeed.trim()) { setError('Le besoin juridique principal est obligatoire.'); return; }

    setLoading(true);
    try {
      await signUp(email, password, {
        fullName,
        idNumber,
        phone,
        city,
        preferredLanguage,
        primaryLegalNeed,
      });
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'inscription.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', boxSizing: 'border-box',
    border: '1.5px solid rgba(201,168,76,0.20)', borderRadius: '9px',
    fontSize: '14px', color: '#e8ecf2', outline: 'none',
    transition: 'border-color 0.2s', background: 'rgba(22,34,54,0.70)',
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'transparent',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: '420px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <ScalesOfJustice size={56} />
          </div>
          <div style={{ fontFamily: 'var(--font-arabic)', fontSize: '28px', fontWeight: 700, color: '#e8ecf2', direction: 'rtl', marginBottom: '4px' }}>
            المستشار
          </div>
          <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.45)', letterSpacing: '0.20em' }}>CONSULTATION JURIDIQUE</div>
          <p style={{ fontSize: '13.5px', color: 'rgba(255,255,255,0.55)', marginTop: '12px' }}>
            Créez votre compte personnel pour poser vos questions juridiques
          </p>
        </div>

        <div style={{
          background: 'rgba(22,34,54,0.70)', borderRadius: '16px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
          padding: '32px 28px',
        }}>
          {success ? (
            <div style={{ textAlign: 'center', padding: '12px 0' }}>
              <div style={{ fontSize: '44px', marginBottom: '16px' }}>✉️</div>
              <p style={{ color: '#C9A84C', fontSize: '16px', fontWeight: 600, marginBottom: '8px' }}>Vérifiez votre email</p>
              <p style={{ color: 'rgba(255,255,255,0.55)', fontSize: '13.5px', lineHeight: 1.6, marginBottom: '24px' }}>
                Un lien de confirmation a été envoyé à <strong style={{ color: '#e8ecf2' }}>{email}</strong>.
                Cliquez sur le lien pour activer votre compte.
              </p>
              <button
                onClick={() => router.push('/client/login')}
                style={{
                  padding: '10px 24px', borderRadius: '9px', border: 'none',
                  background: '#C9A84C', color: '#fff', fontSize: '13.5px',
                  fontWeight: 600, cursor: 'pointer',
                }}
              >
                Aller à la connexion
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Nom complet *
                </label>
                <input
                  required value={fullName} onChange={e => setFullName(e.target.value)}
                  placeholder="Ahmed Benali" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Numéro CIN *
                </label>
                <input
                  required value={idNumber} onChange={e => setIdNumber(e.target.value)}
                  placeholder="AB123456" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Téléphone *
                </label>
                <input
                  type="tel" required value={phone} onChange={e => setPhone(e.target.value)}
                  placeholder="+212 6XX XXX XXX" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Ville *
                </label>
                <input
                  required value={city} onChange={e => setCity(e.target.value)}
                  placeholder="Casablanca" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Langue préférée *
                </label>
                <select
                  value={preferredLanguage}
                  onChange={e => setPreferredLanguage(e.target.value as 'fr' | 'ar')}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                >
                  <option value="fr">Français</option>
                  <option value="ar">Arabe</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Besoin juridique principal *
                </label>
                <select
                  required
                  value={primaryLegalNeed}
                  onChange={e => setPrimaryLegalNeed(e.target.value)}
                  style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                >
                  <option value="">Sélectionner...</option>
                  <option value="Droit du travail">Droit du travail</option>
                  <option value="Droit de la famille">Droit de la famille</option>
                  <option value="Droit commercial">Droit commercial</option>
                  <option value="Droit immobilier">Droit immobilier</option>
                  <option value="Droit pénal">Droit pénal</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                  Email *
                </label>
                <input
                  type="email" required value={email} onChange={e => setEmail(e.target.value)}
                  placeholder="votre@email.com" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>Mot de passe *</label>
                  <input
                    type="password" required value={password} onChange={e => setPassword(e.target.value)}
                    placeholder="8+ caractères" style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                    onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>Confirmer *</label>
                  <input
                    type="password" required value={confirm} onChange={e => setConfirm(e.target.value)}
                    placeholder="Répéter" style={inputStyle}
                    onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                    onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
                  />
                </div>
              </div>

              {error && (
                <div style={{ padding: '10px 14px', borderRadius: '8px', background: '#FEF2F2', border: '1px solid #FECACA', color: '#DC2626', fontSize: '13px' }}>
                  {error}
                </div>
              )}

              <button
                type="submit" disabled={loading}
                style={{
                  padding: '12px', borderRadius: '10px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  background: loading ? 'rgba(201,168,76,0.40)' : '#C9A84C',
                  border: 'none', color: '#fff',
                  fontSize: '14px', fontWeight: 600,
                  transition: 'background 0.2s', marginTop: '4px',
                }}
              >
                {loading ? 'Création…' : 'Créer mon compte'}
              </button>

              <p style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.45)', textAlign: 'center', lineHeight: 1.5 }}>
                En créant un compte vous acceptez nos conditions d'utilisation et notre politique de confidentialité.
              </p>
            </form>
          )}

          {!success && (
            <div style={{ marginTop: '16px', textAlign: 'center', paddingTop: '14px', borderTop: '1px solid rgba(201,168,76,0.10)' }}>
              <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)' }}>Déjà inscrit ? </span>
              <Link href="/client/login" style={{ fontSize: '13px', color: '#C9A84C', textDecoration: 'none', fontWeight: 600 }}>
                Se connecter
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
