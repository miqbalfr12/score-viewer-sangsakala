/**
 * Helper untuk mendeteksi eventSlug dari Host header atau query params
 */
export function resolveEventSlug(host: string, queryEvent?: string | null): string {
  // 1. Prioritas utama: query parameter eksplisit (?event=... atau ?eventSlug=...)
  if (queryEvent && queryEvent.trim()) {
    return queryEvent.trim();
  }

  // 2. Deteksi dari Host / Subdomain
  if (host) {
    const cleanHost = host.split(":")[0].toLowerCase().trim();
    const parts = cleanHost.split(".");

    // Jika subdomain ada (misal: "garut-horsebow-scoring.sangsakala.com")
    if (parts.length >= 2) {
      const subdomain = parts[0];
      const ignoredSubdomains = [
        "score",
        "scoring",
        "viewer",
        "leaderboard",
        "www",
        "admin",
        "api",
        "localhost",
      ];
      if (!ignoredSubdomains.includes(subdomain)) {
        return subdomain;
      }
    }
  }

  return "";
}

export interface PublicEventMeta {
  id?: string;
  title?: string;
  name?: string;
  slug?: string;
  description?: string;
  venue?: string;
  location?: string;
  faviconUrl?: string;
  viewerHeader?: {
    title?: string;
    subtitle?: string;
    logos?: Array<{ url: string; lightUrl?: string; darkUrl?: string; alt?: string }>;
  };
  og?: {
    badgeName?: string;
    location?: string;
    accentColor?: string;
    glowColor?: string;
    logoUrl?: string;
  };
  lock?: {
    isLocked?: boolean;
    message?: string;
    bypassKey?: string;
  };
}

export async function getEventMetadata(slug: string): Promise<PublicEventMeta | null> {
  if (!slug) return null;
  const API_URL =
    process.env.INTERNAL_API_URL ||
    process.env.SANGSAKALA_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:4000";

  try {
    const res = await fetch(`${API_URL}/events/public/${encodeURIComponent(slug)}`, {
      next: { revalidate: 60 },
    });
    if (res.ok) {
      const data = await res.json();
      return (data.event as PublicEventMeta) || null;
    }
  } catch (err) {
    console.error(`[Metadata Resolver] Failed to fetch event meta for "${slug}":`, err);
  }
  return null;
}
