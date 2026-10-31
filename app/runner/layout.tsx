import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sangsakala Runner — Pengambilan Skor Lapangan',
  description: 'Sistem Runner & Pengambilan Kertas Skor Bantalan Lapangan Sangsakala',
  manifest: '/manifest-runner.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Sangsakala Runner',
  },
  icons: {
    icon: '/icons/runner/icon-192x192.png',
    shortcut: '/icons/runner/icon-192x192.png',
    apple: '/icons/runner/apple-touch-icon.png',
  },
};

export default function RunnerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="manifest" href="/manifest-runner.json" />
      <link rel="apple-touch-icon" href="/icons/runner/apple-touch-icon.png" />
      <meta name="theme-color" content="#f59e0b" />
      <meta name="apple-mobile-web-app-title" content="Sangsakala Runner" />
      {children}
    </>
  );
}
