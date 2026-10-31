"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";
import { resolveEventSlug } from "@/lib/eventResolver";

interface LiveScoreSocketProps {
  activeKategori?: string;
  eventSlug?: string;
}

export default function LiveScoreSocket({ activeKategori, eventSlug: propEventSlug }: LiveScoreSocketProps) {
  const router = useRouter();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    let resolvedSlug = propEventSlug;
    if (!resolvedSlug) {
      const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
      const searchParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      resolvedSlug = resolveEventSlug(host, searchParams?.get("event") || searchParams?.get("eventSlug"));
    }

    const effectiveSlug = resolvedSlug || "default";
    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
    const socket = io(SOCKET_URL, { query: { event: effectiveSlug } });

    const handleRefresh = (data: any) => {
      // Abaikan sinyal refresh jika khusus untuk event turnamen lain
      if (data && data.event && data.event !== "all" && data.event !== "default" && data.event !== effectiveSlug) {
        return;
      }

      // Jika server mengirimkan kategori spesifik, hanya lewati jika benar-benar kategori lain yang berbeda
      if (data && activeKategori) {
        const katAktif = String(activeKategori).toLowerCase().trim();
        const targets = [
          data.kategori,
          data.kategoriSlug,
          data.kategoriName,
        ]
          .filter(Boolean)
          .map((s: string) => String(s).toLowerCase().trim());

        // Jika ada target spesifik dan bukan 'all', lakukan verifikasi pencocokan
        if (targets.length > 0 && !targets.includes("all")) {
          const cleanAktif = katAktif.replace(/[-_\s]/g, "");
          const isMatch = targets.some((t: string) => {
            if (t === katAktif) return true;
            const cleanT = t.replace(/[-_\s]/g, "");
            return cleanT === cleanAktif || cleanT.includes(cleanAktif) || cleanAktif.includes(cleanT);
          });
          if (!isMatch) {
            return;
          }
        }
      }

      // SingleFlight debounce 300ms untuk mencegah double fetch / reload spam
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = setTimeout(() => {
        setIsRefreshing(true);
        router.refresh();
        setTimeout(() => setIsRefreshing(false), 800);
      }, 300);
    };

    socket.on("score_updated", handleRefresh);
    socket.on("score_deleted", handleRefresh);
    socket.on("target_face_updated", handleRefresh);
    socket.on("stage_toggled", handleRefresh);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
      socket.disconnect();
    };
  }, [activeKategori, propEventSlug, router]);

  if (!isRefreshing) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 bg-[#FF4655] text-white text-[10px] font-mono font-bold px-3 py-1.5 rounded-full shadow-lg shadow-red-950/40 animate-pulse select-none">
      <span className="w-2 h-2 rounded-full bg-white animate-ping" />
      <span>STREAMING LIVE UPDATE...</span>
    </div>
  );
}
