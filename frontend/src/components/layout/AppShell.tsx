import React from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { TopBar } from './TopBar';
import { MacDock } from './MacDock';
import { DevControlsPanel } from './DevControlsPanel';

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation();

  return (
    <div
      className="min-h-screen flex flex-col theme-transition"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      <TopBar />

      <main className="flex-1 pb-28">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-10"
        >
          {children}
        </motion.div>
      </main>

      <MacDock />
      <DevControlsPanel />
    </div>
  );
}
