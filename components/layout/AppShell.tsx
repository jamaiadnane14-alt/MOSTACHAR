'use client';
import MarbleBackground from '@/components/layout/MarbleBackground';
import TopBar           from '@/components/layout/TopBar';
import Sidebar          from '@/components/layout/Sidebar';

export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* Fixed marble background — z-0 */}
      <MarbleBackground />

      {/* App grid — z-1 */}
      <div
        className="app-grid"
        style={{ position: 'relative', zIndex: 1 }}
      >
        {/* Row 1: TopBar spans both columns */}
        <TopBar />

        {/* Row 2, Col 1: 72px icon sidebar */}
        <Sidebar />

        {/* Row 2, Col 2: page content */}
        <main style={{
          gridColumn: '2',
          gridRow: '2',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'transparent',
        }}>
          {children}
        </main>
      </div>
    </>
  );
}
