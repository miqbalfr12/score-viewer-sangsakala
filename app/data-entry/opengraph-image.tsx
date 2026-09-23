import { headers } from 'next/headers';
import { generateScoreViewerOg } from '@/lib/og-generator';

export const runtime = 'nodejs';
export const alt = 'Portal Entry Skor Wasit & Scoring Desk Lapangan';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const reqHeaders = await headers();
  const host = reqHeaders.get('host') || '';

  return generateScoreViewerOg({
    host,
    roleBadge: 'TERMINAL WASIT & SCORING DESK',
    titleLine1: 'ENTRY SKOR &',
    titleLine2: 'INPUT BANTALAN.',
    description:
      'Portal resmi pencatatan poin per rambahan, validasi nilai wasit bantalan, dan sinkronisasi skor ke server utama.',
    chips: [
      { icon: '🎯', label: 'INPUT PER RAMBAHAN' },
      { icon: '⚖️', label: 'VALIDASI WASIT' },
      { icon: '⚡', label: 'SOCKET LIVE SYNC' },
    ],
  });
}
