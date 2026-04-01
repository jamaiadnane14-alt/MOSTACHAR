import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Al Moustachaar — المستشار',
  description: 'Votre assistant juridique personnel basé sur le droit marocain',
};

// Client portal has its own layout — no AppShell, clean white UI
export default function ClientLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
