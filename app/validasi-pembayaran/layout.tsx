import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sangsakala Validasi Pembayaran — Keuangan Peserta',
  description: 'Sistem Verifikasi Pembayaran & Rekonsiliasi Transaksi Peserta Sangsakala',
  manifest: '/manifest-validasi-pembayaran.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Validasi Bayar',
  },
  icons: {
    icon: '/icons/validasi-pembayaran/icon-192x192.png',
    shortcut: '/icons/validasi-pembayaran/icon-192x192.png',
    apple: '/icons/validasi-pembayaran/apple-touch-icon.png',
  },
};

export default function ValidasiPembayaranLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <link rel="manifest" href="/manifest-validasi-pembayaran.json" />
      <link rel="apple-touch-icon" href="/icons/validasi-pembayaran/apple-touch-icon.png" />
      <meta name="theme-color" content="#06b6d4" />
      <meta name="apple-mobile-web-app-title" content="Validasi Bayar" />
      {children}
    </>
  );
}
