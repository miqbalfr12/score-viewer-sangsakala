"use client";

import {useEffect, useState, useRef} from "react";
import {useRouter} from "next/navigation";
import {io} from "socket.io-client";

export default function LiveScoreSocket({ activeKategori }: { activeKategori?: string }) {
 const router = useRouter();
 const [isRefreshing, setIsRefreshing] = useState(false);
 const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

 useEffect(() => {
  const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  const isGhs = host.includes("garut-horsebow-scoring");
  const isSelekcab = !isGhs && (host.includes("selekcab") || host.includes("scoring-day"));
  const eventSlug = isGhs
    ? "garut-horsebow-scoring"
    : isSelekcab
    ? "scoring-day-selekcab-garut-2026"
    : "indonesia-horsebow-competition-2026";

  const SOCKET_URL =
   process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const socket = io(SOCKET_URL, { query: { event: eventSlug } });

  const handleRefresh = (data: any) => {
    // Abaikan sinyal refresh jika khusus untuk event turnamen lain
    if (data && data.event && data.event !== "all" && data.event !== "default" && data.event !== eventSlug) {
      return;
    }

    // Jika server mengirimkan kategori spesifik, hanya lewati jika benar-benar kategori lain yang berbeda
    if (data && activeKategori) {
      const katAktif = String(activeKategori).toLowerCase().trim();
      const targets = [
        data.kategori,
        data.kategoriSlug,
        data.kategoriName,
      ].filter(Boolean).map((s: string) => String(s).toLowerCase().trim());

      // Jika ada target spesifik dan bukan 'all', lakukan verifikasi pencocokan
      if (targets.length > 0 && !targets.includes("all")) {
        const cleanAktif = katAktif.replace(/[-_\s]/g, "");
        const isMatch = targets.some((t: string) => {
          if (t === katAktif) return true;
          const cleanT = t.replace(/[-_\s]/g, "");
          return cleanT === cleanAktif || cleanT.includes(cleanAktif) || cleanAktif.includes(cleanT);
        });
        if (!isMatch) {
          return; // Lewati refresh karena kategori yang berbeda
        }
      }
    }

    // 🚀 Debounce 300ms: Jika beberapa wasit/data-entry submit bersamaan, gabungkan ke tepat 1 kali refresh
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      setIsRefreshing(true);
      router.refresh();
      setTimeout(() => {
        setIsRefreshing(false);
      }, 1500);
    }, 300);
  };

  socket.on("livescore_updated", handleRefresh);
  socket.on("stages_updated", handleRefresh);

  return () => {
   if (debounceTimerRef.current) {
     clearTimeout(debounceTimerRef.current);
   }
   socket.disconnect();
  };
 }, [router, activeKategori]);

 if (!isRefreshing) return null;

 return (
  <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 bg-[#0E131B]/95 backdrop-blur-md text-[#ECE8E1] border border-[#FF4655] px-4 py-2.5 shadow-[0_0_25px_rgba(255,70,85,0.4)] font-mono text-xs font-bold tracking-wider uppercase select-none">
   <div className="relative flex h-2.5 w-2.5">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF4655] opacity-75" />
    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF4655]" />
   </div>
   <span>SYS.SYNC // MEMPERBARUI DATA...</span>
  </div>
 );
}
