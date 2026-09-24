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
  <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full shadow-lg font-bold text-sm animate-bounce z-50 flex items-center gap-2">
   <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
   Memperbarui Data...
  </div>
 );
}
