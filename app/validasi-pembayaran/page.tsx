"use client";
import { ValidasiLoginModal } from "./_components/ValidasiLoginModal";
import { BuktiPembayaranModal } from "./_components/BuktiPembayaranModal";
import { RejectConfirmationModal } from "./_components/RejectConfirmationModal";
import { PendingQueueSection } from "./_components/PendingQueueSection";
import { BelumBayarSection } from "./_components/BelumBayarSection";
import { DitolakSection } from "./_components/DitolakSection";
import { LunasTableSection } from "./_components/LunasTableSection";
import { BuktiModalState, ValidationStatus } from "./_components/types";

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
      <ValidasiLoginModal
        inputPin={inputPin}
        setInputPin={setInputPin}
        pinError={pinError}
        isAuthChecking={isAuthChecking}
        onLogin={handleLogin}
      />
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
          <PendingQueueSection
            pendingList={pendingList}
            loadingPending={loadingPending}
            fetchData={fetchData}
            processingOrders={processingOrders}
            renderCategoryPills={renderCategoryPills}
            setBuktiModal={setBuktiModal}
            handleValidate={handleValidate}
            handleFreeBypass={handleFreeBypass}
            confirmReject={confirmReject}
            orderId={orderId}
            setOrderId={setOrderId}
            isLoading={isLoading}
            isResending={isResending}
            status={status}
          />
        )}

        {activeTab === "belumBayar" && (
          <BelumBayarSection
            belumBayarList={belumBayarList}
            loadingBelumBayar={loadingBelumBayar}
            fetchData={fetchData}
            expandedRows={expandedRows}
            toggleRow={toggleRow}
            handleFreeBypass={handleFreeBypass}
            handleValidate={handleValidate}
            handleSendInvoice={handleSendInvoice}
            isLoading={isLoading}
            processingOrders={processingOrders}
            sendingInvoiceIds={sendingInvoiceIds}
            renderCategoryPills={renderCategoryPills}
          />
        )}

        {activeTab === "ditolak" && (
          <DitolakSection
            ditolakList={ditolakList}
            loadingDitolak={loadingDitolak}
            fetchData={fetchData}
            setBuktiModal={setBuktiModal}
            expandedRows={expandedRows}
            toggleRow={toggleRow}
            handleFreeBypass={handleFreeBypass}
            handleValidate={handleValidate}
            handleSendInvoice={handleSendInvoice}
            isLoading={isLoading}
            processingOrders={processingOrders}
            sendingInvoiceIds={sendingInvoiceIds}
            renderCategoryPills={renderCategoryPills}
          />
        )}

        {activeTab === "lunas" && (
          <LunasTableSection
            lunasList={lunasList}
            sortedLunasList={sortedLunasList}
            loadingLunas={loadingLunas}
            fetchData={fetchData}
            expandedRows={expandedRows}
            toggleRow={toggleRow}
            handleSendInvoice={handleSendInvoice}
            isLoading={isLoading}
            sendingInvoiceIds={sendingInvoiceIds}
            setBuktiModal={setBuktiModal}
            renderCategoryPills={renderCategoryPills}
            handleFreeBypass={handleFreeBypass}
            handleValidate={handleValidate}
            processingOrders={processingOrders}
            confirmReject={confirmReject}
          />
        )}

        <BuktiPembayaranModal
          buktiModal={buktiModal}
          onClose={() => setBuktiModal({ isOpen: false, orderId: "", koordinator: "", urls: "" })}
          getPhotoUrl={getPhotoUrl}
        />

        <RejectConfirmationModal
          rejectTarget={rejectTarget}
          rejectReason={rejectReason}
          setRejectReason={setRejectReason}
          onCancel={() => setRejectTarget(null)}
          onExecuteReject={executeReject}
        />
      </div>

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
          .print\\:hidden,
          [data-sonner-toaster],
          [data-sonner-toast],
          section[aria-label="Notifications"] {
            display: none !important;
            visibility: hidden !important;
          }
          .grid.grid-rows-\\[0fr\\],
          .grid.transition-all {
            grid-template-rows: 1fr !important;
            opacity: 1 !important;
            display: block !important;
            visibility: visible !important;
          }
          .bg-gray-800,
          .bg-gray-900,
          .bg-gray-950,
          .bg-gray-900\\/50,
          .bg-gray-900\\/60 {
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
          .max-h-\\[500px\\],
          .max-h-\\[600px\\] {
            max-height: none !important;
            overflow: visible !important;
          }
        }
      `}</style>
    </div>
  );
}
