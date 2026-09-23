import { headers } from 'next/headers';
import { generateScoreViewerOg } from '@/lib/og-generator';

export const runtime = 'nodejs';
export const alt = 'Portal Runner & Line Marshal Dispatch Lapangan';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image() {
  const reqHeaders = await headers();
  const host = reqHeaders.get('host') || '';

  return generateScoreViewerOg({
    host,
    roleBadge: 'FIELD MARSHAL & RUNNER SYSTEM',
    titleLine1: 'MONITOR LAPANGAN &',
    titleLine2: 'TARGET RUNNER.',
    description:
      'Antrean panggilan bantalan, runner scoresheet fisik, pemantauan status target, dan koordinasi panitia lapangan.',
    chips: [
      { icon: '🏃', label: 'TARGET DISPATCH' },
      { icon: '📋', label: 'SCORESHEET QUEUE' },
      { icon: '⚡', label: 'STATUS MONITOR' },
    ],
  });
}
