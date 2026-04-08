import type { Metadata } from 'next';
import '@/styles/globals.css';

export const metadata: Metadata = {
  title: 'Mizan Admin — Assistant Juridique Marocain',
  description: 'Panneau d\'administration — système de raisonnement juridique basé sur le droit marocain',
  icons: {
    icon: [
      { url: '/images/favicon.svg', type: 'image/svg+xml' },
      { url: '/images/favicon.png', type: 'image/png', sizes: '512x512' },
    ],
    shortcut: '/images/favicon.svg',
    apple: '/images/favicon.png',
  },
};

import { ParticlesBackground } from '@/components/ui/ParticlesBackground';
import I18nProvider from '@/components/I18nProvider';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body className="antialiased">
        <ParticlesBackground count={20} />
        <I18nProvider>
          {children}
          <LanguageSwitcher />
        </I18nProvider>
      </body>
    </html>
  );
}
