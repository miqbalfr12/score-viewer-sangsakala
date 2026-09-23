"use client";

import React, {useEffect, useState} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {CheckCircle, XCircle} from "lucide-react";
import {formatKategori} from "@/lib/format";
import ParticipantDashboard, { AthleteTimeline, TimelineStep, StepStatus } from "./ParticipantDashboard";
import { io } from "socket.io-client";

export default function CollectiveDashboard({id}: {id: string}) {
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 
  const [uploading, setUploading] = useState(false);
     
 const [error, setError] = useState("");
 // Map: { [participantId]: CategoryScore[] }
 const [collectiveScores, setCollectiveScores] = useState<Record<string, any[]>>({});
 const [scoresLoading, setScoresLoading] = useState(false);

 const [globalState, setGlobalState] = useState({
  tanding: false,
  upp: false,
  sertifikat: false,
 });
 const [isRefreshing, setIsRefreshing] = useState(false);
 const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
 const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");

  // Ambil kategoriKeys per peserta dari raw participants data
  const buildParticipantPayload = (rawParticipants: any[]) => {
   return rawParticipants.map((p: any) => {
    let kategoriKeys: string[] = [];
    if (Array.isArray(p.kategoriSlugs) && p.kategoriSlugs.length > 0) {
      kategoriKeys = p.kategoriSlugs;
    } else if (p.kategoriKeys) {
      kategoriKeys = p.kategoriKeys.split(/[,;\s]+/).map((k: string) => k.trim()).filter(Boolean);
    } else {
      const kategoriRaw = (p["Kategori"] || "").toString().trim();
      kategoriKeys = kategoriRaw
       .split(/[,;\s]+/)
       .map((k: string) => k.trim())
       .filter(Boolean);
    }

    const gbtByCat: Record<string, string> = {};
    const gbtElimByCat: Record<string, string> = {};
    if (Array.isArray(p.categoriesDetail)) {
      for (const cd of p.categoriesDetail) {
        if (cd.slug && cd.gbt && cd.gbt !== "-") {
          gbtByCat[cd.slug] = cd.gbt;
        }
        if (cd.slug && cd.gbtElim && cd.gbtElim !== "-") {
          gbtElimByCat[cd.slug] = cd.gbtElim;
        }
      }
    }

    return { id: p["ID Peserta"], kategoriKeys, gbtByCat, gbtElimByCat, categoriesDetail: p.categoriesDetail };
   });
  };

 const fetchCollectiveScores = async (participants: any[], force = false) => {
  if (!participants || participants.length === 0) return;
  if (!force) setScoresLoading(true);
  try {
   const payload = buildParticipantPayload(participants);
   const res = await fetch("/api/collective-scores", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ participants: payload, force }),
   });
   const result = await res.json();
   if (result.success) setCollectiveScores(result.data || {});
  } catch (err) {
   console.error(`[CollectiveDashboard] ❌ Gagal ambil skor kolektif:`, err);
  } finally {
   if (!force) setScoresLoading(false);
  }
 };

 const fetchDashboard = async () => {
  try {
   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id}),
   });
   const result = await res.json();
   if (result.success) {
    setData(result.data);
    // Setelah data dashboard ada, fetch semua skor sekali
    fetchCollectiveScores(result.data.participants || []);
   } else setError(result.message);
  } catch (err: any) {
   setError(err.message);
  } finally {
   setLoading(false);
  }
 };

 useEffect(() => {
  fetchDashboard();
  const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
  const eventSlug = isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026";
  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const socket = io(SOCKET_URL, { query: { event: eventSlug } });
  socket.on("sync_global_state", (state: any) => {
   if (state) setGlobalState((prev) => ({...prev, ...state}));
  });
  socket.on("global_state_changed", (state: any) => {
   if (state) setGlobalState((prev) => ({...prev, ...state}));
  });
  socket.on("livescore_updated", async () => {
   setIsRefreshing(true);
   // Refresh dashboard data + skor dengan force=true (bypass cache)
   await fetchDashboard();
   if (data?.participants) {
    await fetchCollectiveScores(data.participants, true);
   }
   setIsRefreshing(false);
  });
  socket.on(
   "push_notification",
   ({title, body}: {title: string; body: string}) => {
    if ("Notification" in window && Notification.permission === "granted") {
     new Notification(title, {body, icon: "/fespatigarut.png"});
    }
   }
  );
  
  return () => {
   socket.disconnect();
  };
 }, [id]);

 useEffect(() => {
  if ("Notification" in window && Notification.permission === "default") {
   Notification.requestPermission();
  }
 }, []);

 const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const selectedFiles = Array.from(e.target.files || []);
  if (selectedFiles.length === 0) return;

  setUploading(true);
  setError("");

  try {
   // Kompresi gambar di client sebelum kirim
   const compressImage = (file: File): Promise<string> => {
     return new Promise((resolve, reject) => {
       const reader = new FileReader();
       reader.readAsDataURL(file);
       reader.onload = (event) => {
         const img = new Image();
         img.src = event.target?.result as string;
         img.onload = () => {
           const canvas = document.createElement("canvas");
           const MAX_WIDTH = 800;
           const MAX_HEIGHT = 800;
           let width = img.width;
           let height = img.height;

           if (width > height) {
             if (width > MAX_WIDTH) {
               height *= MAX_WIDTH / width;
               width = MAX_WIDTH;
             }
           } else {
             if (height > MAX_HEIGHT) {
               width *= MAX_HEIGHT / height;
               height = MAX_HEIGHT;
             }
           }

           canvas.width = width;
           canvas.height = height;
           const ctx = canvas.getContext("2d");
           ctx?.drawImage(img, 0, 0, width, height);
           // Format to JPEG with 0.7 quality
           const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
           resolve(dataUrl);
         };
         img.onerror = (err) => reject(err);
       };
       reader.onerror = (err) => reject(err);
     });
   };

   const compressedFiles = await Promise.all(
    selectedFiles.map(async (file, idx) => {
     const base64 = await compressImage(file);
     return {
      fileBase64: base64,
      mimeType: "image/jpeg",
      fileName: `Bukti_${data.orderId}_Part${idx + 1}.jpg`,
     };
    })
   );

   const res = await fetch("/api/upload-bukti", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({ orderId: data.orderId, koordinator: data?.koordinator || "-", klub: data?.participants?.[0]?.["Klub"] || data?.participants?.[0]?.["Kontingen"] || "-", provinsi: data?.participants?.[0]?.["Provinsi"] || "-", kabupatenKota: data?.participants?.[0]?.["Kabupaten/Kota"] || "-", totalTagihan: data?.total || 0, files: compressedFiles }),
   });
   
   if (!res.ok) {
     const text = await res.text();
     if (text.includes("Request Entity Too Large") || res.status === 413) {
       throw new Error("Ukuran file masih terlalu besar (Maksimal 4MB).");
     }
     try {
       const result = JSON.parse(text);
       throw new Error(result.message || "Gagal mengunggah bukti.");
     } catch (e) {
       throw new Error(`Server Error (${res.status}): ${text.substring(0, 50)}`);
     }
   }

   const result = await res.json();
   if (result.success) {
    toast.success("Bukti berhasil diunggah! Menunggu validasi panitia.");
    fetchDashboard(); // Refresh data
   } else {
    setError(result.message);
   }
  } catch (err: any) {
   setError("Gagal mengunggah bukti: " + err.message);
  } finally {
   setUploading(false);
  }
 };

 if (loading)
  return <div className="text-center p-8">Memuat data kontingen...</div>;
 if (error)
  return <div className="text-center text-red-600 p-8">Error: {error}</div>;
 if (!data) return null;

  const hasPendingParts = Boolean(
    data.hasPendingParticipants || 
    (data.totalBelumBayar !== undefined && data.totalBelumBayar > 0) ||
    data.participants?.some((pt: any) => (pt["Status Tagihan"] || "").toUpperCase() !== "LUNAS")
  );
  const isLunas = data.statusTagihan?.toLowerCase() === "lunas" && !hasPendingParts;
  const currentStatus = isLunas ? "lunas" : (data.orderStatus?.toLowerCase() || data.statusTagihan?.toLowerCase() || (hasPendingParts ? "pending" : "lunas"));
  const hasBukti = Boolean(data.buktiUrl && data.buktiUrl.trim() !== "");

  let statusText = "Menunggu Pembayaran";
  let boxClasses = "bg-yellow-50 border-yellow-200";
  let titleClasses = "text-yellow-800";
  let pClasses = "text-yellow-700";

  if (currentStatus === "lunas") {
   statusText = "Lunas";
   boxClasses = "bg-green-50 border-green-200";
   titleClasses = "text-green-800";
   pClasses = "text-green-700";
  } else if (currentStatus === "ditolak") {
   statusText = "Bukti Pembayaran Ditolak";
   boxClasses = "bg-red-50 border-red-200";
   titleClasses = "text-red-800";
   pClasses = "text-red-700";
  } else if (
   currentStatus === "menunggu validasi" ||
   currentStatus === "revisi bukti" ||
   (hasBukti && currentStatus !== "lunas")
  ) {
   statusText = "Menunggu Validasi";
   boxClasses = "bg-blue-50 border-blue-200";
   titleClasses = "text-blue-800";
   pClasses = "text-blue-700";
  }

 const getStatus = (done: boolean | string, loading?: boolean): StepStatus => {
  if (done === "done" || done === true) return "done";
  if (done === "loading" || loading) return "loading";
  return "pending";
 };

 const isDitolak = currentStatus === "ditolak";
 
   const p = data.participants[0] || {};
   const isProvinsiMissing = !p["Provinsi"] || p["Provinsi"] === "-" || p["Provinsi"].trim() === "";
   const isKabupatenMissing = !p["Kabupaten/Kota"] || p["Kabupaten/Kota"] === "-" || p["Kabupaten/Kota"].trim() === "";
   const isProfileIncomplete = isProvinsiMissing || isKabupatenMissing;
    
   const isMenungguValidasi =
  !isLunas &&
  !isDitolak &&
  (hasBukti || currentStatus === "menunggu validasi" || currentStatus === "revisi bukti");
 const isBelumBayar = !isLunas && !isDitolak && !isMenungguValidasi;

 const timelineSteps: TimelineStep[] = [
  {label: "Pendaftaran Kolektif", status: "done"},
  {label: "Pembayaran & Bukti", status: getStatus(hasBukti || isLunas)},
  {label: "Validasi Panitia", status: getStatus(isLunas, isMenungguValidasi)},
  {label: "E-Ticket Diterbitkan", status: getStatus(isLunas)},
  {label: "Pertandingan", status: getStatus(globalState.tanding)},
  {label: "Pengumuman / UPP", status: getStatus(globalState.upp)},
  {label: "Sertifikat Elektronik", status: getStatus(globalState.sertifikat)},
 ];

 return (
  <div className="max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6 mt-6">
   {/* ── 1. PREMIUM HERO HEADER ── */}
   <motion.div
    initial={{opacity: 0, y: 20}}
    animate={{opacity: 1, y: 0}}
    className="relative rounded-[2rem] overflow-hidden shadow-2xl bg-gray-900 border border-gray-800">
    <div className="absolute -top-32 -right-32 w-96 h-96 bg-blue-600 rounded-full blur-[100px] opacity-20 pointer-events-none" />

    <div className="relative p-8 sm:p-12 flex flex-col items-center text-center">
     <div className="relative mb-6">
       <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-full bg-gray-800 ring-4 ring-gray-700 flex items-center justify-center text-blue-500 shadow-2xl">
        <svg
         className="w-12 h-12 p-2 opacity-80"
         fill="currentColor"
         viewBox="0 0 20 20">
         <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
        </svg>
       </div>
       {isLunas && (
        <div className="absolute bottom-0 right-0 w-10 h-10 bg-green-500 rounded-full border-4 border-gray-900 flex items-center justify-center shadow-lg transform transition-transform hover:scale-110">
         <svg
          className="w-5 h-5 text-white"
          fill="currentColor"
          viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
         </svg>
        </div>
       )}
     </div>

     <h2 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tight">
      {data.koordinator}
     </h2>
     <p className="text-blue-400 font-bold text-sm sm:text-base tracking-widest uppercase">
      KONTINGEN / KOLEKTIF
     </p>
     
     <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
      <div className="px-4 py-1.5 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-sm font-mono tracking-widest shadow-inner">
       ORDER ID: {data.orderId}
      </div>
      {(() => {
        const p0 = data.participants?.[0] || {};
        const asalSekolah = p0["Asal Sekolah"] && p0["Asal Sekolah"] !== "-" ? p0["Asal Sekolah"] : (p0["asalSekolah"] && p0["asalSekolah"] !== "-" ? p0["asalSekolah"] : "");
        const prov = p0["Provinsi"] && p0["Provinsi"] !== "-" ? p0["Provinsi"] : "";
        const kab = p0["Kabupaten/Kota"] && p0["Kabupaten/Kota"] !== "-" ? p0["Kabupaten/Kota"] : "";
        const wilayah = [kab, prov].filter(Boolean).join(", ");
        return (
          <>
            {asalSekolah && (
              <div className="px-4 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-semibold tracking-wide shadow-inner flex items-center gap-1.5">
               <span>🏫</span>
               <span>{asalSekolah}</span>
              </div>
            )}
            {wilayah && (
              <div className="px-4 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-xs font-semibold tracking-wide shadow-inner flex items-center gap-1.5">
               <span>📍</span>
               <span>{wilayah}</span>
              </div>
            )}
          </>
        );
      })()}
     </div>
    </div>
   </motion.div>

   {/* ── 2. TIMELINE PERJALANAN ── */}
   <motion.div
    initial={{opacity: 0, y: 20}}
    animate={{opacity: 1, y: 0}}
    transition={{delay: 0.1}}>
    <AthleteTimeline steps={timelineSteps} />
   </motion.div>

   {/* ── 3. E-TICKET / VALIDATION CARD ── */}
   <motion.div
    initial={{opacity: 0, y: 20}}
    animate={{opacity: 1, y: 0}}
    transition={{delay: 0.2}}>
    {!isLunas ? (
     <div
      className={`rounded-[2rem] p-6 sm:p-8 border shadow-xl relative overflow-hidden bg-white ${
       isDitolak
        ? "border-red-200"
        : isMenungguValidasi
          ? "border-yellow-200"
          : "border-gray-200"
      }`}>
      <div className="relative z-10 space-y-6">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div>
         <h3
          className={`text-lg sm:text-xl font-black flex items-center gap-2 ${
           isDitolak
            ? "text-red-700"
            : isMenungguValidasi
              ? "text-yellow-700"
              : "text-gray-800"
          }`}>
          {isDitolak
           ? "❌ Bukti Pembayaran Ditolak"
           : isMenungguValidasi
             ? "⟳ Sedang Diverifikasi Panitia..."
             : "⏳ Menunggu Pembayaran"}
         </h3>
         <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
          {isMenungguValidasi && !isDitolak
           ? "Panitia sedang mengecek mutasi transfer. Halaman akan update otomatis."
           : "Silakan selesaikan pembayaran untuk mengaktifkan E-Ticket seluruh peserta."}
         </p>
        </div>

          <div className="sm:text-right bg-gray-50 sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-gray-200">
           <span className="text-xs text-gray-500 font-semibold block">
            {data.totalBelumBayar && data.totalLunas ? "Sisa Tagihan Belum Bayar:" : "Total Tagihan:"}
           </span>
           <span className="text-2xl font-black text-gray-900">
            Rp {Number(data.totalBelumBayar ?? data.total).toLocaleString("id-ID")}
           </span>
           {data.totalBelumBayar && data.totalLunas ? (
            <span className="text-[11px] text-green-700 font-bold block">
             (Sudah Lunas: Rp {Number(data.totalLunas).toLocaleString("id-ID")})
            </span>
           ) : null}
          </div>
         </div>

         {/* Rincian Pendaftar */}
         <div className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 mt-4">
          <h4 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">Rincian Pendaftar ({data.participants.length} Orang)</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
           {data.participants.map((part: any, idx: number) => {
            const kat = part["Kategori"] || part["Kategori Lomba"] || "Kategori";
            const partStatus = (part["Status Tagihan"] || "").toUpperCase();
            const isPartLunas = partStatus === "LUNAS";
            const price = Number(part["Total Tagihan"]) || (kat.toLowerCase().includes("official") || kat.toLowerCase().includes("pendamping") ? 65000 : 185000);
            return (
             <div key={idx} className="flex flex-col text-sm bg-white px-3 py-2.5 rounded-lg border border-gray-100 shadow-sm gap-1">
              <div className="flex justify-between items-center">
               <span className="text-gray-800 font-bold truncate pr-2">{part["Nama Atlet"] || part["Nama Peserta"] || part["Name"] || "Peserta"}</span>
               <span className={`px-2 py-0.5 rounded text-[11px] font-bold ${isPartLunas ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}`}>
                {isPartLunas ? "✓ Lunas" : "⏳ Belum Bayar"}
               </span>
              </div>
              <div className="flex justify-between items-center text-xs text-gray-500 border-t border-gray-50 pt-1.5 mt-0.5">
               <span className="truncate pr-2">{formatKategori(kat)}</span>
               <span className="font-bold text-gray-800">Rp {price.toLocaleString("id-ID")}</span>
              </div>
             </div>
            );
           })}
          </div>
         </div>

       {isBelumBayar && (
        <div className="space-y-4">
         <div className="p-5 sm:p-6 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 border border-blue-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
          <div className="space-y-1">
           <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2.5 py-0.5 rounded-md">
            <span>🏦</span> Rekening Resmi Panitia
           </span>
           <div className="text-lg font-bold text-gray-800">
            {isSelekcab ? "Bank Mandiri" : "Bank Central Asia (BCA)"}
           </div>
           <div className="text-2xl sm:text-3xl font-mono font-black text-gray-900 tracking-wider">
            {isSelekcab ? "1770026066255" : "4460447688"}
           </div>
           <div className="text-sm font-semibold text-gray-600">
            Atas Nama: <strong className="text-gray-800">{isSelekcab ? "ALIF FIRMANSYAH" : "Ratih"}</strong>
           </div>
          </div>
          <button
           onClick={() => {
            const rek = isSelekcab ? "1770026066255" : "4460447688";
            const bankName = isSelekcab ? "Mandiri" : "BCA";
            navigator.clipboard.writeText(rek);
            toast.success(`Nomor rekening ${bankName} ${rek} berhasil disalin!`);
           }}
           className="self-start sm:self-center px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 shadow-sm transition-all flex items-center gap-2 active:scale-95">
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
           Salin No. Rekening
          </button>
         </div>
        </div>
       )}

       {(hasBukti || isDitolak) && (
        <div className="space-y-4">
         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gray-50 p-4 rounded-xl border border-gray-100">
          <div className="flex items-center gap-3">
           <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
            <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
           </div>
           <div>
            <p className="text-sm font-bold text-gray-800">Bukti Transfer Terunggah</p>
            <p className="text-xs text-gray-500">Menunggu pengecekan manual oleh tim finance.</p>
           </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {data.buktiUrl?.split(',').map((url: string, idx: number) => {
             const clean = url.trim();
             const full = clean.startsWith('/') ? `https://api.sangsakala.com${clean}` : clean;
             return (
              <a
               key={idx}
               href={full}
               target="_blank"
               rel="noreferrer"
               className="text-xs font-bold px-4 py-2 bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg shadow-sm transition-colors">
               Lihat Foto Bukti {data.buktiUrl.includes(',') ? `#${idx + 1}` : ''}
              </a>
             );
            })}
          </div>
         </div>
        </div>
       )}

       <div className="pt-4 border-t border-gray-100">
        <label className={`relative block w-full border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${uploading ? "bg-gray-50 border-gray-300" : isDitolak ? "bg-red-50 border-red-300 hover:bg-red-100" : "bg-gray-50 border-gray-300 hover:bg-gray-100"}`}>
         <input type="file" multiple accept="image/*" onChange={handleUpload} disabled={uploading} className="hidden" />
         <div className="space-y-1">
          <svg className={`mx-auto h-8 w-8 ${isDitolak ? "text-red-400" : "text-gray-400"}`} stroke="currentColor" fill="none" viewBox="0 0 48 48"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div className="text-sm font-bold text-blue-600">
           {uploading ? "Mengunggah..." : isDitolak ? "Unggah Ulang Bukti Transfer" : hasBukti ? "Ganti Bukti Transfer (bisa >= 1 foto)" : "Klik untuk unggah Bukti Transfer"}
          </div>
          <p className="text-xs text-gray-500">Maks. 4MB per foto (Bisa pilih beberapa foto sekaligus)</p>
         </div>
        </label>
       </div>
      </div>
     </div>
    ) : (
     <div className="rounded-[2rem] p-6 sm:p-8 bg-gradient-to-br from-green-400 to-emerald-600 text-white shadow-xl relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-white opacity-10 rounded-full blur-3xl pointer-events-none" />
      <div className="relative z-10 flex items-center gap-4">
       <div className="w-14 h-14 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
        <CheckCircle className="w-8 h-8 text-white" />
       </div>
       <div>
        <h3 className="text-xl font-black mb-1">Pembayaran Selesai!</h3>
        <p className="text-green-100 text-sm font-medium">
         Seluruh peserta dalam kolektif ini telah mendapatkan E-Ticket masing-masing.
        </p>
       </div>
      </div>
     </div>
    )}
   </motion.div>

   <div className="pt-8">
    <div className="flex items-center justify-between mb-6">
     <h3 className="text-xl font-black text-gray-800 tracking-tight">
      Daftar Peserta Kolektif ({data.participants.length})
     </h3>
    </div>
    
    <div className="flex flex-col gap-12">
     {/* Loading indicator saat scores sedang diambil pertama kali */}
     {scoresLoading && Object.keys(collectiveScores).length === 0 && (
      <div className="flex items-center justify-center gap-3 py-6 text-blue-600">
       <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
       <span className="text-sm font-bold">Mengambil data skor semua peserta...</span>
      </div>
     )}
     {data.participants.map((p: any, i: number) => {
      const participantId = p["ID Peserta"];
      const participantScores = collectiveScores[participantId];
      return (
       <div key={participantId || i} className="relative">
        <div className="bg-gray-50/50 rounded-3xl border-2 border-gray-100 p-2 sm:p-4 overflow-hidden relative">
         {/* Tab-like Badge */}
         <div className="absolute top-0 left-0 bg-blue-600 text-white font-black px-6 py-2 text-sm shadow-md z-20 rounded-br-[1.5rem] flex items-center gap-2">
          <svg className="w-4 h-4 text-blue-200" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" clipRule="evenodd" /></svg>
          PESERTA #{i + 1}
         </div>
         <div className="absolute top-0 right-0 w-32 h-32 bg-blue-100/50 rounded-full blur-3xl -mr-16 -mt-16 pointer-events-none"></div>
         <ParticipantDashboard
          id={participantId}
          isNested={true}
          prefetchedScores={participantScores}
         />
        </div>
       </div>
      );
     })}
    </div>
   </div>

   {isRefreshing && (
    <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full shadow-lg font-bold text-sm animate-bounce z-[100] flex items-center gap-2">
     <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
     Memperbarui Data...
    </div>
   )}
  </div>
 );
}
