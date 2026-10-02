"use client";

import { io } from "socket.io-client";
import React, {useState, useEffect, useMemo} from "react";
import {toast} from "sonner";
import {formatKategori} from "@/lib/format";
import {motion, AnimatePresence} from "framer-motion";

const playBeep = (type: "scan" | "success" | "error" | "click" = "scan") => {
 const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
 if (!AudioContext) return;
 const ctx = new AudioContext();
 const osc = ctx.createOscillator();
 const gain = ctx.createGain();

 osc.connect(gain);
 gain.connect(ctx.destination);

 if (type === "success") {
  osc.type = "triangle";
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.1);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.3);
 } else if (type === "error") {
  osc.type = "square";
  osc.frequency.setValueAtTime(300, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(150, ctx.currentTime + 0.2);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.3, ctx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.3);
 } else if (type === "click") {
  osc.type = "sine";
  osc.frequency.setValueAtTime(600, ctx.currentTime);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.2, ctx.currentTime + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.1);
 } else {
  osc.type = "sine";
  osc.frequency.setValueAtTime(800, ctx.currentTime);
  gain.gain.setValueAtTime(0, ctx.currentTime);
  gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
  osc.start(ctx.currentTime);
  osc.stop(ctx.currentTime + 0.2);
 }
};

export default function ValidasiPembayaranPage() {
 // === Auth State ===
 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState(false);
 const [isAuthChecking, setIsAuthChecking] = useState(true);

 // === App State ===
 const [orderId, setOrderId] = useState("");
 const [isLoading, setIsLoading] = useState(false);
 const [isResending, setIsResending] = useState(false);
 const [status, setStatus] = useState<{
  type: "idle" | "success" | "error";
  message: string;
 }>({type: "idle", message: ""});
 const [pendingList, setPendingList] = useState<any[]>([]);
 const [loadingPending, setLoadingPending] = useState(true);
 const [lunasList, setLunasList] = useState<any[]>([]);
 const [loadingLunas, setLoadingLunas] = useState(true);
 const [belumBayarList, setBelumBayarList] = useState<any[]>([]);
 const [loadingBelumBayar, setLoadingBelumBayar] = useState(true);
 const [ditolakList, setDitolakList] = useState<any[]>([]);
 const [loadingDitolak, setLoadingDitolak] = useState(true);
 const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
 const [processingOrders, setProcessingOrders] = useState<Set<string>>(new Set());
 const [sendingInvoiceIds, setSendingInvoiceIds] = useState<Set<string>>(new Set());
 const [isSelekcab, setIsSelekcab] = useState(false);
 const [buktiModal, setBuktiModal] = useState<{
  isOpen: boolean;
  orderId: string;
  koordinator: string;
  urls: string;
 }>({isOpen: false, orderId: "", koordinator: "", urls: ""});

 const getPhotoUrl = (url: string) => {
  if (!url) return "";
  const clean = url.trim();
  if (clean.startsWith("http")) return clean;
  return `https://api.sangsakala.com${clean}`;
 };

 const sortedLunasList = useMemo(() => {
  return [...lunasList].sort((a, b) => {
   const seqA = a.noUrut ?? a.paymentSeq ?? 999999;
   const seqB = b.noUrut ?? b.paymentSeq ?? 999999;
   if (seqA !== seqB) return seqA - seqB;
   return a.orderId.localeCompare(b.orderId);
  });
 }, [lunasList]);

 const toggleRow = (id: string) => {
  setExpandedRows((prev) => {
   const next = new Set(prev);
   if (next.has(id)) next.delete(id);
   else next.add(id);
   return next;
  });
 };

 const expandAll = () => {
  const allIds = new Set<string>([
   ...pendingList.map((i) => i.orderId),
   ...lunasList.map((i) => i.orderId),
   ...belumBayarList.map((i) => i.orderId),
  ]);
  setExpandedRows(allIds);
 };

 const collapseAll = () => {
  setExpandedRows(new Set());
 };

 const handleExportPDF = () => {
  playBeep("click");
  const allIds = new Set<string>([
   ...pendingList.map((i) => i.orderId),
   ...lunasList.map((i) => i.orderId),
   ...belumBayarList.map((i) => i.orderId),
  ]);
  setExpandedRows(allIds);
  setTimeout(() => {
   window.print();
  }, 300);
 };
 const [activeTab, setActiveTab] = useState<"pending" | "lunas" | "belumBayar" | "ditolak">(
  "pending",
 );
 const [rejectTarget, setRejectTarget] = useState<string | null>(null);
 const [rejectReason, setRejectReason] = useState<string>("");

 // === Check Auth on Load ===
 useEffect(() => {
  if (typeof window !== "undefined") {
   const h = window.location.hostname.toLowerCase();
   setIsSelekcab(h.includes("selekcab") || h.includes("scoring-day"));
  }
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
     const loginTime = parseInt(sessionStorage.getItem("panitia_login_time") || "0");
     if (Date.now() - loginTime > 24 * 60 * 60 * 1000) {
       sessionStorage.removeItem("panitia_pin");
       sessionStorage.removeItem("panitia_nama");
       sessionStorage.removeItem("panitia_login_time");
       alert("Sesi login Anda telah kedaluwarsa (1 Hari). Silakan login kembali.");
       window.location.reload();
       return;
     }
   fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "validasi"}),
   })
    .then((res) => {
     if (res.ok) {
      setIsAuthenticated(true);
      fetchData();
     } else {
      sessionStorage.removeItem("panitia_pin");
     }
    })
    .finally(() => setIsAuthChecking(false));
  } else {
   setIsAuthChecking(false);
  }
 }, []);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsAuthChecking(true);
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "validasi"}),
   });
   if (res.ok) {
    sessionStorage.setItem("panitia_pin", inputPin);
      sessionStorage.setItem("panitia_login_time", Date.now().toString());
    setIsAuthenticated(true);
    setPinError(false);
    fetchData();
   } else {
    setPinError(true);
    setInputPin("");
   }
  } catch (err) {
   setPinError(true);
  } finally {
   setIsAuthChecking(false);
  }
 };


 const handleLogout = () => {
  sessionStorage.removeItem("panitia_pin");
  setIsAuthenticated(false);
  setInputPin("");
 };

 const fetchData = async () => {
  setLoadingPending(true);
  setLoadingLunas(true);
  setLoadingBelumBayar(true);
  try {
   const storedPin = sessionStorage.getItem("panitia_pin") || "";
   const isSel = typeof window !== "undefined" && (window.location.hostname.toLowerCase().includes("selekcab") || window.location.hostname.toLowerCase().includes("scoring-day"));
   const eventSlug = isSel ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026";
   const res = await fetch(`/api/pending-validations?event=${eventSlug}`, {
    headers: {"x-pin": storedPin},
   });
   const result = await res.json();
   if (result.success) {
    setPendingList(result.data.pending || []);
    setLunasList(result.data.lunas || []);
    setBelumBayarList(result.data.belumBayar || []);
   }
  } catch (e) {
   console.error(e);
  } finally {
   setLoadingPending(false);
   setLoadingLunas(false);
   setLoadingBelumBayar(false);
  }
 };

 const confirmReject = (e: React.FormEvent, targetOrderId: string) => {
  if (e) e.preventDefault();
  setRejectTarget(targetOrderId);
  setRejectReason("Bukti transfer tidak valid, buram, atau nominal transfer tidak sesuai.");
 };

 const executeReject = async () => {
  if (!rejectTarget) return;
  const targetOrderId = rejectTarget;
  const reasonToSend = rejectReason.trim() || "Bukti transfer tidak valid, buram, atau nominal transfer tidak sesuai.";
  setRejectTarget(null);

  playBeep("click");

  // Optimistic UI update
  setPendingList((prev) => prev.filter((p) => p.orderId !== targetOrderId));
  setBelumBayarList((prev) => prev.filter((p) => p.orderId !== targetOrderId));
  setLunasList((prev) => prev.filter((p) => p.orderId !== targetOrderId));

  // Background Task
  const task = async () => {
   try {
    const response = await fetch("/api/reject-payment", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({
      orderId: targetOrderId,
      pin: sessionStorage.getItem("panitia_pin") || "",
      alasan: reasonToSend,
     }),
    });
    const data = await response.json();
    if (!response.ok || !data.success)
     throw new Error(data.message || "Gagal menolak pembayaran");

    playBeep("success");
    toast.success(`Pembayaran ${targetOrderId} berhasil ditolak! Notifikasi WA telah dikirim.`);
    // Ping server untuk bersihkan cache agar data peserta langsung ter-refresh
    try {
     fetch("/api/clear-cache", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: sessionStorage.getItem("panitia_pin") || "" }),
     });
    } catch (_) {}
    fetchData(); // Silently refresh real data
   } catch (error: any) {
    playBeep("error");
    toast.error("Error (Tolak): " + error.message);
    fetchData(); // rollback optimistic update
   }
  };
  task();
  toast.info("Memproses penolakan di latar belakang...");
 };

 const handleValidate = async (
  e: React.FormEvent,
  isResend = false,
  targetOrderId?: string,
 ) => {
  if (e) e.preventDefault();
  const idToValidate = targetOrderId || orderId;
  if (!idToValidate) return;
  if (processingOrders.has(idToValidate)) return;

  playBeep("click");

  setProcessingOrders((prev) => new Set(prev).add(idToValidate));
  if (!targetOrderId) {
   setIsLoading(true);
   setIsResending(isResend);
  }

  // UI Updates immediately
  if (!targetOrderId) {
   setOrderId("");
   setStatus({type: "success", message: "Memproses di latar belakang..."});
   setTimeout(() => setStatus({type: "idle", message: ""}), 3000);
  } else if (!isResend) {
   const item = pendingList.find((p) => p.orderId === targetOrderId) || belumBayarList.find((p) => p.orderId === targetOrderId);
   if (item) {
    setPendingList((prev) => prev.filter((p) => p.orderId !== targetOrderId));
    setBelumBayarList((prev) => prev.filter((p) => p.orderId !== targetOrderId));
    setLunasList((prev) => [{...item, statusTagihan: "lunas"}, ...prev]);
   }
  }

  // Background Task
  const task = async () => {
   try {
    const response = await fetch("/api/validate-payment", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({
      orderId: idToValidate,
      isResend,
      pin: sessionStorage.getItem("panitia_pin") || "",
     }),
    });
    const data = await response.json();
    if (!response.ok || !data.success)
     throw new Error(data.message || "Gagal memvalidasi pembayaran");

    playBeep("success");
    toast.success(
     isResend
      ? `E-Ticket ${idToValidate} berhasil dikirim ulang!`
      : `Pembayaran ${idToValidate} berhasil divalidasi!`,
    );
    // Ping server untuk bersihkan cache agar data peserta langsung ter-refresh
    try {
     fetch("/api/clear-cache", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: sessionStorage.getItem("panitia_pin") || "" }),
     });
    } catch (_) {}
    if (!isResend) fetchData();
   } catch (error: any) {
    playBeep("error");
    toast.error("Error (Validasi): " + error.message);
    fetchData(); // rollback optimistic update
   } finally {
    setProcessingOrders((prev) => {
     const next = new Set(prev);
     next.delete(idToValidate);
     return next;
    });
    if (!targetOrderId) {
     setIsLoading(false);
     setIsResending(false);
    }
   }
  };
  task();
  if (targetOrderId) {
   toast.info(
    isResend
     ? "Mengirim ulang E-Ticket..."
     : "Memvalidasi pembayaran di latar belakang...",
   );
  }
 };

 const handleSendInvoice = async (item: any) => {
  if (sendingInvoiceIds.has(item.orderId)) return;
  playBeep("click");
  setSendingInvoiceIds((prev) => new Set(prev).add(item.orderId));
  toast.info("Mengirim pemberitahuan pembayaran...");
  try {
   const origin = typeof window !== "undefined" ? window.location.origin : "";
   const hostname = typeof window !== "undefined" ? window.location.hostname : "";
   const detectedSlug = hostname.includes("selekcab") || hostname.includes("scoring-day")
    ? "scoring-day-selekcab-garut-2026"
    : (hostname.includes(".") ? hostname.split(".")[0] : hostname);

   const response = await fetch("/api/send-invoice", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
     orderId: item.orderId,
     koordinator: item.koordinator,
     total: item.total,
     totalTagihan: item.totalTagihan,
     email: item.email,
     participants: item.pesertaList,
     pin: sessionStorage.getItem("panitia_pin") || "",
     whatsapp: item.whatsapp,
     totalLunas: item.totalLunas,
     totalBelumBayar: item.totalBelumBayar,
     tipe: item.tipe,
     jumlahPeserta: item.jumlahPeserta,
     jumlahSlotsOfficial: item.jumlahSlotsOfficial,
     ktaBundleInfo: item.ktaBundleInfo,
     origin: origin,
     eventSlug: detectedSlug,
    }),
   });
   const data = await response.json();
   if (!response.ok || !data.success) {
    throw new Error(data.message || "Gagal mengirim pesan WhatsApp");
   }
   playBeep("success");
   toast.success(data.message || "Pemberitahuan berhasil dikirim!");
  } catch (error: any) {
   playBeep("error");
   toast.error("Error: " + error.message);
  } finally {
   setSendingInvoiceIds((prev) => {
    const next = new Set(prev);
    next.delete(item.orderId);
    return next;
   });
  }
 };

 const handleFreeBypass = async (item: any) => {
  const isCurrentlyFree = !!item.isFreeBypass;
  const actionText = isCurrentlyFree ? "membatalkan Free Bypass" : "mengaktifkan Free Bypass (Rp 0)";
  const confirmMsg = `Apakah Anda yakin ingin ${actionText} untuk Order ${item.orderId} (${item.koordinator})?`;
  
  if (!window.confirm(confirmMsg)) return;

  playBeep("click");
  const targetOrderId = item.orderId;
  const newIsFree = !isCurrentlyFree;

  // Optimistic UI update
  const updateList = (list: any[]) =>
    list.map((o) => {
      if (o.orderId === targetOrderId) {
        return {
          ...o,
          isFreeBypass: newIsFree,
          total: newIsFree ? 0 : o.total,
        };
      }
      return o;
    });

  setPendingList((prev) => updateList(prev));
  setBelumBayarList((prev) => updateList(prev));
  setLunasList((prev) => updateList(prev));

  try {
    const res = await fetch("/api/free-bypass", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId: targetOrderId,
        isFree: newIsFree,
        pin: sessionStorage.getItem("panitia_pin") || "",
      }),
    });
    const resData = await res.json();
    if (!res.ok || !resData.success) {
      throw new Error(resData.message || "Gagal memproses free bypass");
    }
    playBeep("success");
    toast.success(resData.message || `Order ${targetOrderId} berhasil di-bypass Rp 0!`);
    fetchData();
  } catch (err: any) {
    playBeep("error");
    toast.error("Gagal Free Bypass: " + err.message);
    fetchData();
  }
 };

 const handleFreeBypassCategory = async (
  orderId: string,
  pCatId: string,
  catName: string,
  isCurrentlyFree: boolean
 ) => {
  const actionText = isCurrentlyFree ? "membatalkan Free Pass" : "mengaktifkan Free Pass (Rp 0)";
  const confirmMsg = `Apakah Anda yakin ingin ${actionText} untuk kategori "${catName}" pada Order ${orderId}?`;
  if (!window.confirm(confirmMsg)) return;

  playBeep("click");
  const newIsFree = !isCurrentlyFree;

  try {
    const res = await fetch("/api/free-bypass", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        orderId,
        pCatId,
        isFree: newIsFree,
        pin: sessionStorage.getItem("panitia_pin") || "",
      }),
    });
    const resData = await res.json();
    if (!res.ok || !resData.success) {
      throw new Error(resData.message || "Gagal memproses free pass kategori");
    }
    playBeep("success");
    toast.success(resData.message || `Kategori ${catName} berhasil di-update!`);
    fetchData();
  } catch (err: any) {
    playBeep("error");
    toast.error("Gagal Free Pass: " + err.message);
    fetchData();
  }
 };

 const renderCategoryPills = (p: any, item: any) => {
  if (!p.categories || p.categories.length === 0) {
    return (
      <span className="text-blue-400 font-medium">
        {formatKategori(p.kategori)}
      </span>
    );
  }

  return (
    <div className="flex flex-wrap gap-1.5 items-center mt-1">
      {p.categories.map((c: any) => (
        <div
          key={c.pCatId || c.categoryId}
          className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] border ${
            c.isFreePass
              ? "bg-emerald-950/80 text-emerald-300 border-emerald-700/60"
              : "bg-gray-800 text-gray-200 border-gray-700"
          }`}
        >
          <span className="font-semibold">{c.name}</span>
          {c.isFreePass ? (
            <span className="text-[9px] font-black bg-emerald-800/80 text-emerald-200 px-1 rounded">
              FREE PASS
            </span>
          ) : null}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleFreeBypassCategory(item.orderId, c.pCatId, c.name, !!c.isFreePass);
            }}
            title={c.isFreePass ? "Batalkan Free Pass kategori ini" : "Jadikan kategori ini Free Pass (Rp 0)"}
            className={`text-[10px] px-1.5 py-0.5 rounded font-bold transition-colors cursor-pointer ${
              c.isFreePass
                ? "bg-amber-900/60 text-amber-200 hover:bg-amber-800 border border-amber-700/50"
                : "bg-purple-900/60 text-purple-200 hover:bg-purple-800 border border-purple-700/50"
            }`}
          >
            {c.isFreePass ? "Batal Free" : "+ Free Pass"}
          </button>
        </div>
      ))}
    </div>
  );
 };
 
  useEffect(() => {
    if (isAuthenticated) {
      const socket = io(process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com");
      socket.on("force_logout", () => {
        sessionStorage.removeItem("panitia_pin");
        sessionStorage.removeItem("panitia_nama");
        sessionStorage.removeItem("panitia_login_time");
        alert("Anda telah dikeluarkan (Logout) secara paksa oleh Admin dari pusat pengendali.");
        window.location.reload();
      });
      return () => { socket.disconnect(); };
    }
  }, [isAuthenticated]);

 if (isAuthChecking) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center text-white">
    Memuat sistem keamanan...
   </div>
  );
 }

 if (!isAuthenticated) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
     <div className="mb-6 flex justify-center">
      <div className="w-20 h-20 bg-blue-900/50 rounded-full flex items-center justify-center border-4 border-blue-600">
       <svg
        className="w-10 h-10 text-blue-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth="2"
         d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
       </svg>
      </div>
     </div>
     <h2 className="text-3xl font-bold text-white mb-2">Validasi Pembayaran</h2>
     <p className="text-gray-400 mb-8">
      Masukkan PIN untuk mengakses Validasi Pembayaran.
     </p>
     <form
      onSubmit={handleLogin}
      className="space-y-4">
      <input
       type="password"
       inputMode="numeric"
       pattern="[0-9]*"
       maxLength={6}
       value={inputPin}
       onChange={(e) => setInputPin(e.target.value.replace(/[^0-9]/g, ""))}
       className={`w-full text-center text-3xl tracking-widest px-4 py-3 border ${pinError ? "border-red-500" : "border-gray-600"} rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none`}
       autoFocus
      />
      {pinError && (
       <p className="text-red-400 text-sm font-medium">
        PIN salah atau akses ditolak.
       </p>
      )}
      <button
       type="submit"
       disabled={isAuthChecking || inputPin.length < 4}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
       {isAuthChecking ? "Memeriksa..." : "Buka Akses"}
      </button>
     </form>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-gray-900 py-12 px-4 sm:px-6 lg:px-8">
   <div className="max-w-4xl mx-auto">
    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-8">
     <div>
      <h2 className="text-3xl font-extrabold text-white">
       Dashboard Validasi Pembayaran
      </h2>
      <p className="text-gray-400 text-xs mt-1 print:text-black">
       {isSelekcab ? "Scoring Day & SELEKCAB FESPATI Garut 2026" : "Indonesia Horsebow Competition 2026"}
      </p>
     </div>
     <div className="flex items-center gap-2 flex-wrap print:hidden">
      <button
       type="button"
       onClick={handleExportPDF}
       title="Ekspor dan Cetak PDF dengan membuka semua data peserta"
       className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-lg text-sm transition-all flex items-center gap-2 shadow-lg shadow-emerald-900/30">
       <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
       </svg>
       <span>Cetak PDF (Buka Semua)</span>
      </button>

      <button
       type="button"
       onClick={expandedRows.size > 0 ? collapseAll : expandAll}
       title={expandedRows.size > 0 ? "Tutup semua baris" : "Buka semua baris"}
       className="px-3 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 font-medium rounded-lg text-sm border border-gray-700 transition-colors">
       {expandedRows.size > 0 ? "Tutup Semua" : "Buka Semua"}
      </button>

      <button
       type="button"
       onClick={handleLogout}
       className="px-3 py-2 bg-red-900/40 text-red-400 font-medium rounded-lg hover:bg-red-900 text-sm border border-red-800 transition-colors">
       Tutup Akses (Logout)
      </button>
     </div>
    </div>

    <div className="flex border-b border-gray-700 mb-6">
     <button
      onClick={() => setActiveTab("pending")}
      className={`pb-3 px-6 text-sm font-bold flex items-center gap-2 ${activeTab === "pending" ? "text-blue-500 border-b-2 border-blue-500" : "text-gray-400 hover:text-white transition-colors"}`}>
      Antrean Validasi
      <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full border border-gray-700">
       {pendingList.length}
      </span>
     </button>
     <button
      onClick={() => setActiveTab("lunas")}
      className={`pb-3 px-6 text-sm font-bold flex items-center gap-2 ${activeTab === "lunas" ? "text-blue-500 border-b-2 border-blue-500" : "text-gray-400 hover:text-white transition-colors"}`}>
      Daftar Lunas
      <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full border border-gray-700">
       {lunasList.length}
      </span>
     </button>
     <button
      onClick={() => setActiveTab("belumBayar")}
      className={`pb-3 px-6 text-sm font-bold flex items-center gap-2 ${activeTab === "belumBayar" ? "text-amber-500 border-b-2 border-amber-500" : "text-gray-400 hover:text-white transition-colors"}`}>
      Belum Bayar
      <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full border border-gray-700">
       {belumBayarList.length}
      </span>
     </button>
     <button
      onClick={() => setActiveTab("ditolak")}
      className={`pb-3 px-6 text-sm font-bold flex items-center gap-2 ${activeTab === "ditolak" ? "text-rose-500 border-b-2 border-rose-500" : "text-gray-400 hover:text-white transition-colors"}`}>
      Ditolak
      <span className="bg-gray-800 text-xs px-2 py-0.5 rounded-full border border-gray-700 text-rose-400 font-mono">
       {ditolakList.length}
      </span>
     </button>
    </div>

    {activeTab === "pending" && (
     <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
      {/* BAGIAN KIRI: DAFTAR ANTREAN */}
      <div className="bg-gray-800 py-6 px-4 shadow rounded-lg border border-gray-700 flex flex-col">
       <h3 className="text-lg font-bold text-white mb-4 flex items-center justify-between">
        <span>
         Antrean Validasi{" "}
         <span className="text-sm font-normal text-gray-400 ml-1">
          ({pendingList.length} antrean)
         </span>
        </span>
        <button
         onClick={fetchData}
         className="text-sm font-normal text-blue-400 hover:underline">
         Refresh
        </button>
       </h3>

       {loadingPending ? (
        <div className="text-center text-gray-500 py-8 animate-pulse">
         Memuat antrean...
        </div>
       ) : pendingList.length === 0 ? (
        <div className="text-center text-gray-500 py-8 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
         Tidak ada pembayaran yang menunggu validasi.
        </div>
       ) : (
        <div className="flex-1 overflow-y-auto pr-2 space-y-4 max-h-[500px]">
         {pendingList.map((item, idx) => {
          const isDitolak = item.statusTagihan?.toLowerCase() === "ditolak";
          const isRevisi = item.statusTagihan?.toLowerCase() === "revisi bukti";

          let borderColor = "border-gray-700";
          let bgColor = "bg-gray-900/50";
          if (isDitolak) {
           borderColor = "border-red-800";
           bgColor = "bg-red-900/20";
          } else if (isRevisi) {
           borderColor = "border-orange-800";
           bgColor = "bg-orange-900/20";
          }

          return (
           <div
            key={idx}
            className={`border ${borderColor} ${bgColor} rounded-lg p-4 hover:shadow-md transition-shadow`}>
            <div className="flex justify-between items-start mb-2">
             <div>
              <div className="flex items-center gap-2">
               <h4 className="font-bold text-white">{item.koordinator}</h4>
               {isDitolak && (
                <span className="bg-red-900/50 text-red-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-red-800">
                 Ditolak
                </span>
               )}
               {isRevisi && (
                <span className="bg-orange-900/50 text-orange-400 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-orange-800">
                 Pengajuan Ulang
                </span>
               )}
               {item.isFreeBypass ? (
                <span className="bg-purple-900/60 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-purple-700 shadow-sm">
                 Free Bypass (Rp 0)
                </span>
               ) : item.hasPartialFreePass ? (
                <span className="bg-emerald-950/60 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded uppercase border border-emerald-700 shadow-sm">
                 🎁 {item.freePassCount} Free Pass
                </span>
               ) : null}
              </div>
              <p className="text-xs text-gray-500 font-mono">{item.orderId}</p>
             </div>
             <span className="bg-blue-900/50 text-blue-400 text-xs font-bold px-2 py-1 rounded border border-blue-800">
              {item.jumlahPeserta} Peserta
             </span>
            </div>
            <p className="text-sm text-gray-400 mb-3">
             Total:{" "}
             <strong className="text-white">
              Rp {Number(item.total).toLocaleString("id-ID")}
             </strong>
            </p>

            {/* DAFTAR ATLET PENDING */}
            {item.pesertaList && item.pesertaList.length > 0 && (
             <div className="mb-4 bg-gray-900/50 p-2 rounded-md border border-gray-700/50">
              <ul className="grid grid-cols-1 gap-2">
               {item.pesertaList.map((p: any, i: number) => (
                <li
                 key={i}
                 className="text-[11px] flex flex-col gap-1 border-b border-gray-700/30 pb-2 last:border-0 last:pb-0">
                 <div className="flex justify-between items-start flex-wrap gap-1">
                  <span
                   className="text-white font-bold leading-tight mr-2"
                   title={p.nama}>
                   {p.nama}{" "}
                   <span className="text-gray-500 font-normal">({p.id})</span>
                  </span>
                  <div className="text-right flex-1 flex justify-end">
                   {renderCategoryPills(p, item)}
                  </div>
                 </div>
                 <div className="grid grid-cols-1 gap-0.5 text-gray-400 mt-1">
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">No. WA:</span>{" "}
                   {p.noKontak}
                  </span>
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">Kontingen:</span>{" "}
                   {p.kontingen}
                  </span>
                  <span className="truncate flex items-center gap-1">
                   <span className="text-gray-500 w-16">Sekolah:</span>{" "}
                   {p.sekolah}
                  </span>
                 </div>
                </li>
               ))}
              </ul>
             </div>
            )}

            <div className="flex flex-col gap-2">
             <button
              type="button"
              onClick={() => setBuktiModal({isOpen: true, orderId: item.orderId, koordinator: item.koordinator, urls: item.buktiUrl})}
              className="text-center w-full bg-gray-700 text-cyan-300 hover:bg-gray-600 py-2 rounded-md text-sm font-medium transition-colors flex items-center justify-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
              </svg>
              {item.buktiUrl.split(",").filter((u: string) => u.trim()).length > 1
               ? `Lihat ${item.buktiUrl.split(",").filter((u: string) => u.trim()).length} Bukti Transfer`
               : "Lihat Bukti Transfer"}
             </button>
              <div className="flex flex-wrap gap-2">
               <button
                onClick={(e) => handleValidate(e, false, item.orderId)}
                disabled={isLoading || processingOrders.has(item.orderId)}
                className="text-center flex-1 bg-blue-600 text-white hover:bg-blue-700 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50">
                {processingOrders.has(item.orderId) ? "Memproses..." : "Validasi"}
               </button>
               <button
                type="button"
                onClick={() => handleFreeBypass(item)}
                disabled={isLoading}
                title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
                className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1 ${
                  item.isFreeBypass
                    ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                    : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
                }`}>
                <span>🎁</span>
                {item.isFreeBypass ? "Batal Free" : "Free Bypass (Rp 0)"}
               </button>
               <button
                onClick={(e) => confirmReject(e, item.orderId)}
                disabled={isLoading}
                className="text-center px-3 bg-red-900/50 text-red-400 hover:bg-red-900 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 border border-red-800">
                Tolak Bukti
               </button>
              </div>
            </div>
           </div>
          );
         })}
        </div>
       )}
      </div>

      {/* BAGIAN KANAN: MANUAL INPUT */}
      <div className="bg-gray-800 py-6 px-4 shadow rounded-lg border border-gray-700 h-fit">
       <h3 className="text-lg font-bold text-white mb-4">
        Validasi Manual (Bypass)
       </h3>
       <p className="text-sm text-gray-400 mb-6">
        Gunakan form ini jika peserta tidak mengunggah bukti tapi sudah
        transfer, atau untuk mengirim ulang E-Ticket.
       </p>

       <form
        className="space-y-6"
        onSubmit={(e) => handleValidate(e, false)}>
        <div>
         <label
          htmlFor="orderId"
          className="block text-sm font-medium text-gray-300">
          Order ID / ID Peserta
         </label>
         <div className="mt-1">
          <input
           id="orderId"
           type="text"
           required
           value={orderId}
           onChange={(e) => setOrderId(e.target.value)}
           placeholder="Contoh: ORD-12345"
           className="appearance-none block w-full px-3 py-2 border border-gray-600 rounded-md shadow-sm bg-gray-700 text-white placeholder-gray-500 focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
          />
         </div>
        </div>

        <div className="flex flex-col gap-3">
         <button
          type="submit"
          disabled={isLoading || processingOrders.has(orderId) || !orderId}
          className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none disabled:bg-blue-900 disabled:text-blue-500 disabled:cursor-not-allowed transition-colors">
          {isLoading && !isResending
           ? "Memproses..."
           : "Setujui Pembayaran & Kirim Tiket"}
         </button>

         <button
          type="button"
          onClick={(e) => handleValidate(e, true)}
          disabled={isLoading || processingOrders.has(orderId) || !orderId}
          className="w-full flex justify-center py-2 px-4 border border-blue-700 rounded-md shadow-sm text-sm font-medium text-blue-400 bg-transparent hover:bg-blue-900/30 focus:outline-none disabled:border-gray-700 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors">
          {isLoading && isResending
           ? "Meresend..."
           : "Kirim Ulang E-Ticket"}
         </button>
        </div>
       </form>

       {status.type !== "idle" && (
        <div
         className={`mt-6 p-4 rounded-md border ${status.type === "success" ? "bg-green-900/30 text-green-400 border-green-800" : "bg-red-900/30 text-red-400 border-red-800"}`}>
         <p className="text-sm font-medium">{status.message}</p>
        </div>
       )}
      </div>
     </div>
    )}

    {activeTab === "belumBayar" && (
     <div className="bg-gray-800 p-6 shadow rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
       <h3 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
        Daftar Belum Bayar{" "}
        <span className="text-sm font-normal text-gray-400">
         ({belumBayarList.length} transaksi,{" "}
         {belumBayarList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsPeserta || 0),
          0,
         )}{" "}
         peserta,{" "}
         {belumBayarList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsOfficial || 0),
          0,
         )}{" "}
         official)
        </span>
       </h3>
       <button
        onClick={fetchData}
        className="text-sm text-blue-400 hover:underline">
        Refresh
       </button>
      </div>

      {loadingBelumBayar ? (
       <div className="text-center text-gray-500 py-12 animate-pulse">
        Memuat daftar belum bayar...
       </div>
      ) : belumBayarList.length === 0 ? (
       <div className="text-center text-gray-500 py-12 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Semua peserta yang terdaftar sudah mengunggah bukti atau lunas.
       </div>
      ) : (
       <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
        {belumBayarList.map((item, idx) => (
         <div
          key={idx}
          className="bg-gray-900/50 border border-gray-700 rounded-lg p-4 hover:border-gray-600 transition-colors">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
           <div>
            <div className="flex items-center gap-2">
             <h4 className="font-bold text-white text-lg">
              {item.koordinator}
             </h4>
             <span className="bg-red-900/50 text-red-400 text-xs font-bold px-2 py-1 rounded border border-red-800">
              Belum Bayar
             </span>
              {item.isFreeBypass ? (
               <span className="bg-purple-900/60 text-purple-300 text-xs font-black px-2 py-1 rounded border border-purple-700 shadow-sm animate-pulse">
                Free Bypass (Rp 0)
               </span>
              ) : item.hasPartialFreePass ? (
               <span className="bg-emerald-950/60 text-emerald-300 text-xs font-bold px-2 py-1 rounded border border-emerald-700 shadow-sm">
                🎁 {item.freePassCount} Free Pass
               </span>
              ) : null}
            </div>
            <p className="text-sm text-gray-400 font-mono mt-1">
             {item.orderId}
            </p>
            <p className="text-sm text-gray-400 font-mono mt-1">{item.tipe}</p>

            <div className="flex flex-wrap items-center gap-4 mt-2">
             {item.totalLunas > 0 ? (
              <>
               <div>
                <p className="text-xs text-gray-400">Sudah Lunas</p>
                <p className="font-semibold text-sm text-emerald-400">
                 Rp {Number(item.totalLunas).toLocaleString("id-ID")}
                </p>
               </div>
               <div>
                <p className="text-xs text-amber-400 font-semibold">Sisa Tagihan</p>
                <p className="font-bold text-lg text-amber-400">
                 Rp {Number(item.total).toLocaleString("id-ID")}
                </p>
               </div>
              </>
             ) : (
              <div>
               <p className="text-sm text-gray-400">Total Tagihan</p>
               <p className="font-bold text-lg text-white">
                Rp {Number(item.total).toLocaleString("id-ID")}
               </p>
              </div>
             )}
            </div>
           </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 mt-4 pt-4 border-t border-gray-700/50">
           <button
            onClick={() => toggleRow(item.orderId)}
            className="text-sm text-blue-400 hover:text-blue-300 font-medium flex-1 text-left flex items-center gap-1">
            {expandedRows.has(item.orderId)
             ? "Sembunyikan Peserta ▲"
             : `Lihat ${item.jumlahPeserta} Peserta ▼`}
           </button>
           <div className="flex flex-wrap gap-2 flex-1 justify-end">
            <button
             type="button"
             onClick={() => handleFreeBypass(item)}
             disabled={isLoading}
             title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
             className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
               item.isFreeBypass
                 ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                 : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
             }`}>
             <span>🎁</span>
             {item.isFreeBypass ? "Batal Free" : "Free Bypass (Rp 0)"}
            </button>
            <button
             onClick={(e) => handleValidate(e, false, item.orderId)}
             disabled={isLoading || processingOrders.has(item.orderId)}
             className="text-center bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M5 13l4 4L19 7"></path>
             </svg>
             {processingOrders.has(item.orderId) ? "Memproses..." : "Validasi Manual"}
            </button>
            <button
             onClick={() => handleSendInvoice(item)}
             disabled={isLoading || sendingInvoiceIds.has(item.orderId)}
             className="text-center bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
             </svg>
             {sendingInvoiceIds.has(item.orderId) ? "Mengirim..." : "Kirim Notif WA"}
            </button>
           </div>
          </div>

          <AnimatePresence>
           {expandedRows.has(item.orderId) && (
            <motion.div
             initial={{height: 0, opacity: 0}}
             animate={{height: "auto", opacity: 1}}
             exit={{height: 0, opacity: 0}}
             className="overflow-hidden mt-4">
             <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <h5 className="text-sm font-bold text-gray-300 mb-3 border-b border-gray-700 pb-2 flex justify-between items-center">
               <span>Daftar Peserta</span>
               {item.ktaBundleInfo && (
                 <span className="text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded text-xs border border-blue-500/30">
                   {item.ktaBundleInfo.type} (+Rp {item.ktaBundleInfo.fee.toLocaleString("id-ID")})
                 </span>
               )}
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {item.pesertaList.map((p: any, i: number) => (
                <div
                 key={i}
                 className="bg-gray-900/50 p-3 rounded-md border border-gray-700/50">
                 <p className="font-bold text-white text-sm">
                  {p.nama}{" "}
                  <span className="text-gray-500 font-normal">({p.id})</span>
                 </p>
                  <div className="mt-1">
                   {renderCategoryPills(p, item)}
                  </div>
                 <p className="text-xs text-gray-400 mt-2 flex flex-col gap-0.5">
                  <span>Kontingen: {p.kontingen}</span>
                  <span>Sekolah: {p.sekolah}</span>
                  <span>WA: {p.noKontak}</span>
                 </p>
                </div>
               ))}
              </div>
             </div>
            </motion.div>
           )}
          </AnimatePresence>
         </div>
        ))}
       </div>
      )}
     </div>
    )}

    {activeTab === "ditolak" && (
     <div className="bg-gray-800 p-6 shadow rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
       <h3 className="text-lg font-bold text-white flex flex-wrap items-center gap-2">
        Daftar Pembayaran Ditolak{" "}
        <span className="text-sm font-normal text-rose-400">
         ({ditolakList.length} transaksi,{" "}
         {ditolakList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsPeserta || 0),
          0,
         )}{" "}
         peserta,{" "}
         {ditolakList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsOfficial || 0),
          0,
         )}{" "}
         official)
        </span>
       </h3>
       <button
        onClick={fetchData}
        className="text-sm text-blue-400 hover:underline">
        Refresh
       </button>
      </div>

      {loadingDitolak ? (
       <div className="text-center text-gray-500 py-12 animate-pulse">
        Memuat daftar pembayaran ditolak...
       </div>
      ) : ditolakList.length === 0 ? (
       <div className="text-center text-gray-500 py-12 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Tidak ada pembayaran yang ditolak.
       </div>
      ) : (
       <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2">
        {ditolakList.map((item, idx) => (
         <div
          key={idx}
          className="bg-gray-900/50 border border-rose-900/40 rounded-lg p-4 hover:border-rose-700 transition-colors">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-3">
           <div>
            <div className="flex items-center gap-2">
             <h4 className="font-bold text-white text-lg">
              {item.koordinator}
             </h4>
             <span className="bg-rose-900/60 text-rose-300 text-xs font-bold px-2 py-1 rounded border border-rose-700 flex items-center gap-1">
              <span>❌</span> Ditolak
             </span>
             {item.isFreeBypass ? (
              <span className="bg-purple-900/60 text-purple-300 text-xs font-black px-2 py-1 rounded border border-purple-700 shadow-sm animate-pulse">
               Free Bypass (Rp 0)
              </span>
             ) : item.hasPartialFreePass ? (
              <span className="bg-emerald-950/60 text-emerald-300 text-xs font-bold px-2 py-1 rounded border border-emerald-700 shadow-sm">
               🎁 {item.freePassCount} Free Pass
              </span>
             ) : null}
            </div>
            <p className="text-sm text-gray-400 font-mono mt-1">
             {item.orderId} • <span className="text-slate-300">{item.tipe}</span>
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-2">
             <div>
              <p className="text-sm text-gray-400">Total Tagihan Tertolak</p>
              <p className="font-bold text-lg text-rose-400">
               Rp {Number(item.total).toLocaleString("id-ID")}
              </p>
             </div>
             {item.buktiUrl && (
              <button
               type="button"
               onClick={() =>
                setBuktiModal({
                 isOpen: true,
                 orderId: item.orderId,
                 koordinator: item.koordinator,
                 urls: item.buktiUrl,
                })
               }
               className="mt-2 text-xs bg-gray-800 hover:bg-gray-700 text-slate-300 border border-gray-600 px-3 py-1.5 rounded flex items-center gap-1.5 transition-colors">
               <span>🔍</span> Lihat Bukti yang Ditolak
              </button>
             )}
            </div>
           </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 mt-4 pt-4 border-t border-gray-700/50">
           <button
            onClick={() => toggleRow(item.orderId)}
            className="text-sm text-blue-400 hover:text-blue-300 font-medium flex-1 text-left flex items-center gap-1">
            {expandedRows.has(item.orderId)
             ? "Sembunyikan Peserta ▲"
             : `Lihat ${item.jumlahPeserta} Peserta ▼`}
           </button>
           <div className="flex flex-wrap gap-2 flex-1 justify-end">
            <button
             type="button"
             onClick={() => handleFreeBypass(item)}
             disabled={isLoading}
             title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
             className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1.5 ${
               item.isFreeBypass
                 ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                 : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
             }`}>
             <span>🎁</span>
             {item.isFreeBypass ? "Batal Free" : "Free Bypass (Rp 0)"}
            </button>
            <button
             onClick={(e) => handleValidate(e, false, item.orderId)}
             disabled={isLoading || processingOrders.has(item.orderId)}
             className="text-center bg-blue-600 text-white hover:bg-blue-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M5 13l4 4L19 7"></path>
             </svg>
             {processingOrders.has(item.orderId) ? "Memproses..." : "Validasi Manual"}
            </button>
            <button
             onClick={() => handleSendInvoice(item)}
             disabled={isLoading || sendingInvoiceIds.has(item.orderId)}
             className="text-center bg-green-600 text-white hover:bg-green-700 px-4 py-2 rounded-md text-sm font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
             <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24">
              <path
               strokeLinecap="round"
               strokeLinejoin="round"
               strokeWidth="2"
               d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path>
             </svg>
             {sendingInvoiceIds.has(item.orderId) ? "Mengirim..." : "Kirim Notif WA"}
            </button>
           </div>
          </div>

          <AnimatePresence>
           {expandedRows.has(item.orderId) && (
            <motion.div
             initial={{height: 0, opacity: 0}}
             animate={{height: "auto", opacity: 1}}
             exit={{height: 0, opacity: 0}}
             className="overflow-hidden mt-4">
             <div className="bg-gray-800 rounded-lg p-4 border border-gray-700">
              <h5 className="text-sm font-bold text-gray-300 mb-3 border-b border-gray-700 pb-2 flex justify-between items-center">
               <span>Daftar Peserta</span>
               {item.ktaBundleInfo && (
                 <span className="text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded text-xs border border-blue-500/30">
                   {item.ktaBundleInfo.type} (+Rp {item.ktaBundleInfo.fee.toLocaleString("id-ID")})
                 </span>
               )}
              </h5>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
               {item.pesertaList.map((p: any, i: number) => (
                <div
                 key={i}
                 className="bg-gray-900/50 p-3 rounded-md border border-gray-700/50">
                 <p className="font-bold text-white text-sm">
                  {p.nama}{" "}
                  <span className="text-gray-500 font-normal">({p.id})</span>
                 </p>
                  <div className="mt-1">
                   {renderCategoryPills(p, item)}
                  </div>
                 <p className="text-xs text-gray-400 mt-2 flex flex-col gap-0.5">
                  <span>Kontingen: {p.kontingen}</span>
                  <span>Sekolah: {p.sekolah}</span>
                  <span>WA: {p.noKontak}</span>
                 </p>
                </div>
               ))}
              </div>
             </div>
            </motion.div>
           )}
          </AnimatePresence>
         </div>
        ))}
       </div>
      )}
     </div>
    )}

    {activeTab === "lunas" && (
     <div className="bg-gray-800 p-6 shadow rounded-lg border border-gray-700">
      <div className="flex justify-between items-center mb-4">
       <h3 className="text-lg font-bold text-white">
        Daftar Pembayaran Lunas{" "}
        <span className="text-sm font-normal text-gray-400 ml-1">
         ({lunasList.length} transaksi,{" "}
         {lunasList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsPeserta || 0),
          0,
         )}{" "}
         peserta,{" "}
         {lunasList.reduce(
          (acc, curr) => acc + (curr.jumlahSlotsOfficial || 0),
          0,
         )}{" "}
         official)
        </span>
       </h3>
       <button
        onClick={fetchData}
        className="text-sm text-blue-400 hover:underline">
        Refresh
       </button>
      </div>

              <div className="mb-6 bg-green-900/30 border border-green-800/50 p-4 rounded-lg flex items-center justify-between">
         <span className="text-gray-300 font-medium">Total Dana Diterima:</span>
         <div className="text-right">
           <span className="text-2xl font-bold text-green-400">
            Rp {lunasList.reduce((acc, curr) => acc + Number(curr.total || 0), 0).toLocaleString("id-ID")}
           </span>
           <div className="text-xs text-green-400/70 mt-1 flex gap-2 justify-end">
             <span>Event: Rp {lunasList.reduce((acc, curr) => acc + (Number(curr.total || 0) - Number(curr.ktaBundleInfo?.fee || 0)), 0).toLocaleString("id-ID")}</span>
             <span>&bull;</span>
             <span>KTA: Rp {lunasList.reduce((acc, curr) => acc + Number(curr.ktaBundleInfo?.fee || 0), 0).toLocaleString("id-ID")}</span>
           </div>
         </div>
        </div>

      {loadingLunas ? (
       <div className="text-center text-gray-500 py-8 animate-pulse">
        Memuat daftar lunas...
       </div>
      ) : lunasList.length === 0 ? (
       <div className="text-center text-gray-500 py-8 bg-gray-900/50 rounded-lg border border-dashed border-gray-700">
        Belum ada pembayaran lunas.
       </div>
      ) : (
       <div className="overflow-x-auto">
         <table className="w-full text-left border-collapse">
          <thead>
           <tr className="bg-gray-900 text-gray-400 text-sm border-b border-gray-700">
            <th className="p-3 font-medium text-center w-12">No.</th>
            <th className="p-3 font-medium">Order ID</th>
            <th className="p-3 font-medium">Koordinator</th>
            <th className="p-3 font-medium">Peserta</th>
            <th className="p-3 font-medium">Total Tagihan</th>
            <th className="p-3 font-medium text-center">Aksi</th>
           </tr>
          </thead>
          <tbody className="text-gray-300 text-sm">
           {sortedLunasList.map((item, idx) => {
            const isExpanded = expandedRows.has(item.orderId);
            return (
             <React.Fragment key={item.orderId}>
              <tr
               onClick={() => toggleRow(item.orderId)}
               className="border-b border-gray-700 hover:bg-gray-700/50 cursor-pointer transition-colors relative z-10">
               <td className="p-3 text-center font-bold text-gray-400">
                {item.noUrut ? `#${item.noUrut}` : idx + 1}
               </td>
               <td className="p-3 font-mono">{item.orderId}</td>
               <td className="p-3 font-bold text-white">
                {item.koordinator}
                {item.isFreeBypass ? (
                 <span className="ml-2 text-[10px] bg-purple-900/60 text-purple-300 font-bold px-1.5 py-0.5 rounded border border-purple-700">
                  FREE PASS
                 </span>
                ) : item.hasPartialFreePass ? (
                 <span className="ml-2 text-[10px] bg-emerald-950/60 text-emerald-300 font-bold px-1.5 py-0.5 rounded border border-emerald-700">
                  🎁 {item.freePassCount} FREE PASS
                 </span>
                ) : null}
               </td>
               <td className="p-3">{item.jumlahPeserta}</td>
               <td className="p-3">
                Rp {Number(item.total).toLocaleString("id-ID")}
               </td>
               <td className="p-3 text-center text-gray-500">
                <span
                 className={`inline-block transition-transform duration-300 ${isExpanded ? "rotate-180" : "rotate-0"}`}>
                 ▼
                </span>
               </td>
              </tr>
              <tr className="bg-gray-900/60 border-b border-gray-700">
               <td
                colSpan={6}
                className="p-0 border-0">
               <div
                className={`grid transition-all duration-300 ease-in-out ${
                 isExpanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
                }`}>
                <div className="overflow-hidden">
                 <div className="p-4 border-t border-gray-700">
                  {/* DAFTAR ATLET LUNAS */}
                  {item.pesertaList && item.pesertaList.length > 0 && (
                   <div className="mb-4 bg-gray-800 p-3 rounded-md border border-gray-700">
                    <h4 className="text-sm font-bold text-gray-300 mb-2 flex justify-between items-center">
                     <span>Daftar Atlet:</span>
                     {item.ktaBundleInfo && (
                       <span className="text-blue-400 bg-blue-500/20 px-2 py-0.5 rounded text-xs border border-blue-500/30">
                         {item.ktaBundleInfo.type} (+Rp {item.ktaBundleInfo.fee.toLocaleString("id-ID")})
                       </span>
                     )}
                    </h4>
                    <div className="overflow-x-auto">
                     <table className="w-full text-xs text-left">
                      <thead>
                       <tr className="text-gray-400 border-b border-gray-700">
                        <th className="pb-2">Nama & ID</th>
                        <th className="pb-2">Kategori</th>
                        <th className="pb-2">No. WA</th>
                        <th className="pb-2">Kontingen</th>
                        <th className="pb-2">Sekolah</th>
                       </tr>
                      </thead>
                      <tbody className="text-gray-300">
                       {item.pesertaList.map((p: any, i: number) => (
                        <tr
                         key={i}
                         className="border-b border-gray-700/50 last:border-0 hover:bg-gray-700/30 transition-colors">
                         <td className="py-2 pr-2">
                          <div className="font-bold text-white">{p.nama}</div>
                          <div className="text-gray-500">{p.id}</div>
                         </td>
                          <td className="py-2 pr-2">
                           {renderCategoryPills(p, item)}
                          </td>
                         <td className="py-2 pr-2">{p.noKontak}</td>
                         <td className="py-2 pr-2">{p.kontingen}</td>
                         <td className="py-2 pr-2">{p.sekolah}</td>
                        </tr>
                       ))}
                      </tbody>
                     </table>
                    </div>
                   </div>
                  )}

                  <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                   <div>
                    <div>
                     <span className="text-gray-400 text-xs block mb-1">
                      Bukti Transfer:
                     </span>
                     {item.buktiUrl ? (
                      <div className="flex flex-wrap gap-2">
                       {item.buktiUrl.split(",").map((urlItem: string, idx: number) => {
                        const cleanUrl = urlItem.trim();
                        if (!cleanUrl) return null;
                        const fullUrl = cleanUrl.startsWith("/") ? `https://api.sangsakala.com${cleanUrl}` : cleanUrl;
                        return (
                         <a
                          key={idx}
                          href={fullUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-400 hover:underline flex items-center gap-1 text-xs">
                          <svg
                           className="w-3.5 h-3.5"
                           fill="none"
                           stroke="currentColor"
                           viewBox="0 0 24 24">
                           <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
                          </svg>
                          {item.buktiUrl.split(",").length > 1 ? `Foto #${idx + 1}` : "Buka File Bukti"}
                         </a>
                        );
                       })}
                      </div>
                     ) : (
                      <span className="text-gray-500 italic">
                       Tidak ada bukti (Bypass)
                      </span>
                     )}
                    </div>
                   </div>
                    <div className="flex flex-wrap gap-2">
                     <button
                      type="button"
                      onClick={() => handleFreeBypass(item)}
                      disabled={isLoading}
                      title="Bypass Tagihan menjadi Rp 0 (Free Pass)"
                      className={`px-3 py-2 rounded-md text-xs font-bold transition-all border flex items-center justify-center gap-1 shadow-md ${
                        item.isFreeBypass
                          ? "bg-amber-900/40 text-amber-300 border-amber-600 hover:bg-amber-900/60"
                          : "bg-purple-900/40 text-purple-300 border-purple-700 hover:bg-purple-900/70"
                      }`}>
                      <span>🎁</span>
                      {item.isFreeBypass ? "Batal Free Bypass" : "Free Bypass (Rp 0)"}
                     </button>
                     <button
                      onClick={(e) => handleValidate(e, true, item.orderId)}
                      disabled={isLoading || processingOrders.has(item.orderId)}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors disabled:opacity-50 text-xs transform hover:scale-105 active:scale-95 shadow-md">
                      {processingOrders.has(item.orderId)
                       ? "Mengirim..."
                       : "Kirim Ulang E-Tiket"}
                     </button>
                     <button
                      onClick={(e) => confirmReject(e, item.orderId)}
                      disabled={isLoading}
                      className="bg-red-900/40 text-red-400 border border-red-800 px-4 py-2 rounded-md font-medium hover:bg-red-900 transition-colors disabled:opacity-50 text-xs transform hover:scale-105 active:scale-95 shadow-md">
                      Batalkan Validasi (Tolak)
                     </button>
                    </div>
                  </div>
                 </div>
                </div>
               </div>
              </td>
             </tr>
            </React.Fragment>
           );
          })}
         </tbody>
        </table>
       </div>
      )}
     </div>
    )}
   </div>

   {/* REJECT MODAL */}
   {rejectTarget && (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
     <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 max-w-md w-full shadow-2xl">
      <h3 className="text-xl font-bold text-white mb-2 flex items-center gap-2">
       <span>❌</span> Tolak Bukti Pembayaran?
      </h3>
      <p className="text-gray-400 text-sm mb-4">
       Transaksi Order ID <span className="font-mono text-white font-bold">{rejectTarget}</span> akan ditolak. Sistem akan otomatis mengirim pesan pemberitahuan ke WhatsApp peserta/koordinator agar mengunggah ulang bukti transfer yang valid.
      </p>
      
      <div className="mb-5">
       <label className="block text-xs font-medium text-gray-300 mb-1.5">
        Alasan Penolakan (akan dikirim via WhatsApp):
       </label>
       <textarea
        rows={3}
        value={rejectReason}
        onChange={(e) => setRejectReason(e.target.value)}
        className="w-full bg-gray-900 border border-gray-600 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-red-500 transition-colors resize-none"
        placeholder="Contoh: Bukti transfer tidak jelas / nominal transfer kurang"
       />
      </div>

      <div className="flex gap-3 justify-end">
       <button
        onClick={() => setRejectTarget(null)}
        className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg text-sm font-medium transition-colors">
        Batal
       </button>
       <button
        onClick={executeReject}
        className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors flex items-center gap-1.5 shadow-lg shadow-red-900/30">
        <span>Kirim Penolakan & WA</span>
       </button>
      </div>
     </div>
    </div>
   )}

   {/* ── Modal Preview Bukti Pembayaran ── */}
   {buktiModal.isOpen && (
    <div
     className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
     onClick={() => setBuktiModal({isOpen: false, orderId: "", koordinator: "", urls: ""})}>
     <div
      className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-lg max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      onClick={(e) => e.stopPropagation()}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between bg-gray-800/60">
       <div>
        <h2 className="text-base font-bold text-white flex items-center gap-2">
         <svg className="w-4 h-4 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"></path>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"></path>
         </svg>
         <span>Bukti Pembayaran</span>
        </h2>
        <p className="text-xs text-gray-400 mt-0.5">
         {buktiModal.koordinator}{" "}
         •{" "}
         <span className="font-mono text-cyan-300 font-semibold">{buktiModal.orderId}</span>
        </p>
       </div>
       <button
        type="button"
        onClick={() => setBuktiModal({isOpen: false, orderId: "", koordinator: "", urls: ""})}
        className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-700 transition-colors">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path>
        </svg>
       </button>
      </div>

      {/* Body */}
      <div className="p-4 sm:p-5 overflow-y-auto space-y-4 flex-1">
       {buktiModal.urls ? (
        <div className="space-y-4">
         {buktiModal.urls.split(",").map((urlItem: string, idx: number) => {
          const fullUrl = getPhotoUrl(urlItem);
          if (!fullUrl) return null;
          const count = buktiModal.urls.split(",").filter((u) => u.trim()).length;
          return (
           <div key={idx} className="space-y-2">
            {count > 1 && (
             <p className="text-xs text-gray-400 font-medium">Bukti Transfer #{idx + 1}</p>
            )}
            <div className="rounded-xl overflow-hidden border border-gray-700 bg-gray-950 flex items-center justify-center max-h-[380px]">
             <img
              src={fullUrl}
              alt={`Bukti #${idx + 1}`}
              className="max-h-[380px] w-auto object-contain"
              onError={(e: any) => {
               e.target.parentElement.innerHTML =
                '<div class="p-8 text-center text-gray-500 text-sm">Gagal memuat gambar</div>';
              }}
             />
            </div>
            <div className="flex items-center justify-end">
             <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 hover:underline">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"></path>
              </svg>
              Buka Ukuran Asli
             </a>
            </div>
           </div>
          );
         })}
        </div>
       ) : (
        <div className="py-12 text-center text-gray-500 space-y-3">
         <svg className="w-14 h-14 mx-auto text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path>
         </svg>
         <p className="text-sm">Belum ada bukti pembayaran yang diunggah.</p>
        </div>
       )}
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-gray-700 bg-gray-800/60 flex justify-end">
       <button
        type="button"
        onClick={() => setBuktiModal({isOpen: false, orderId: "", koordinator: "", urls: ""})}
        className="px-4 py-1.5 rounded-lg text-xs font-semibold text-gray-400 hover:text-white bg-gray-700 hover:bg-gray-600 transition-colors">
        Tutup
       </button>
      </div>
     </div>
    </div>
   )}

   {/* Print Styles for Export PDF with All Rows Expanded */}
   <style jsx global>{`
    @media print {
     @page {
      size: A4 portrait;
      margin: 10mm 10mm 10mm 10mm;
     }
     body {
      background-color: #ffffff !important;
      color: #000000 !important;
      font-size: 11px !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
     }
     .min-h-screen {
      background-color: #ffffff !important;
      padding: 0 !important;
      min-height: auto !important;
     }
     .max-w-4xl {
      max-width: 100% !important;
      width: 100% !important;
      margin: 0 !important;
      padding: 0 !important;
     }
     nav,
     button,
     form,
     .print\:hidden,
     [data-sonner-toaster],
     [data-sonner-toast],
     section[aria-label="Notifications"] {
      display: none !important;
      visibility: hidden !important;
     }
     .grid.grid-rows-\[0fr\],
     .grid.transition-all {
      grid-template-rows: 1fr !important;
      opacity: 1 !important;
      display: block !important;
      visibility: visible !important;
     }
     .bg-gray-800,
     .bg-gray-900,
     .bg-gray-950,
     .bg-gray-900\/50,
     .bg-gray-900\/60 {
      background-color: #ffffff !important;
      color: #000000 !important;
      border-color: #d1d5db !important;
      box-shadow: none !important;
     }
     .text-white,
     .text-gray-300,
     .text-gray-400,
     .text-gray-500 {
      color: #111827 !important;
     }
     .text-green-400 {
      color: #047857 !important;
     }
     .text-amber-400 {
      color: #b45309 !important;
     }
     .text-blue-400,
     .text-blue-500 {
      color: #1d4ed8 !important;
     }
     .text-red-400,
     .text-red-500 {
      color: #b91c1c !important;
     }
     table {
      width: 100% !important;
      border-collapse: collapse !important;
     }
     th, td {
      border: 1px solid #e5e7eb !important;
      padding: 4px 6px !important;
      color: #111827 !important;
     }
     th {
      background-color: #f3f4f6 !important;
      font-weight: bold !important;
     }
     tr, .border, .rounded-lg {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
     }
     .max-h-\[500px\],
     .max-h-\[600px\] {
      max-height: none !important;
      overflow: visible !important;
     }
    }
   `}</style>
  </div>
 );
}
