import React from 'react';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

interface PageShellProps {
  children: React.ReactNode;
  hideFooter?: boolean;
}

export function PageShell({ children, hideFooter = false }: PageShellProps) {
  return (
    <div className="min-h-[100svh] flex flex-col bg-[#080610] text-white">
      <Navbar />
      <main className="flex-1">{children}</main>
      {!hideFooter && <Footer />}
    </div>
  );
}
