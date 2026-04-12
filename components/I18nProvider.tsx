'use client';
import { useEffect } from 'react';
import { I18nextProvider } from 'react-i18next';
import i18n from '@/lib/i18n';

const SUPPORTED_LANGUAGES = new Set(['en', 'fr', 'ar']);

function normalizeLanguage(input: string | null | undefined) {
  if (!input) return null;
  const short = input.toLowerCase().split('-')[0];
  return SUPPORTED_LANGUAGES.has(short) ? short : null;
}

function getPreferredLanguage() {
  const localStored = normalizeLanguage(window.localStorage.getItem('i18nextLng'));
  if (localStored) return localStored;

  return normalizeLanguage(window.navigator.language) || 'fr';
}

export default function I18nProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const preferred = getPreferredLanguage();
    if (preferred !== i18n.language) {
      void i18n.changeLanguage(preferred);
    }

    const applyDir = () => {
      document.documentElement.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
      document.documentElement.lang = i18n.language;
    };
    applyDir();
    i18n.on('languageChanged', applyDir);
    return () => {
      i18n.off('languageChanged', applyDir);
    };
  }, []);

  return <I18nextProvider i18n={i18n}>{children}</I18nextProvider>;
}
