'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase-browser';

type Step = 'checking' | 'available' | 'locked' | 'done' | 'error';

export default function SetupPage() {
  const router  = useRouter();
  const [step,      setStep]      = useState<Step>('checking');
  const [fullName,  setFullName]  = useState('');
  const [email,     setEmail]     = useState('');
  const [password,  setPassword]  = useState('');
  const [confirm,   setConfirm]   = useState('');
  const [errMsg,    setErrMsg]    = useState('');
  const [loading,   setLoading]   = useState(false);

  // Check if an admin already exists
  useEffect(() => {
    const checkAdmin = async () => {
      try {
        const result = await getBrowserClient()
          .from('profiles')
          .select('id', { count: 'exact', head: true })
          .eq('role', 'admin');

        const count = (result.count as number | null) ?? 0;
        setStep(count > 0 ? 'locked' : 'available');
      } catch {
        setStep('available'); // if table doesn't exist yet, allow setup
      }
    };

    checkAdmin();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrMsg('');
    if (password !== confirm) { setErrMsg('Les mots de passe ne correspondent pas.'); return; }
    if (password.length < 8)  { setErrMsg('Minimum 8 caractères.'); return; }

    setLoading(true);
    const db = getBrowserClient();

    try {
      // 1. Sign up
      const { data, error: signUpErr } = await db.auth.signUp({ email, password });
      if (signUpErr) throw signUpErr;
      if (!data.user) throw new Error('Aucun utilisateur retourné.');

      // 2. Upsert profile as admin
      const { error: profileErr } = await db.from('profiles').upsert({
        id:        data.user.id,
        full_name: fullName,
        business_context: null,
        role:      'admin',
        plan:      'enterprise',
      });
      if (profileErr) throw profileErr;

      setStep('done');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erreur lors de la création du compte.';
      setErrMsg(message || 'Erreur lors de la création du compte.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '10px 14px', boxSizing: 'border-box',
    border: '1.5px solid rgba(201,168,76,0.25)', borderRadius: '9px',
    background: 'rgba(201,168,76,0.04)', outline: 'none',
    color: '#0D1B3E', fontSize: '13.5px',
    fontFamily: 'inherit', transition: 'border-color 0.2s',
  };

  return (
    <div style={{
      minHeight: '100vh', background: '#F8FAFF',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif',
      position: 'relative',
    }}>
      <div className="pattern-bg"    style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
      <div className="futuristic-grid" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none' }} />
      <div style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', background: 'radial-gradient(ellipse 70% 55% at 60% 0%, rgba(201,168,76,0.18) 0%, transparent 65%)' }} />

      <div style={{
        position: 'relative', zIndex: 1,
        width: '100%', maxWidth: '420px',
        background: 'rgba(255,255,255,0.92)',
        border: '1px solid rgba(201,168,76,0.22)',
        borderRadius: '20px',
        backdropFilter: 'blur(24px)',
        padding: '40px 36px',
        boxShadow: '0 24px 64px rgba(201,168,76,0.10)',
      }}>

        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '11px', fontWeight: 600, color: 'rgba(201,168,76,0.55)', letterSpacing: '0.28em', marginBottom: '10px' }}>
            Al Moustachaar — المستشار
          </div>
          <h1 style={{ fontSize: '20px', fontWeight: 600, color: '#0D1B3E', marginBottom: '6px' }}>
            Configuration initiale
          </h1>
          <p style={{ fontSize: '12.5px', color: 'rgba(13,27,62,0.50)', lineHeight: 1.5 }}>
            Créez votre compte administrateur
          </p>
        </div>

        {/* States */}
        {step === 'checking' && (
          <p style={{ textAlign: 'center', color: 'rgba(201,168,76,0.50)', fontSize: '13px' }}>Vérification…</p>
        )}

        {step === 'locked' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '40px', marginBottom: '16px' }}>🔒</div>
            <p style={{ color: '#C9A84C', fontSize: '15px', fontWeight: 500, marginBottom: '8px' }}>Déjà configuré</p>
            <p style={{ color: 'rgba(13,27,62,0.50)', fontSize: '13px', marginBottom: '24px' }}>
              Un compte administrateur existe déjà. Cette page est désactivée.
            </p>
            <button
              onClick={() => router.push('/login')}
              style={{
                padding: '10px 24px', borderRadius: '10px', cursor: 'pointer',
                background: 'rgba(201,168,76,0.15)', border: '1px solid rgba(201,168,76,0.35)',
                color: '#C9A84C', fontSize: '13px', fontWeight: 500,
              }}
            >
              Aller à la connexion
            </button>
          </div>
        )}

        {step === 'done' && (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '44px', marginBottom: '16px' }}>✅</div>
            <p style={{ color: '#6EE7B7', fontSize: '15px', fontWeight: 500, marginBottom: '8px' }}>Compte créé avec succès</p>
            <p style={{ color: 'rgba(13,27,62,0.50)', fontSize: '13px', lineHeight: 1.6, marginBottom: '24px' }}>
              Vérifiez votre email pour confirmer votre compte, puis connectez-vous.
            </p>
            <button
              onClick={() => router.push('/login')}
              style={{
                padding: '11px 28px', borderRadius: '10px', cursor: 'pointer',
                background: 'linear-gradient(135deg, rgba(201,168,76,0.85), rgba(160,120,48,0.90))',
                border: '1px solid rgba(201,168,76,0.45)',
                color: '#0D1B3E', fontSize: '14px', fontWeight: 700,
              }}
            >
              Aller à la connexion →
            </button>
          </div>
        )}

        {step === 'available' && (
          <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'rgba(201,168,76,0.65)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                NOM COMPLET
              </label>
              <input
                required value={fullName} onChange={e => setFullName(e.target.value)}
                placeholder="Votre nom" style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.60)')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.25)')}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'rgba(201,168,76,0.65)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                EMAIL
              </label>
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="admin@votrecabinet.ma" style={inputStyle}
                onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.60)')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.25)')}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'rgba(201,168,76,0.65)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                  MOT DE PASSE
                </label>
                <input
                  type="password" required value={password} onChange={e => setPassword(e.target.value)}
                  placeholder="8+ caractères" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.60)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.25)')}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '11px', fontWeight: 600, color: 'rgba(201,168,76,0.65)', letterSpacing: '0.08em', marginBottom: '6px' }}>
                  CONFIRMER
                </label>
                <input
                  type="password" required value={confirm} onChange={e => setConfirm(e.target.value)}
                  placeholder="Répéter" style={inputStyle}
                  onFocus={e => (e.target.style.borderColor = 'rgba(201,168,76,0.60)')}
                  onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.25)')}
                />
              </div>
            </div>

            {errMsg && (
              <div style={{ padding: '10px 14px', borderRadius: '8px', background: 'rgba(239,68,68,0.10)', border: '1px solid rgba(239,68,68,0.25)', color: '#F87171', fontSize: '12.5px' }}>
                {errMsg}
              </div>
            )}

            <div style={{ padding: '12px 14px', borderRadius: '9px', background: 'rgba(201,168,76,0.06)', border: '1px solid rgba(201,168,76,0.15)', fontSize: '11.5px', color: 'rgba(13,27,62,0.50)', lineHeight: 1.5 }}>
              ⚠ Cette page sera automatiquement verrouillée après la création du premier compte admin.
            </div>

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
                fontSize: '14px', fontWeight: 700, letterSpacing: '0.04em',
                transition: 'all 0.2s', marginTop: '4px',
              }}
            >
              {loading ? 'Création…' : 'Créer le compte administrateur'}
            </button>
          </form>
        )}

      </div>
    </div>
  );
}
