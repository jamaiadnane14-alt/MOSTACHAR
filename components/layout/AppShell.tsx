'use client';
import MarbleBackground from '@/components/layout/MarbleBackground';
import AdminTopBar       from '@/components/layout/AdminTopBar';
import Sidebar          from '@/components/layout/Sidebar';
import { motion }       from 'framer-motion';

interface AppShellProps {
  children: React.ReactNode;
  topBar?: React.ReactNode;
}

export default function AppShell({ children, topBar }: AppShellProps) {
  return (
    <>
      {/* Fixed marble background — z-0 */}
      <MarbleBackground />

      {/* App grid — z-1 */}
      <div
        className="app-grid"
        style={{ 
          position: 'relative', 
          zIndex: 1,
          perspective: '1200px',
          overflow: 'hidden'
        }}
      >
        {/* Row 1: TopBar spans both columns */}
        {topBar || <AdminTopBar />}

        {/* Row 2, Col 1: 72px icon sidebar */}
        <Sidebar />

        {/* Row 2, Col 2: page content — Floating Workspace */}
        <main className="app-main" style={{
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          background: 'transparent',
          transformStyle: 'preserve-3d',
          padding: '20px',
        }}>
          <motion.div
            initial={{ opacity: 0, rotateX: 10, y: 40 }}
            animate={{ opacity: 1, rotateX: 0, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              width: '100%',
              height: '100%',
              transformStyle: 'preserve-3d',
            }}
          >
            {children}
          </motion.div>
        </main>
      </div>
    </>
  );
}

