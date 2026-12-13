import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';
import { Navbar } from '@/components/layout/Navbar';

const geistSans = Geist({
  variable: '--font-geist-sans',
  subsets: ['latin'],
});

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
});

export const metadata: Metadata = {
  title: 'VCT Atlas — 2027 Open Valorant Esports Ecosystem',
  description:
    'Track every Valorant tournament, qualification pathway, bracket, match scoreboard, and Championship Points across the 2027 open VCT circuit.',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased dark`}
    >
      <body className="min-h-full flex flex-col bg-[#0B0E14] text-slate-100 font-sans selection:bg-[#FF4655]/30 selection:text-white">
        <Suspense fallback={<div className="h-14 border-b border-[#232938] bg-[#0B0E14]" />}>
          <Navbar />
        </Suspense>
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6">
          {children}
        </main>
        <footer className="border-t border-[#232938] bg-[#090C11] py-5 px-4 sm:px-6">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-300">VCT Atlas</span>
              <span>·</span>
              <span>Nov 2026 – 2027 Open Circuit Tracker</span>
            </div>
            <div>
              Press <kbd className="px-1.5 py-0.5 rounded bg-[#121620] border border-[#232938] font-mono text-[10px]">Ctrl+K</kbd> to jump anywhere
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
