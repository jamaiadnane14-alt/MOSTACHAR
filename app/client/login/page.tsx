'use client';
export const dynamic = 'force-dynamic';
import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { signIn } from '@/lib/auth';
import type { User } from '@/lib/auth';
import { getBrowserClient } from '@/lib/supabase-browser';

export default function ClientLoginPage() {
  const router  = useRouter();
  const { t } = useTranslation();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [loading,  setLoading]  = useState(false);

  useEffect(() => {
    getBrowserClient().auth.getUser().then((result: { data: { user: User | null } }) => {
      const { data } = result;
      if (data.user) {
        const next = new URLSearchParams(window.location.search).get('next') || '/client/chat';
        router.replace(next);
      }
    });
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await signIn(email, password);
      const next = new URLSearchParams(window.location.search).get('next') || '/client/chat';
      router.replace(next);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : '';
      setError(message || t('login.error', 'Identifiants incorrects.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh', background: 'transparent',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: '24px', fontFamily: 'system-ui, -apple-system, sans-serif',
    }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: '36px' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <Image src="/images/app-logo.svg" alt="Al Moustachaar" width={6528} height={2724} priority style={{ height: 64, width: 'auto' }} />
          </div>
          <p style={{ fontSize: '13.5px', color: 'rgba(255,255,255,0.75)', marginTop: '12px' }}>
            {t('login.subtitle', 'Connectez-vous pour accéder à votre espace')}
          </p>
        </div>

        <div style={{
          background: 'rgba(22,34,54,0.70)', borderRadius: '16px',
          boxShadow: '0 4px 24px rgba(0,0,0,0.08)',
          padding: '32px 28px',
        }}>
          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                {t('login.email', 'Email')}
              </label>
              <input
                type="email" required value={email} onChange={e => setEmail(e.target.value)}
                placeholder="votre@email.com"
                style={{
                  width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                  border: '1.5px solid rgba(201,168,76,0.20)', borderRadius: '9px',
                  fontSize: '14px', color: '#e8ecf2', outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
              />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '12px', fontWeight: 600, color: '#e8ecf2', marginBottom: '6px' }}>
                {t('login.password', 'Mot de passe')}
              </label>
              <input
                type="password" required value={password} onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                style={{
                  width: '100%', padding: '10px 14px', boxSizing: 'border-box',
                  border: '1.5px solid rgba(201,168,76,0.20)', borderRadius: '9px',
                  fontSize: '14px', color: '#e8ecf2', outline: 'none',
                  transition: 'border-color 0.2s',
                }}
                onFocus={e => (e.target.style.borderColor = '#C9A84C')}
                onBlur={e  => (e.target.style.borderColor = 'rgba(201,168,76,0.20)')}
              />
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
              {loading ? t('login.connecting', 'Connexion…') : t('login.submit', 'Se connecter')}
            </button>
          </form>

          <div style={{ marginTop: '20px', textAlign: 'center', paddingTop: '16px', borderTop: '1px solid rgba(201,168,76,0.10)' }}>
            <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)' }}>{t('login.noAccount', 'Pas encore de compte ?')} </span>
            <Link href="/client/register" style={{ fontSize: '13px', color: '#C9A84C', textDecoration: 'none', fontWeight: 600 }}>
              {t('login.register', "S'inscrire")}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
