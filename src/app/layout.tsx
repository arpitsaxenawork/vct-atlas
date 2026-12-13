import type { Metadata } from 'next';
import { Suspense } from 'react';
import Link from 'next/link';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { ThemeProvider } from '@/components/layout/ThemeProvider';
import { Navbar } from '@/components/layout/Navbar';
import { BrandLogo } from '@/components/layout/BrandLogo';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'VCT Atlas — Valorant Esports & 2027 Open Circuit',
  description:
    'Live Valorant matches, results, rankings, qualification pathways, and tournament brackets.',
  applicationName: 'VCT Atlas',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] font-sans selection:bg-[#FF4655]/20">
        <ThemeProvider>
          <Suspense
            fallback={
              <div className="h-12 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]" />
            }
          >
            <Navbar />
          </Suspense>
          <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-20 sm:pt-12 sm:pb-28">
            {children}
          </main>
          <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] py-3.5 px-4 sm:px-6">
            <div className="max-w-[1380px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
              <div className="flex items-center gap-3">
                <Link href="/" className="group">
                  <BrandLogo size="sm" showWordmark />
                </Link>
                <Link href="/tournaments" className="hover:text-[var(--text-primary)]">
                  Events
                </Link>
                <Link href="/roadmap" className="hover:text-[var(--text-primary)]">
                  Roadmap
                </Link>
                <Link href="/standings" className="hover:text-[var(--text-primary)]">
                  Standings
                </Link>
              </div>
              <span>Data via VLR.gg</span>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
