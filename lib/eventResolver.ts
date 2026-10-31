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
