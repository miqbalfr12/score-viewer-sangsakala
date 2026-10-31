import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sangsakala Data Entry — Operator Entri Skor',
  description: 'Sistem Operator Entri & Verifikasi Nilai Skor Lapangan Sangsakala',
  manifest: '/manifest-data-entry.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Data Entry',
  },
  icons: {
    icon: '/icons/data-entry/icon-192x192.png',
    shortcut: '/icons/data-entry/icon-192x192.png',
    apple: '/icons/data-entry/apple-touch-icon.png',
  },
};

export default function DataEntryLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="manifest" href="/manifest-data-entry.json" />
      <link rel="apple-touch-icon" href="/icons/data-entry/apple-touch-icon.png" />
      <meta name="theme-color" content="#8b5cf6" />
      <meta name="apple-mobile-web-app-title" content="Data Entry" />
      {children}
    </>
  );
}
