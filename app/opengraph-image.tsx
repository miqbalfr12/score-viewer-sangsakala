import { headers } from 'next/headers';
import { generateScoreViewerOg } from '@/lib/og-generator';

export const runtime = 'nodejs';
export const alt = 'Live Score & Klasemen Panahan Sangsakala';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const reqHeaders = await headers();
  const host = reqHeaders.get('host') || '';

  return generateScoreViewerOg({
    host,
    titleLine1: 'PAPAN SKOR DIGITAL',
    titleLine2: 'KLASEMEN REAL-TIME.',
    description:
      'Pantau perolehan poin per rambahan, eliminasi, dan peringkat juara panahan secara langsung di setiap bantalan.',
    chips: [
      { icon: '🎯', label: 'LIVE BANTALAN' },
      { icon: '⚡', label: 'LEADERBOARD REAL-TIME' },
      { icon: '🏆', label: 'BRACKET RESMI' },
    ],
  });
}
