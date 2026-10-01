"use client";

import {useEffect, useState, useRef} from "react";
import {useRouter} from "next/navigation";
import {io} from "socket.io-client";

export default function LiveScoreSocket({ activeKategori }: { activeKategori?: string }) {
 const router = useRouter();
 const [isRefreshing, setIsRefreshing] = useState(false);
 const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

 useEffect(() => {
  const SOCKET_URL =
   process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const socket = io(SOCKET_URL);

  socket.on("livescore_updated", (data: any) => {
   // Jika server mengirimkan kategori spesifik, hanya refresh jika cocok dengan kategori yang dibuka
   if (data && data.kategori && activeKategori) {
     const katTarget = String(data.kategori).toLowerCase().trim();
     const katAktif = String(activeKategori).toLowerCase().trim();
     if (katTarget !== katAktif && katTarget !== "all") {
       return; // Lewati refresh karena bukan kategori ini yang diupdate!
     }
   }

   // 🚀 Debounce 300ms: Jika beberapa wasit submit bersamaan, gabungkan ke tepat 1 kali refresh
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
  });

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
