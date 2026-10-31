"use client";

import { TacticalOutline } from "./TacticalOutline";
import React, {useEffect, useState} from "react";
import Link from "next/link";
import Script from "next/script";
import { openDokuCheckout, DOKU_JOKUL_SCRIPT_URL } from "@/lib/doku-popup";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {CheckCircle, XCircle} from "lucide-react";
import {formatKategori} from "@/lib/format";
import ParticipantDashboard, { AthleteTimeline, TimelineStep, StepStatus } from "./ParticipantDashboard";
import { io } from "socket.io-client";

export default function CollectiveDashboard({id, eventSlug}: {id: string; eventSlug?: string}) {
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 
  const [uploading, setUploading] = useState(false);
  const [checkingDoku, setCheckingDoku] = useState(false);
     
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
 const queryEvent = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("event") || "").toLowerCase() : "";
 const isSelekcab =
  host.includes("selekcab") ||
  host.includes("scoring-day") ||
  queryEvent.includes("selekcab") ||
  queryEvent.includes("scoring-day") ||
  Boolean(
   data?.eventSlug?.includes("selekcab") ||
   data?.eventSlug?.includes("scoring-day") ||
   data?.eventName?.toLowerCase().includes("selekcab") ||
   data?.participants?.some((p: any) =>
    (p?.["Event Slug"] && p["Event Slug"].toLowerCase().includes("selekcab")) ||
    (p?.["Kategori Lomba"] && p["Kategori Lomba"].toLowerCase().includes("selekcab")) ||
    (p?.["Kategori"] && p["Kategori"].toLowerCase().includes("selekcab"))
   )
  );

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

  const handleCheckDokuStatus = async (silent = false) => {
    if (!silent) setCheckingDoku(true);
    try {
      const lookup = data?.dokuInvoiceNumber || data?.orderId || id;
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const res = await fetch(`${API_URL}/payments/check-doku/${lookup}`, { cache: "no-store" });
      const json = await res.json();
      const status = json.status || json.data?.status;

      if (json.success && (status === "SUCCESS" || status === "LUNAS")) {
        if (!silent) toast.success("Pembayaran telah terverifikasi LUNAS!");
        await fetchDashboard();
        if (data?.participants) {
          await fetchCollectiveScores(data.participants, true);
        }
      } else if (!silent) {
        toast.info(json.message || `Status saat ini: ${status || "WAITING_PAYMENT"}. Silakan selesaikan pembayaran di DOKU.`);
      }
    } catch (e: any) {
      if (!silent) toast.error("Gagal memeriksa status pembayaran: " + e.message);
    } finally {
      if (!silent) setCheckingDoku(false);
    }
  };

  const [openingCheckout, setOpeningCheckout] = useState(false);

  const handleOpenDokuPopup = async () => {
    if (data?.dokuPaymentUrl && !data?.isDokuExpired) {
      openDokuCheckout(data.dokuPaymentUrl);
      return;
    }

    setOpeningCheckout(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const payableAmount = (data?.totalBelumBayar !== undefined && Number(data?.totalBelumBayar) > 0)
        ? Number(data.totalBelumBayar)
        : Number(data?.totalTagihan || data?.totalPrice || data?.total || 0);

      // Cek apakah ada KTA bundle yang masih belum bayar
      const unpaidKtaBundles = (data?.ktaBundles || []).filter(
        (kb: any) => !kb.isPaid && kb.ktaStatus !== "DALAM_PENGAJUAN" && (kb.ktaStatus !== "ACTIVE" || (!kb.ktaNumber && Number(kb.fee) > 0))
      );
      const isBundle = unpaidKtaBundles.length > 0;
      const endpoint = isBundle ? `${API_URL}/payments/bundle-checkout` : `${API_URL}/payments/checkout`;

      const body: any = {
        orderId: data?.orderId || id,
        amount: payableAmount,
      };
      if (isBundle) {
        body.bundleItems = unpaidKtaBundles.map((kb: any) => ({
          ...kb,
          noKta: kb.ktaNumber || kb.noKta,
          bundleFee: kb.fee,
        }));
        body.eventAmount = payableAmount - unpaidKtaBundles.reduce((acc: number, k: any) => acc + (k.fee || 0), 0);
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();

      if (json.success && json.paymentUrl) {
        setData((prev: any) => ({
          ...prev,
          dokuPaymentUrl: json.paymentUrl,
          dokuInvoiceNumber: json.invoiceNumber,
          isDokuExpired: false,
        }));
        openDokuCheckout(json.paymentUrl);
      } else {
        toast.error(json.message || "Gagal memperbarui sesi pembayaran.");
        if (data?.dokuPaymentUrl) openDokuCheckout(data.dokuPaymentUrl);
      }
    } catch (err: any) {
      toast.error("Gagal memuat sesi pembayaran: " + err.message);
      if (data?.dokuPaymentUrl) openDokuCheckout(data.dokuPaymentUrl);
    } finally {
      setOpeningCheckout(false);
    }
  };

  const fetchDashboard = async () => {
  try {
   const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
   const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
   const isIhc = host.includes("indonesia-horsebow-competition") || host.includes("ihc");
   const activeSlug = eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id, eventSlug: activeSlug}),
    cache: "no-store",
   });
   const result = await res.json();
   if (result.success) {
    setData(result.data);
    if (
      result.data.paymentMethod === "PAYMENT_GATEWAY" &&
      result.data.statusTagihan?.toLowerCase() !== "lunas"
    ) {
      const lookup = result.data.dokuInvoiceNumber || result.data.orderId || id;
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      fetch(`${API_URL}/payments/check-doku/${lookup}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((chk) => {
          const st = chk.status || chk.data?.status;
          if (chk.success && (st === "SUCCESS" || st === "LUNAS")) {
            fetchDashboard();
          }
        })
        .catch(() => {});
    }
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

  fetch(`${SOCKET_URL}/global-state?event=${eventSlug}`)
   .then((res) => res.json())
   .then((json) => {
    if (json.success && json.state) {
     setGlobalState((prev) => ({ ...prev, ...json.state }));
    }
   })
   .catch(() => {});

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
  return (
   <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
    <div className="relative w-16 h-16 flex items-center justify-center">
     <div className="absolute inset-0 border-2 border-[#FF4655]/20 clip-chamfer animate-pulse" />
     <div className="w-10 h-10 border-3 border-[#FF4655] border-t-transparent rounded-full animate-spin" />
    </div>
    <p className="font-display text-slate-500 font-bold uppercase tracking-[0.25em] text-xs animate-pulse">
     MEMUAT DATA KONTINGEN...
    </p>
   </div>
  );
 if (error)
  return (
   <div className="min-h-[60vh] flex items-center justify-center p-6">
    <div className="bg-[#121820] clip-chamfer border border-[#FF4655]/30 p-8 max-w-md w-full text-center shadow-[0_0_30px_rgba(255,70,85,0.1)] relative overflow-hidden">
     <div className="absolute top-0 right-0 w-48 h-48 bg-[#FF4655] opacity-[0.05] blur-[60px] pointer-events-none" />
     <div className="w-16 h-16 bg-[#FF4655]/10 clip-chamfer border border-[#FF4655]/30 flex items-center justify-center mx-auto mb-5 relative z-10">
      <span className="text-3xl">⚠️</span>
     </div>
     <h3 className="font-display text-xl font-bold text-white uppercase tracking-widest mb-3 relative z-10">TERJADI KESALAHAN</h3>
     <p className="text-[#FF4655]/80 font-medium text-sm relative z-10">{error}</p>
    </div>
   </div>
  );
 if (!data) return null;

  const hasPendingParts = Boolean(
    data.hasPendingParticipants || 
    (data.totalBelumBayar !== undefined && data.totalBelumBayar > 0) ||
    data.participants?.some((pt: any) => (pt["Status Tagihan"] || "").toUpperCase() !== "LUNAS")
  );
  const isLunas = data.statusTagihan?.toLowerCase() === "lunas" && !hasPendingParts;
  const currentStatus = isLunas ? "lunas" : (data.orderStatus?.toLowerCase() || data.statusTagihan?.toLowerCase() || (hasPendingParts ? "pending" : "lunas"));
  const hasBukti = Boolean(data.buktiUrl && data.buktiUrl.trim() !== "");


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
    
  const isPaymentGateway = data?.paymentMethod === "PAYMENT_GATEWAY";
  const isMenungguValidasi =
   !isLunas &&
   !isDitolak &&
   (hasBukti || currentStatus === "menunggu validasi" || currentStatus === "revisi bukti");
  const isBelumBayar = !isLunas && !isDitolak && !isMenungguValidasi;
  const isPartiallyPaid = Boolean(
    Number(data?.totalBelumBayar) > 0 && Number(data?.totalLunas) > 0
  );

 const timelineSteps: TimelineStep[] = [
  {label: "Pendaftaran Kolektif", status: "done"},
  {
   label: isPaymentGateway ? "Pembayaran Online" : "Pembayaran & Bukti",
   status: getStatus(isPaymentGateway ? isLunas : (hasBukti || isLunas)),
  },
  {label: "Validasi Panitia", status: getStatus(isLunas, isMenungguValidasi)},
  {label: "E-Ticket Diterbitkan", status: getStatus(isLunas)},
  {label: "Pertandingan", status: getStatus(globalState.tanding)},
  {label: "Pengumuman / UPP", status: getStatus(globalState.upp)},
  {label: "Sertifikat Elektronik", status: getStatus(globalState.sertifikat)},
 ];

 return (
  <div className="max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6 mt-6">
   <Script src={DOKU_JOKUL_SCRIPT_URL} strategy="afterInteractive" />
   {/* ── 1. TACTICAL CONTINGENT HERO DOSSIER ── */}
   <motion.div
    initial={{opacity: 0, y: 20}}
    animate={{opacity: 1, y: 0}}
    className="relative bg-white dark:bg-[#0F141E]/95 border border-slate-200 dark:border-white/10 clip-chamfer-card p-6 sm:p-8 mb-6 shadow-xl dark:shadow-2xl backdrop-blur-md overflow-hidden transition-colors"
   >
    <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" zIndex="z-20" />
    {/* Corner Crosshairs */}
    <div className="absolute top-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">+</div>
    <div className="absolute top-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">+</div>
    <div className="absolute bottom-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">+</div>
    <div className="absolute bottom-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">+</div>

    {/* Top HUD Strip */}
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4 mb-6">
      <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase">
        <span className="inline-block w-2 h-2 bg-[#FF4655] animate-ping" />
        // KONTINGEN DOSSIER // SYS.COLLECTIVE-2026
      </div>
      <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-white/60 bg-slate-100 dark:bg-white/5 px-2.5 py-1 border border-slate-200 dark:border-white/10">
        <span className={isLunas ? "text-emerald-400" : "text-amber-400"}>●</span>
        <span>{isLunas ? "VERIFIED CONTINGENT PASS" : "PAYMENT PENDING"}</span>
      </div>
    </div>

    {/* Contingent Identity Row */}
    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-slate-200 dark:border-white/10">
      {/* Contingent Emblem */}
      <div className="relative shrink-0">
        <div className="w-24 h-24 sm:w-28 sm:h-28 clip-chamfer bg-slate-100 dark:bg-[#0B0E14] border-2 border-slate-300 dark:border-white/20 flex items-center justify-center text-slate-500 shadow-[0_0_25px_rgba(255,70,85,0.15)]">
          <svg className="w-12 h-12 text-[#FF4655] opacity-80" fill="currentColor" viewBox="0 0 20 20">
            <path d="M13 6a3 3 0 11-6 0 3 3 0 016 0zM18 8a2 2 0 11-4 0 2 2 0 014 0zM14 15a4 4 0 00-8 0v3h8v-3zM6 8a2 2 0 11-4 0 2 2 0 014 0zM16 18v-3a5.972 5.972 0 00-.75-2.906A3.005 3.005 0 0119 15v3h-3zM4.75 12.094A5.973 5.973 0 004 15v3H1v-3a3 3 0 013.75-2.906z" />
          </svg>
        </div>
        {isLunas && (
          <div className="absolute -bottom-1 -right-1 w-8 h-8 bg-emerald-500 clip-chamfer flex items-center justify-center text-white font-black text-sm shadow-lg">
            ✓
          </div>
        )}
      </div>

      {/* Koordinator Details */}
      <div className="flex-1 text-center sm:text-left">
        <div className="font-mono text-[#FF4655] font-bold text-xs tracking-[0.2em] uppercase mb-1.5 flex items-center justify-center sm:justify-start gap-2">
          <span>// KOORDINATOR KONTINGEN</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none mb-3">
          {data.koordinator}
        </h1>
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
          <span className="px-3 py-1.5 clip-chamfer-btn bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-slate-300 font-bold font-mono text-[11px] tracking-wider">
            ORDER ID: {data.orderId}
          </span>
          <span className={`px-3 py-1.5 clip-chamfer-btn font-display font-bold text-[10px] uppercase tracking-widest ${
            isLunas ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-400" : "bg-amber-500/10 border border-amber-500/30 text-amber-400"
          }`}>
            {isLunas ? "✓ TAGIHAN LUNAS" : "⏳ MENUNGGU PEMBAYARAN"}
          </span>
        </div>
      </div>
    </div>

    {/* HUD Specs Grid */}
    {(() => {
      const p0 = data.participants?.[0] || {};
      const asalSekolah = p0["Asal Sekolah"] && p0["Asal Sekolah"] !== "-" ? p0["Asal Sekolah"] : (p0["asalSekolah"] && p0["asalSekolah"] !== "-" ? p0["asalSekolah"] : "");
      const prov = p0["Provinsi"] && p0["Provinsi"] !== "-" ? p0["Provinsi"] : "";
      const kab = p0["Kabupaten/Kota"] && p0["Kabupaten/Kota"] !== "-" ? p0["Kabupaten/Kota"] : "";
      const wilayah = [kab, prov].filter(Boolean).join(", ");
      const totalParts = data.participants?.length || 0;
      const hadirParts = data.participants?.filter((pt: any) => pt.isHadir || pt["Status Kehadiran"] === "Hadir").length || 0;

      return (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
          <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
            <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">// ORDER ID</span>
            <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tracking-wider">{data.orderId}</span>
          </div>
          <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
            <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">// TOTAL ATLET</span>
            <span className="text-xs font-mono font-bold text-[#FF4655] tracking-wider">{totalParts} ATLET</span>
          </div>
          <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
            <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">// ASAL SEKOLAH / KLUB</span>
            <span className="text-xs font-sans font-bold text-slate-900 dark:text-white truncate block">{asalSekolah || "-"}</span>
          </div>
          <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
            <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">// WILAYAH</span>
            <span className="text-xs font-sans font-bold text-slate-900 dark:text-white truncate block">{wilayah || "-"}</span>
          </div>
        </div>
      );
    })()}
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
      className={`clip-chamfer p-6 sm:p-8 border relative overflow-hidden bg-white dark:bg-[#121820] shadow-xl dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] ${
       isDitolak
        ? "border-[#FF4655]"
        : isMenungguValidasi
          ? "border-amber-500"
          : "border-white/10"
      }`}>
      <div className="relative z-10 space-y-6">
       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
        <div>
         <h3
          className={`font-display text-lg sm:text-xl font-bold uppercase tracking-widest flex items-center gap-2 ${
           isDitolak
            ? "text-[#FF4655]"
            : isMenungguValidasi
              ? "text-amber-500"
              : "text-slate-900 dark:text-white"
          }`}>
          {isDitolak
           ? "❌ Bukti Pembayaran Ditolak"
           : isMenungguValidasi
             ? "⟳ Sedang Diverifikasi Panitia..."
             : "⏳ Menunggu Pembayaran"}
         </h3>
         <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
          {isMenungguValidasi && !isDitolak
           ? "Panitia sedang mengecek mutasi transfer. Halaman akan update otomatis."
           : "Silakan selesaikan pembayaran untuk mengaktifkan E-Ticket seluruh peserta."}
         </p>
        </div>

          <div className="sm:text-right bg-slate-50 dark:bg-[#0f141f] p-4 clip-chamfer border border-slate-200 dark:border-white/5 shadow-inner">
           <span className="font-display text-xs text-slate-400 font-bold uppercase tracking-widest block mb-1">
            {isPartiallyPaid ? "Sisa Tagihan Belum Lunas:" : "Total Tagihan:"}
           </span>
           <span className="font-display text-2xl font-black text-[#FF4655] tracking-widest block">
            Rp {Number(data.totalBelumBayar ?? data.total).toLocaleString("id-ID")}
           </span>
           {isPartiallyPaid ? (
            <div className="flex flex-col sm:items-end gap-0.5 mt-1.5 text-[10px] font-mono">
             <span className="text-slate-400">
              Total Order: <strong className="text-slate-200">Rp {Number(data.totalTagihan || data.total).toLocaleString("id-ID")}</strong>
             </span>
             <span className="text-emerald-400 font-bold">
              ✓ Sudah Lunas: Rp {Number(data.totalLunas).toLocaleString("id-ID")}
             </span>
            </div>
           ) : null}
          </div>
         </div>

         {/* Rincian Pendaftar */}
         <div className="bg-slate-50 dark:bg-[#0f141f] p-5 clip-chamfer border border-slate-200 dark:border-white/5 mt-4">
          <div className="flex items-center justify-between mb-4">
           <h4 className="font-display text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em]">
            Rincian Pendaftar ({data.participants.length} Orang)
           </h4>
           <span className="text-[10px] font-mono text-slate-500">
            Perincian Status & Biaya Per Kategori
           </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
           {data.participants.map((part: any, idx: number) => {
            const pName = part["Nama Atlet"] || part["Nama Peserta"] || part["Name"] || "Peserta";
            const pId = part["ID Peserta"] || part["uniqueId"] || `P-${idx + 1}`;
            const pCategories = part.categoriesDetail || [];
            const pTotal = Number(part["Total Tagihan"] || part.totalPrice) || 0;
            const pLunas = Number(part["Total Lunas"] || part.totalLunas) || 0;
            const pBelum = Number(part["Total Belum Bayar"] || part.totalBelumBayar) || 0;
            const isAllLunas = pBelum === 0 && (pLunas > 0 || pTotal === 0);
            const isPartPartial = pLunas > 0 && pBelum > 0;

            return (
             <div key={idx} className="flex flex-col text-sm bg-[#1a2130] p-4 clip-chamfer-btn border border-white/5 shadow-sm gap-2.5 transition-colors hover:bg-white/[0.07]">
              {/* Header: Nama Atlet & Badge Status */}
              <div className="flex justify-between items-center pb-2 border-b border-white/10">
               <div className="flex items-center gap-2 truncate pr-2">
                <span className="text-white font-bold font-display uppercase tracking-wider truncate text-sm">
                 {pName}
                </span>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                 ({pId})
                </span>
               </div>
               <span className={`px-2 py-0.5 clip-chamfer-btn text-[9px] font-display font-bold uppercase tracking-widest shrink-0 ${
                isAllLunas
                 ? "bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/50"
                 : isPartPartial
                   ? "bg-amber-500/20 text-amber-400 border border-amber-500/50"
                   : "bg-red-500/20 text-red-400 border border-red-500/50"
               }`}>
                {isAllLunas ? "LUNAS" : isPartPartial ? "SEBAGIAN LUNAS" : "PENDING"}
               </span>
              </div>

              {/* Rincian Kategori yang Diikuti */}
              <div className="space-y-1.5 pt-1">
               <span className="text-[9px] font-mono text-slate-400 uppercase tracking-widest block">
                Kategori Lomba:
               </span>
               {pCategories.length > 0 ? (
                pCategories.map((cd: any, cIdx: number) => {
                 const isCatLunas = cd.isFreePass || (cd.paymentStatus || "").toUpperCase() === "LUNAS";
                 const catPrice = Number(cd.price || 30000);
                 const gbtInfo = cd.gbt && cd.gbt !== "-" ? ` • Bantalan: ${cd.gbt}` : "";

                 return (
                  <div
                   key={cIdx}
                   className={`flex items-center justify-between p-2 clip-chamfer-btn border text-xs ${
                    isCatLunas
                     ? "bg-[#0f141f]/80 border-emerald-500/30 text-slate-200"
                     : "bg-amber-500/5 border-amber-500/30 text-amber-200"
                   }`}
                  >
                   <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-semibold truncate">
                     {formatKategori(cd.name)}
                    </span>
                    <span className="text-[10px] font-mono text-slate-400">
                     Rp {catPrice.toLocaleString("id-ID")}{gbtInfo}
                    </span>
                   </div>
                   <span className={`px-1.5 py-0.5 text-[8.5px] font-display font-bold uppercase clip-chamfer-btn shrink-0 ${
                    isCatLunas
                     ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                     : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                   }`}>
                    {isCatLunas ? "✓ LUNAS" : "⏳ PENDING"}
                   </span>
                  </div>
                 );
                })
               ) : (
                <div className="flex justify-between items-center text-xs text-slate-300">
                 <span>{formatKategori(part["Kategori"] || "Kategori")}</span>
                 <span className="font-bold">Rp {pTotal.toLocaleString("id-ID")}</span>
                </div>
               )}
              </div>

              {/* KTA Bundling (jika ada) */}
              {part.bundleKta && (part.ktaFee > 0 || (part.bundleType && part.ktaNumber)) && (() => {
               const isKtaPaid = part.isKtaPaid ?? (part.ktaStatus === "ACTIVE" || part.ktaStatus === "DALAM_PENGAJUAN");
               return (
                <div className={`flex items-center justify-between p-2 clip-chamfer-btn border text-xs mt-0.5 ${
                 isKtaPaid ? "bg-blue-500/10 border-blue-500/30 text-blue-300" : "bg-amber-500/5 border-amber-500/30 text-amber-200"
                }`}>
                 <div className="flex flex-col pr-2 min-w-0">
                  <span className="font-semibold flex items-center gap-1 truncate">
                   🪪 {part.bundleType === "RENEWAL" ? "Perpanjangan KTA" : "KTA FESPATI Baru"}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                   Rp {Number(part.ktaFee > 0 ? part.ktaFee : (part.bundleType === "RENEWAL" ? 80000 : 125000)).toLocaleString("id-ID")}
                  </span>
                 </div>
                 <span className={`px-1.5 py-0.5 text-[8.5px] font-display font-bold uppercase clip-chamfer-btn shrink-0 ${
                  part.ktaStatus === "ACTIVE"
                   ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                   : isKtaPaid
                     ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                     : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
                 }`}>
                  {part.ktaStatus === "ACTIVE" ? "✓ KTA AKTIF" : isKtaPaid ? "KTA DIAJUKAN" : "⏳ PENDING"}
                 </span>
                </div>
               );
              })()}

              {/* Subtotal Atlet */}
              <div className="flex items-center justify-between pt-2 border-t border-white/5 text-[11px] font-mono mt-1">
               <span className="text-slate-400">Total Biaya Atlet:</span>
               <div className="flex items-center gap-2">
                {isPartPartial ? (
                 <>
                  <span className="text-emerald-400 text-[10px]">Lunas: Rp {pLunas.toLocaleString("id-ID")}</span>
                  <span className="text-[#FF4655] font-bold">Sisa: Rp {pBelum.toLocaleString("id-ID")}</span>
                 </>
                ) : (
                 <span className={`font-bold ${isAllLunas ? "text-emerald-400" : "text-[#FF4655]"}`}>
                  Rp {pTotal.toLocaleString("id-ID")}
                 </span>
                )}
               </div>
              </div>
             </div>
            );
           })}
          </div>
         </div>

       {isPaymentGateway ? (
        <div className="space-y-4">
         <div className="p-5 sm:p-6 bg-[#0f141f] border border-blue-500/30 clip-chamfer flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_0_25px_rgba(59,130,246,0.1)] relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-transparent to-red-600/10 pointer-events-none" />
          <div className="space-y-2 relative z-10">
           <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.2em] text-blue-400">
            <span>⚡</span> PEMBAYARAN ONLINE (DOKU)
           </span>
           <div className="text-lg font-bold text-white uppercase tracking-wider">
            QRIS & VIRTUAL ACCOUNT OTOMATIS
           </div>
           <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
            Pembayaran diverifikasi secara otomatis oleh sistem. Klik tombol di bawah untuk membuka popup pembayaran atau mengecek status terkini.
           </p>
           {data.dokuInvoiceNumber && (
            <div className="text-xs font-mono text-slate-300">
             INVOICE: <span className="text-emerald-400 font-bold">{data.dokuInvoiceNumber}</span>
            </div>
           )}
          </div>
          <div className="flex flex-col sm:flex-row gap-3 relative z-10 shrink-0">
           {(data.dokuPaymentUrl || data.paymentMethod === "PAYMENT_GATEWAY") && (
            <button
             type="button"
             disabled={openingCheckout}
             onClick={handleOpenDokuPopup}
             className="px-6 py-3.5 clip-chamfer-btn bg-[#FF4655] hover:bg-[#ff5866] text-white font-display text-xs font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(255,70,85,0.4)] transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
             <span>{openingCheckout ? "MEMUAT PEMBAYARAN..." : isPartiallyPaid ? `BAYAR SISA TAGIHAN (RP ${Number(data.totalBelumBayar).toLocaleString("id-ID")})` : data.isDokuExpired ? "PERBARUI & BAYAR DOKU" : "BUKA POPUP PEMBAYARAN DOKU"}</span>
            </button>
           )}
           <button
            type="button"
            onClick={() => handleCheckDokuStatus(false)}
            disabled={checkingDoku}
            className="px-5 py-3.5 clip-chamfer-btn bg-[#1a2130] hover:bg-white/10 border border-white/15 text-slate-200 font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
            <span>{checkingDoku ? "MENGECEK..." : "CEK STATUS PEMBAYARAN"}</span>
           </button>
          </div>
         </div>
        </div>
       ) : (
        <>
         {isBelumBayar && (
        <div className="space-y-4">
         <div className="p-5 sm:p-6 bg-slate-50 dark:bg-[#0f141f] border border-slate-200 dark:border-white/10 clip-chamfer flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-sm relative overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-transparent pointer-events-none"></div>
          <div className="space-y-2 relative z-10">
           <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.2em] text-blue-400">
            <span>🏦</span> Rekening Resmi Panitia
           </span>
           <div className="text-lg font-bold text-white uppercase tracking-wider">
            {isSelekcab ? "Bank Mandiri" : "Bank Central Asia (BCA)"}
           </div>
           <div className="font-display text-3xl sm:text-4xl font-black text-[#FF4655] tracking-[0.1em]">
            {isSelekcab ? "1770026066255" : "4460447688"}
           </div>
           <div className="text-xs font-bold text-slate-400 tracking-wider">
            ATAS NAMA: <strong className="text-slate-900 dark:text-white ml-1">{isSelekcab ? "ALIF FIRMANSYAH" : "RATIH"}</strong>
           </div>
          </div>
          <button
           onClick={() => {
            const rek = isSelekcab ? "1770026066255" : "4460447688";
            const bankName = isSelekcab ? "Mandiri" : "BCA";
            navigator.clipboard.writeText(rek);
            toast.success(`Nomor rekening ${bankName} ${rek} berhasil disalin!`);
           }}
           className="relative z-10 self-start sm:self-center px-6 py-3 clip-chamfer-btn bg-blue-600 hover:bg-blue-500 text-white font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 active:scale-95">
           <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2M8 5a2 2 0 012-2h2a2 2 0 012 2m0 0h2a2 2 0 012 2v3m2 4H10m0 0l3-3m-3 3l3 3"></path></svg>
           SALIN NO. REK
          </button>
         </div>
        </div>
       )}

       {(hasBukti || isDitolak) && (
        <div className="space-y-4">
         <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-[#0f141f] p-5 clip-chamfer border border-white/5">
          <div className="flex items-center gap-4">
           <div className="w-12 h-12 bg-blue-500/10 clip-chamfer border border-blue-500/20 flex items-center justify-center">
            <svg className="w-6 h-6 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"></path></svg>
           </div>
           <div>
            <p className="font-display text-sm font-bold text-white uppercase tracking-wider">Bukti Transfer Terunggah</p>
            <p className="text-xs text-slate-400 mt-1">Menunggu pengecekan manual oleh tim finance.</p>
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
               className="font-display text-[10px] font-bold uppercase tracking-widest px-4 py-2 bg-[#1a2130] border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 clip-chamfer-btn transition-colors">
               Lihat File {data.buktiUrl.includes(',') ? `#${idx + 1}` : ''}
              </a>
             );
            })}
          </div>
         </div>
        </div>
       )}

       <div className="pt-4 border-t border-white/5">
        <label className={`relative block w-full border-2 border-dashed border-white/10 bg-[#0f141f] p-8 text-center cursor-pointer transition-colors hover:border-[#FF4655]/50 hover:bg-white/5 ${uploading ? "opacity-50" : isDitolak ? "border-[#FF4655]/50 bg-[#FF4655]/5" : ""}`}>
         <input type="file" multiple accept="image/*" onChange={handleUpload} disabled={uploading} className="hidden" />
         <div className="space-y-3">
          <svg className={`mx-auto h-10 w-10 ${isDitolak ? "text-[#FF4655]" : "text-slate-500"}`} stroke="currentColor" fill="none" viewBox="0 0 48 48"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
          <div className="font-display text-sm font-bold uppercase tracking-widest text-blue-400">
           {uploading ? "MENGUNGGAH..." : isDitolak ? "UNGGAH ULANG BUKTI" : hasBukti ? "GANTI BUKTI (BISA >= 1)" : "UNGGAH BUKTI TRANSFER"}
          </div>
          <p className="text-xs text-slate-500 font-medium">Maks. 4MB per foto (Bisa pilih beberapa foto sekaligus)</p>
         </div>
        </label>
       </div>
        </>
       )}
      </div>
     </div>
    ) : (
     <div className="clip-chamfer p-6 sm:p-8 bg-emerald-50 dark:bg-[#10B981]/10 border border-emerald-300 dark:border-[#10B981]/30 shadow-md relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6">
      <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#10B981] opacity-20 rounded-full blur-[80px] pointer-events-none" />
      <div className="relative z-10 flex items-center gap-5">
       <div className="w-16 h-16 bg-[#10B981] clip-chamfer flex items-center justify-center shadow-lg">
        <CheckCircle className="w-8 h-8 text-white" />
       </div>
       <div>
        <h3 className="font-display text-2xl font-bold text-slate-900 dark:text-white uppercase tracking-[0.1em] mb-1">Pembayaran Selesai!</h3>
        <p className="text-slate-400 text-sm">
         Seluruh peserta dalam kolektif ini telah mendapatkan E-Ticket masing-masing.
        </p>
       </div>
      </div>
     </div>
    )}
   </motion.div>

   <div className="pt-4">
    <div className="flex items-center gap-3 mb-6">
      <div className="w-1.5 h-6 bg-[#FF4655]"></div>
      <div>
        <span className="font-mono text-[9px] text-[#FF4655] tracking-[0.25em] uppercase block">// 05_PARTICIPANT_ROSTER</span>
        <h3 className="font-display text-2xl sm:text-3xl font-black text-slate-900 dark:text-white uppercase tracking-[0.1em]">
          Daftar Atlet Kontingen ({data.participants.length})
        </h3>
      </div>
    </div>
    
    <div className="flex flex-col gap-4">
      {/* Loading indicator saat scores sedang diambil pertama kali */}
      {scoresLoading && Object.keys(collectiveScores).length === 0 && (
        <div className="flex items-center justify-center gap-3 py-8 text-slate-400 bg-[#0F141E] clip-chamfer border border-white/5">
          <div className="w-5 h-5 border-2 border-[#FF4655] border-t-transparent rounded-full animate-spin" />
          <span className="font-display text-xs font-bold uppercase tracking-widest text-slate-300">
            Mengambil data skor kontingen...
          </span>
        </div>
      )}
      {data.participants.map((p: any, i: number) => {
        const participantId = p["ID Peserta"];
        const participantScores = collectiveScores[participantId];
        return (
          <ParticipantDashboard
            key={participantId || i}
            id={participantId}
            isNested={true}
            participantIndex={i + 1}
            prefetchedScores={participantScores}
            eventSlug={eventSlug}
          />
        );
      })}
    </div>
  </div>

  {isRefreshing && (
    <div className="fixed bottom-4 right-4 bg-[#FF4655] text-white px-6 py-3 clip-chamfer-btn shadow-[0_0_15px_rgba(255,70,85,0.4)] font-display font-bold text-[10px] uppercase tracking-widest animate-pulse z-[100] flex items-center gap-3">
     <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
     MENSINKRONISASI DATA...
    </div>
   )}
  </div>
 );
}
