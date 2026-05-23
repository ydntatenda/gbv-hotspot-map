import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { Nav } from '@/components/nav';
import { QueryProvider } from '@/lib/query-provider';

import './globals.css';

export const metadata: Metadata = {
  title: 'SFL — incident reporting demo',
  description:
    'Technical demonstration of an anonymous incident reporting and hotspot mapping system. Synthetic data only.',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <QueryProvider>
          <Nav />
          <main className="mx-auto max-w-5xl px-6 py-10">{children}</main>
          <footer className="border-t border-slate-200 bg-white">
            <div className="mx-auto max-w-5xl px-6 py-6 text-xs text-slate-500">
              Portfolio technical demo. Synthetic data only, not a live service.
            </div>
          </footer>
        </QueryProvider>
      </body>
    </html>
  );
}
