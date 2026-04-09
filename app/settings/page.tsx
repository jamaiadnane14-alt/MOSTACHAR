"use client";
import { useTranslation } from 'react-i18next';

import { motion } from "framer-motion";
import AppShell from "@/components/layout/AppShell";
import { fadeUp, staggerContainer } from "@/lib/animations";
import { AnimatedCard } from "@/components/ui/AnimatedCard";
import { AnimatedTitle } from "@/components/ui/AnimatedTitle";

export default function SettingsPage() {
  const { t } = useTranslation();
  return (
    <AppShell>
      <div className="page-shell" style={{ color: '#f0f4f8' }}>
        {/* Header */}
        <motion.div variants={fadeUp} initial="hidden" animate="visible" style={{ marginBottom: '28px' }}>
          <AnimatedTitle text={t('settings.title', 'Paramètres')} className="text-gradient" style={{ fontFamily: 'var(--font-display)', fontSize: '28px', fontWeight: 400 }} />
          <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.45)', marginTop: '4px' }}>
            {t('settings.subtitle', 'Gérez votre profil et vos préférences')}
          </p>
        </motion.div>

        <motion.div variants={staggerContainer} initial="hidden" animate="visible" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
          {/* Profil */}
          <AnimatedCard delayOverride={0}>
            <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#f0f4f8', marginBottom: '16px', borderBottom: '1px solid rgba(212,175,55,0.1)', paddingBottom: '12px' }}>
              {t('settings.profile', 'Profil')}
            </h2>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              <div style={{
                width: 64, height: 64, borderRadius: '50%',
                background: 'linear-gradient(135deg, #c9a84c, #a88632)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px',
                border: '2px solid rgba(212,175,55,0.3)',
              }}>
                <span className="animate-bob">👤</span>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>{t('settings.name', 'Nom')}</span>
                  <span style={{ fontSize: '14px', fontWeight: 500 }}>Utilisateur Admin</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '13px', color: 'rgba(255,255,255,0.6)' }}>{t('settings.email', 'Email')}</span>
                  <span style={{ fontSize: '14px', fontWeight: 500 }}>admin@almoustachaar.ma</span>
                </div>
              </div>
            </div>
          </AnimatedCard>

          {/* Préférences */}
          <AnimatedCard delayOverride={1}>
            <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#f0f4f8', marginBottom: '16px', borderBottom: '1px solid rgba(212,175,55,0.1)', paddingBottom: '12px' }}>
              {t('settings.preferences', 'Préférences')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{t('settings.darkTheme', 'Thème sombre')}</span>
                <span style={{ fontSize: '12px', padding: '4px 12px', borderRadius: '12px', background: 'rgba(212,175,55,0.15)', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.3)' }}>{t('settings.enabled', 'Activé')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{t('settings.emailNotifications', 'Notifications par email')}</span>
                <span style={{ fontSize: '12px', padding: '4px 12px', borderRadius: '12px', background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.1)' }}>{t('settings.disabled', 'Désactivé')}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{t('settings.defaultLanguage', 'Langue par défaut')}</span>
                <span style={{ fontSize: '13px', fontWeight: 500 }}>Français</span>
              </div>
            </div>
          </AnimatedCard>

          {/* Abonnement */}
          <AnimatedCard delayOverride={2}>
            <h2 style={{ fontSize: '16px', fontWeight: 500, color: '#f0f4f8', marginBottom: '16px', borderBottom: '1px solid rgba(212,175,55,0.1)', paddingBottom: '12px' }}>
              {t('settings.subscription', 'Abonnement')}
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{t('settings.currentPlan', 'Plan actuel')}</span>
                <span style={{ fontSize: '12px', padding: '4px 12px', borderRadius: '12px', background: 'rgba(212,175,55,0.15)', color: '#D4AF37', border: '1px solid rgba(212,175,55,0.3)', fontWeight: 600 }}>PRO</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)' }}>{t('settings.nextBilling', 'Prochaine facturation')}</span>
                <span style={{ fontSize: '14px', fontWeight: 500 }}>15 Nov 2026</span>
              </div>
              <button style={{
                alignSelf: 'flex-start', marginTop: '8px',
                padding: '8px 16px', borderRadius: '8px', cursor: 'pointer',
                background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.15)',
                color: 'rgba(255,255,255,0.8)', fontSize: '13px', transition: 'all 0.2s',
              }}
              onMouseEnter={e => { (e.target as HTMLButtonElement).style.background = 'rgba(255,255,255,0.1)'; }}
              onMouseLeave={e => { (e.target as HTMLButtonElement).style.background = 'rgba(255,255,255,0.05)'; }}
              >
                {t('settings.viewHistory', "Voir l'historique")}
              </button>
            </div>
          </AnimatedCard>
        </motion.div>
      </div>
    </AppShell>
  );
}
