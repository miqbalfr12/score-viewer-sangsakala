import { headers } from 'next/headers';
import { generateScoreViewerOg } from '@/lib/og-generator';

export const runtime = 'nodejs';
export const alt = 'Portal Verifikasi Pembayaran & Penerbitan Tiket';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const reqHeaders = await headers();
  const host = reqHeaders.get('host') || '';

  return generateScoreViewerOg({
    host,
    roleBadge: 'FINANCE & PAYMENT VERIFICATION',
    titleLine1: 'VALIDASI PEMBAYARAN &',
    titleLine2: 'TIKET ATLET.',
    description:
      'Panel bendahara dan panitia keuangan untuk memverifikasi bukti transfer pendaftaran kolektif serta penerbitan tiket resmi.',
    chips: [
      { icon: '💳', label: 'BUKTI TRANSFER' },
      { icon: '🎫', label: 'VERIFIKASI TIKET' },
      { icon: '⚡', label: 'AUTO WHATSAPP' },
    ],
  });
}
