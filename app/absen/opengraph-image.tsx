import { headers } from 'next/headers';
import { generateScoreViewerOg } from '@/lib/og-generator';

export const runtime = 'nodejs';
export const alt = 'Portal Scanner Absensi & Registrasi Ulang Atlet';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const reqHeaders = await headers();
  const host = reqHeaders.get('host') || '';

  return generateScoreViewerOg({
    host,
    roleBadge: 'PORTAL ABSENSI & VERIFIKASI',
    titleLine1: 'SCANNER TIKET &',
    titleLine2: 'ABSENSI ATLET.',
    description:
      'Sistem pemindaian QR Code tiket peserta, verifikasi kehadiran atlet, dan check-in resmi sebelum jadwal bertanding.',
    chips: [
      { icon: '📷', label: 'QR CODE SCANNER' },
      { icon: '✓', label: 'CHECK-IN OTOMATIS' },
      { icon: '⚡', label: 'SYNC REAL-TIME' },
    ],
  });
}
