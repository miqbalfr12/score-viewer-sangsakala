import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sangsakala Absen — Presensi & Registrasi Lapangan',
  description: 'Sistem Absensi & Registrasi Peserta Kejuaraan Sangsakala',
  manifest: '/manifest-absen.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Sangsakala Absen',
  },
  icons: {
    icon: '/icons/absen/icon-192x192.png',
    shortcut: '/icons/absen/icon-192x192.png',
    apple: '/icons/absen/apple-touch-icon.png',
  },
};

export default function AbsenLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="manifest" href="/manifest-absen.json" />
      <link rel="apple-touch-icon" href="/icons/absen/apple-touch-icon.png" />
      <meta name="theme-color" content="#10b981" />
      <meta name="apple-mobile-web-app-title" content="Sangsakala Absen" />
      {children}
    </>
  );
}
