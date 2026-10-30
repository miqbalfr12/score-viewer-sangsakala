"use client";

import { TacticalOutline } from "./TacticalOutline";
import React, { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { motion, AnimatePresence } from "framer-motion";
import Script from "next/script";
import { openDokuCheckout, DOKU_JOKUL_SCRIPT_URL } from "@/lib/doku-popup";

import {
  RambahanData,
  StageData,
  CategoryScore,
  TimelineStep,
  StepStatus,
} from "./types";
import { AthleteAvatar, StatusPill } from "./AthleteAvatar";
import { AthleteTimeline } from "./AthleteTimeline";
import { OfficialCard } from "./OfficialCard";
import { CategoryCard } from "./CategoryCard";
import {
  IncompleteWilayahBanner,
  IncompleteNisnBanner,
} from "./ProfileAlertBanners";
import { PaymentCard } from "./PaymentCard";
import { ETicketCard } from "./ETicketCard";
import { NestedParticipantCard } from "./NestedParticipantCard";

// Re-exports for backward compatibility (e.g. CollectiveDashboard.tsx)
export { AthleteTimeline } from "./AthleteTimeline";
export type {
  TimelineStep,
  StepStatus,
  CategoryScore,
  StageData,
  RambahanData,
};

export default function ParticipantDashboard({
  id,
  isNested = false,
  participantIndex,
  prefetchedScores,
  eventSlug,
}: {
  id: string;
  isNested?: boolean;
  participantIndex?: number;
  prefetchedScores?: CategoryScore[];
  eventSlug?: string;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const [uploading, setUploading] = useState(false);
  const [formProvinsi, setFormProvinsi] = useState("");
  const [formKabupaten, setFormKabupaten] = useState("");
  const [isSubmittingWilayah, setIsSubmittingWilayah] = useState(false);

  const [formNisn, setFormNisn] = useState("");
  const [isSubmittingNisn, setIsSubmittingNisn] = useState(false);
  const [uploadingOfficialPhoto, setUploadingOfficialPhoto] = useState(false);

  const [error, setError] = useState("");
  const [qrCode, setQrCode] = useState("");
  const [scores, setScores] = useState<CategoryScore[]>(prefetchedScores || []);
  const [scoresLoading, setScoresLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [globalState, setGlobalState] = useState<{
    tanding: boolean | string;
    upp: boolean | string;
    sertifikat: boolean | string;
    [key: string]: any;
  }>({
    tanding: false,
    upp: false,
    sertifikat: false,
  });
  const [modalMsg, setModalMsg] = useState("");
  const showModal = (msg: string) => setModalMsg(msg);
  const [checkingDoku, setCheckingDoku] = useState(false);
  const [openingCheckout, setOpeningCheckout] = useState(false);

  const handleUploadOfficialPhoto = async (
    e: React.ChangeEvent<HTMLInputElement>,
    targetPartId: string,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOfficialPhoto(true);
    try {
      const base64Data = await compressImage(file);
      const API_URL =
        process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const res = await fetch(`${API_URL}/register/upload-foto-official`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uniqueId: targetPartId,
          fileBase64: base64Data,
          mimeType: "image/jpeg",
        }),
      });
      const resJson = await res.json().catch(() => null);
      if (res.ok && resJson?.success) {
        showModal("Foto ID Card Official berhasil diunggah dan disimpan!");
        setData((prev: any) => {
          if (!prev || !prev.participants) return prev;
          return {
            ...prev,
            participants: prev.participants.map((item: any) => {
              if (
                item["ID Peserta"] === targetPartId ||
                item["uniqueId"] === targetPartId
              ) {
                return {
                  ...item,
                  Foto: resJson.fotoUrl,
                  fotoUrl: resJson.fotoUrl,
                };
              }
              return item;
            }),
          };
        });
        await fetchDashboard();
      } else {
        showModal(resJson?.message || "Gagal mengunggah foto official.");
      }
    } catch (err: any) {
      showModal("Terjadi kesalahan: " + err.message);
    } finally {
      setUploadingOfficialPhoto(false);
    }
  };

  const handleUpdateWilayah = async () => {
    if (!formProvinsi || !formKabupaten) {
      showModal("Mohon isi Provinsi dan Kabupaten/Kota terlebih dahulu.");
      return;
    }
    setIsSubmittingWilayah(true);
    try {
      const res = await fetch("/api/update-wilayah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: id,
          provinsi: formProvinsi,
          kabupatenKota: formKabupaten,
        }),
      });
      const result = await res.json();
      if (result.success) {
        showModal("Data wilayah berhasil diperbarui!");
        setData((prev: any) => {
          if (!prev || !prev.participants) return prev;
          return {
            ...prev,
            participants: prev.participants.map((item: any) => {
              const oid = item["Order ID"];
              const pid = item["ID Peserta"];
              if (oid === id || pid === id) {
                return {
                  ...item,
                  Provinsi: formProvinsi,
                  "Kabupaten/Kota": formKabupaten,
                };
              }
              return item;
            }),
          };
        });
        await fetchDashboard();
      } else {
        showModal(result.message || "Gagal memperbarui data.");
      }
    } catch (e: any) {
      showModal("Terjadi kesalahan sistem: " + e.message);
    } finally {
      setIsSubmittingWilayah(false);
    }
  };

  const handleUpdateNisn = async (targetPartId?: string) => {
    const nisnVal = formNisn.trim();
    if (!nisnVal) {
      showModal("Mohon isi NISN atau tanda strip (-) jika bukan pelajar.");
      return;
    }
    setIsSubmittingNisn(true);
    const targetId = targetPartId || id;
    try {
      const res = await fetch("/api/update-nisn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetId, nisn: nisnVal }),
      });
      const result = await res.json();
      if (result.success) {
        showModal("Data NISN berhasil diperbarui!");
        setData((prev: any) => {
          if (!prev || !prev.participants) return prev;
          return {
            ...prev,
            participants: prev.participants.map((item: any) => {
              const oid = item["Order ID"];
              const pid = item["ID Peserta"];
              if (oid === id || pid === id || pid === targetId || oid === targetId) {
                return {
                  ...item,
                  NISN: nisnVal,
                  nisn: nisnVal,
                };
              }
              return item;
            }),
          };
        });
        await fetchDashboard();
      } else {
        showModal(result.message || "Gagal memperbarui data NISN.");
      }
    } catch (e: any) {
      showModal("Terjadi kesalahan sistem: " + e.message);
    } finally {
      setIsSubmittingNisn(false);
    }
  };

  const handleCheckDokuStatus = async (silent = false) => {
    if (!silent) setCheckingDoku(true);
    try {
      const lookup = data?.dokuInvoiceNumber || data?.orderId || id;
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const res = await fetch(`${API_URL}/payments/check-doku/${lookup}`);
      const json = await res.json();
      if (json.success && json.status === "SUCCESS") {
        showModal("Pembayaran telah diverifikasi LUNAS!");
        fetchDashboard();
      } else if (!silent) {
        showModal(json.message || `Status saat ini: ${json.status || "WAITING_PAYMENT"}. Silakan selesaikan pembayaran di DOKU.`);
      }
    } catch (e: any) {
      if (!silent) showModal("Gagal memeriksa status pembayaran: " + e.message);
    } finally {
      if (!silent) setCheckingDoku(false);
    }
  };

  const handleOpenDokuPopup = async () => {
    const activeUrl = data?.dokuPaymentUrl || p?.dokuPaymentUrl;
    if (activeUrl && !data?.isDokuExpired) {
      openDokuCheckout(activeUrl);
      return;
    }

    setOpeningCheckout(true);
    try {
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const payableAmount = (data?.totalBelumBayar !== undefined && Number(data?.totalBelumBayar) > 0)
        ? Number(data.totalBelumBayar)
        : Number(data?.totalTagihan || data?.totalPrice || data?.total || 0);

      const unpaidKtaBundles = (data?.ktaBundles || []).filter(
        (kb: any) => !kb.isPaid && kb.ktaStatus !== "DALAM_PENGAJUAN" && (kb.ktaStatus !== "ACTIVE" || (!kb.ktaNumber && Number(kb.fee) > 0))
      );
      const isBundle = unpaidKtaBundles.length > 0;
      const endpoint = isBundle ? `${API_URL}/payments/bundle-checkout` : `${API_URL}/payments/checkout`;

      const totalKtaFee = unpaidKtaBundles.reduce((acc: number, k: any) => acc + (k.fee || 0), 0);
      const calculatedEventAmount = Math.max(0, payableAmount - totalKtaFee);

      const body: any = {
        orderId: data?.orderId || p?.["Order ID"] || id,
        amount: payableAmount,
      };
      if (isBundle) {
        body.bundleItems = unpaidKtaBundles.map((kb: any) => ({
          ...kb,
          noKta: kb.ktaNumber || kb.noKta,
          bundleFee: kb.fee,
        }));
        body.eventAmount = calculatedEventAmount;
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
        if (activeUrl) openDokuCheckout(activeUrl);
        else showModal(json.message || "Gagal memperbarui sesi pembayaran.");
      }
    } catch (err: any) {
      if (activeUrl) openDokuCheckout(activeUrl);
      else showModal("Gagal memuat sesi pembayaran: " + err.message);
    } finally {
      setOpeningCheckout(false);
    }
  };

  useEffect(() => {
    if (prefetchedScores) setScores(prefetchedScores);
  }, [prefetchedScores]);

  const fetchDashboard = async () => {
    try {
      const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
      const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
      const isIhc = host.includes("indonesia-horsebow-competition") || host.includes("ihc");
      const activeSlug = eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

      const res = await fetch("/api/dashboard-data", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, eventSlug: activeSlug }),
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
        const currentParticipant =
          result.data.participants?.find(
            (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
          ) ||
          result.data.participants?.find((item: any) => item["Order ID"] === id) ||
          result.data.participants?.[0];
        if (currentParticipant) {
          generateQR(currentParticipant);
          if (!prefetchedScores) {
            fetchScores(currentParticipant["ID Peserta"]);
          }
        }
      } else {
        setError(result.message || "Gagal memuat data.");
      }
    } catch {
      setError("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const fetchScores = async (participantId: string, silentRefresh = false) => {
    if (!silentRefresh) setScoresLoading(true);
    try {
      const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
      const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
      const isIhc = host.includes("indonesia-horsebow-competition") || host.includes("ihc");
      const activeSlug = eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

      const res = await fetch("/api/athlete-scores", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: participantId, eventSlug: activeSlug }),
      });
      const result = await res.json();
      if (result.success) setScores(result.data || []);
    } catch (_) {
    } finally {
      if (!silentRefresh) setScoresLoading(false);
    }
  };

  const generateQR = async (p: any) => {
    try {
      const payloadObj = {
        id: p["ID Peserta"],
        nama: p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "-",
        klub: p["Klub"] || p["Kontingen"] || "-",
        kategori: p["Kategori"] || "-",
        ssId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
      };
      const res = await fetch("/api/generate-qr-string", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payloadObj),
      });
      const result = await res.json();
      if (result.success && result.encryptedStr) {
        const QRCode = (await import("qrcode")).default;
        const qr = await QRCode.toDataURL(result.encryptedStr, {
          width: 340,
          margin: 1,
          color: { dark: "#111827", light: "#ffffff" },
        });
        setQrCode(qr);
      }
    } catch (_) {}
  };

  const compressImage = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = (err) => reject(err);
        reader.readAsDataURL(file);
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.src = event.target?.result as string;
        img.onload = () => {
          const canvas = document.createElement("canvas");
          const MAX_DIM = 1200;
          let width = img.width;
          let height = img.height;
          if (width > height) {
            if (width > MAX_DIM) {
              height = Math.round((height * MAX_DIM) / width);
              width = MAX_DIM;
            }
          } else {
            if (height > MAX_DIM) {
              width = Math.round((width * MAX_DIM) / height);
              height = MAX_DIM;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          ctx?.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
          resolve(dataUrl);
        };
        img.onerror = () => resolve(event.target?.result as string);
      };
      reader.onerror = (err) => reject(err);
      reader.readAsDataURL(file);
    });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = e.target.files;
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const filesPayload: {
        fileBase64: string;
        mimeType: string;
        fileName: string;
      }[] = [];

      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i];
        const fileBase64 = await compressImage(file);

        filesPayload.push({
          fileBase64,
          mimeType: "image/jpeg",
          fileName: file.name || `Bukti_${data?.orderId || id}_${i + 1}.jpg`,
        });
      }

      const activePart =
        data?.participants?.find(
          (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
        ) ||
        data?.participants?.find((item: any) => item["Order ID"] === id) ||
        data?.participants?.[0];

      const partTagihan = Number(
        activePart?.["Total Belum Bayar"] !== undefined &&
          Number(activePart?.["Total Belum Bayar"]) > 0
          ? activePart?.["Total Belum Bayar"]
          : data?.totalBelumBayar ||
              activePart?.["Total Tagihan"] ||
              data?.total ||
              0,
      );

      const res = await fetch("/api/upload-bukti", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: id,
          orderId: data?.orderId || activePart?.["Order ID"] || id,
          files: filesPayload,
          participantId: activePart?.["ID Peserta"] || activePart?.uniqueId,
          participantName:
            activePart?.["Nama Atlet"] ||
            activePart?.["Name"] ||
            activePart?.["Nama Peserta"],
          nominal: partTagihan,
        }),
      });

      const result = await res.json();
      if (result.success) {
        showModal(
          `Berhasil mengunggah ${filesPayload.length} bukti transfer! Menunggu verifikasi panitia.`,
        );
        fetchDashboard();
      } else {
        showModal(result.message || "Gagal mengunggah bukti.");
      }
    } catch {
      showModal("Terjadi kesalahan koneksi saat upload.");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();

    const host =
      typeof window !== "undefined"
        ? window.location.hostname.toLowerCase()
        : "";
    const isSelekcab =
      host.includes("selekcab") || host.includes("scoring-day");
    const activeSlug = isSelekcab
      ? "scoring-day-selekcab-garut-2026"
      : "indonesia-horsebow-competition-2026";

    const fetchGlobalState = async () => {
      try {
        const res = await fetch(`/api/global-state?event=${activeSlug}`);
        const json = await res.json();
        if (json.success && json.data) {
          setGlobalState((prev) => ({ ...prev, ...json.data }));
        }
      } catch (_) {
        try {
          const socketApiUrl =
            process.env.NEXT_PUBLIC_SOCKET_URL ||
            "https://socket.sangsakala.com";
          const resDirect = await fetch(
            `${socketApiUrl}/global-state?event=${activeSlug}`,
          );
          const jsonDirect = await resDirect.json();
          if (jsonDirect.success && jsonDirect.state) {
            setGlobalState((prev) => ({ ...prev, ...jsonDirect.state }));
          }
        } catch (_) {}
      }
    };
    fetchGlobalState();

    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      "https://socket.sangsakala.com";

    const socket = io(socketUrl, {
      path: "/socket.io",
      query: { event: activeSlug },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
    });

    socket.on("sync_global_state", (newState: any) => {
      if (newState) setGlobalState((prev) => ({ ...prev, ...newState }));
    });

    socket.on("global_state_changed", (newState: any) => {
      if (newState) setGlobalState((prev) => ({ ...prev, ...newState }));
    });

    socket.on("global_state_update", (newState) => {
      setGlobalState((prev) => ({ ...prev, ...newState }));
    });

    socket.on("connect", () => {
      socket.emit("join_room", id);
      if (data?.orderId && data.orderId !== id) {
        socket.emit("join_room", data.orderId);
      }
    });

    const triggerSilentRefresh = () => {
      setIsRefreshing(true);
      fetchDashboard();
      if (data?.participants?.[0]?.["ID Peserta"]) {
        fetchScores(data.participants[0]["ID Peserta"], true);
      }
    };

    socket.on("payment_verified", triggerSilentRefresh);
    socket.on("attendance_scanned", triggerSilentRefresh);
    socket.on("score_updated", triggerSilentRefresh);
    socket.on("livescore_updated", triggerSilentRefresh);
    socket.on("refresh_data", triggerSilentRefresh);

    socket.on(
      "push_notification",
      ({ title, body }: { title: string; body: string }) => {
        if ("Notification" in window && Notification.permission === "granted") {
          new Notification(title, { body, icon: "/fespatigarut.png" });
        }
      },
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

  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
        <div className="relative w-16 h-16 flex items-center justify-center">
          <div className="absolute inset-0 border-2 border-[#FF4655]/20 clip-chamfer animate-pulse" />
          <div className="w-10 h-10 border-3 border-[#FF4655] border-t-transparent rounded-full animate-spin" />
        </div>
        <p className="font-display text-slate-500 font-bold uppercase tracking-[0.25em] text-xs animate-pulse">
          MEMUAT DATA...
        </p>
      </div>
    );

  if (error)
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="bg-white dark:bg-[#121820] clip-chamfer border border-red-300 dark:border-[#FF4655]/30 p-8 max-w-md w-full text-center shadow-xl dark:shadow-[0_0_30px_rgba(255,70,85,0.1)] relative overflow-hidden">
          <div className="absolute top-0 right-0 w-48 h-48 bg-[#FF4655] opacity-[0.05] blur-[60px] pointer-events-none" />
          <div className="w-16 h-16 bg-red-100 dark:bg-[#FF4655]/10 clip-chamfer border border-red-300 dark:border-[#FF4655]/30 flex items-center justify-center mx-auto mb-5 relative z-10">
            <span className="text-3xl">⚠️</span>
          </div>
          <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 relative z-10">
            TERJADI KESALAHAN
          </h3>
          <p className="text-[#FF4655] font-medium text-sm relative z-10">
            {error}
          </p>
        </div>
      </div>
    );

  if (!data) return null;

  const p =
    data.participants?.find(
      (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
    ) ||
    data.participants?.find((item: any) => item["Order ID"] === id) ||
    data.participants?.[0] ||
    {};

  // Event Sensing untuk Rekening Panitia & Konfigurasi Event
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
      p?.["Event Slug"]?.toLowerCase().includes("selekcab") ||
      p?.["Event Name"]?.toLowerCase().includes("selekcab") ||
      p?.["eventSlug"]?.toLowerCase().includes("selekcab") ||
      p?.["eventName"]?.toLowerCase().includes("selekcab") ||
      p?.["Kategori Lomba"]?.toLowerCase().includes("selekcab") ||
      (p?.["Kategori"] || "").toLowerCase().includes("selekcab")
    );

  const bankName = isSelekcab ? "Bank Mandiri" : "Bank BCA";
  const bankRekening = isSelekcab ? "1770026066255" : "4460447688";
  const bankAtasNama = isSelekcab ? "Alif Firmansyah" : "Ratih";

  const participantStatus = (p["Status Tagihan"] || "").toLowerCase();
  const currentStatus =
    participantStatus || data.statusTagihan?.toLowerCase() || "";
  const isLunas = currentStatus === "lunas";
  const participantBukti = p["Bukti Pembayaran"] || "";
  const rawBukti = participantBukti || data.buktiUrl || "";
  const hasBukti = Boolean(rawBukti && rawBukti.trim() !== "");
  const isDitolak = currentStatus === "ditolak";
  const isMenungguValidasi =
    !isLunas &&
    !isDitolak &&
    (hasBukti ||
      currentStatus === "menunggu validasi" ||
      currentStatus === "menunggu divalidasi" ||
      currentStatus === "revisi bukti");
  const isPaymentGateway = (data?.paymentMethod || p?.paymentMethod) === "PAYMENT_GATEWAY";
  const isHadir = p["Kehadiran"] === "Hadir";
  const partPaid = Number(p["Total Lunas"] || p.totalLunas) || 0;
  const partUnpaid = Number(p["Total Belum Bayar"] || p.totalBelumBayar) || 0;
  const isPartPartial = partPaid > 0 && partUnpaid > 0;

  const getStatus = (done: boolean | string, loading?: boolean): StepStatus => {
    if (done === "done" || done === true) return "done";
    if (done === "loading" || loading) return "loading";
    return "pending";
  };

  const timelineSteps: TimelineStep[] = [
    { label: "Pendaftaran Online", status: "done" },
    {
      label: isPaymentGateway ? "Pembayaran Online" : "Pembayaran & Bukti",
      status: getStatus(isPaymentGateway ? isLunas : (hasBukti || isLunas)),
    },
    { label: "Validasi Panitia", status: getStatus(isLunas, isMenungguValidasi) },
    { label: "Daftar Ulang (Absen)", status: getStatus(isHadir) },
    { label: "Pertandingan", status: getStatus(globalState.tanding) },
    { label: "Pengumuman / UPP", status: getStatus(globalState.upp) },
    { label: "Sertifikat Elektronik", status: getStatus(globalState.sertifikat) },
  ];

  const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "-";
  const kontingen = p["Klub"] || p["Kontingen"] || data.koordinator || "-";
  const asalSekolah =
    p["Asal Sekolah"] && p["Asal Sekolah"] !== "-"
      ? p["Asal Sekolah"]
      : p["asalSekolah"] && p["asalSekolah"] !== "-"
        ? p["asalSekolah"]
        : "";
  const provVal = p["Provinsi"] && p["Provinsi"] !== "-" ? p["Provinsi"] : "";
  const kabVal =
    p["Kabupaten/Kota"] && p["Kabupaten/Kota"] !== "-" ? p["Kabupaten/Kota"] : "";
  const wilayahStr = [kabVal, provVal].filter(Boolean).join(", ");
  const rawNoKta = p["No KTA"] || p["noKta"] || p.noKta || p["No. KTA"] || "";

  const isOfficial =
    Boolean(p.isOfficial) ||
    (p["Kategori"] || "").toString().toLowerCase().includes("official") ||
    (p["Kategori"] || "").toString().toLowerCase().includes("pendamping") ||
    (p.kategoriSlugs || []).some((s: string) => s.includes("official"));

  const fotoUploaded = p["Foto"] || p["fotoUrl"] || "";

  const isProvinsiMissing =
    !p["Provinsi"] || p["Provinsi"] === "-" || p["Provinsi"].trim() === "";
  const isKabupatenMissing =
    !p["Kabupaten/Kota"] ||
    p["Kabupaten/Kota"] === "-" ||
    p["Kabupaten/Kota"].trim() === "";
  const isProfileIncomplete = isProvinsiMissing || isKabupatenMissing;

  const rawNisn =
    p["NISN"] !== undefined
      ? p["NISN"]
      : p["nisn"] !== undefined
        ? p["nisn"]
        : "";
  const isNisnMissing =
    rawNisn === null || rawNisn === undefined || rawNisn.toString().trim() === "";

  return (
    <div
      className={
        isNested
          ? "space-y-6"
          : "max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6 mt-6"
      }>
      {!isNested && <Script src={DOKU_JOKUL_SCRIPT_URL} strategy="afterInteractive" />}

      {isProfileIncomplete && (
        <IncompleteWilayahBanner
          isNested={isNested}
          participantIndex={participantIndex}
          nama={nama}
          formProvinsi={formProvinsi}
          setFormProvinsi={setFormProvinsi}
          formKabupaten={formKabupaten}
          setFormKabupaten={setFormKabupaten}
          isSubmittingWilayah={isSubmittingWilayah}
          onUpdateWilayah={handleUpdateWilayah}
        />
      )}

      {isNisnMissing && (
        <IncompleteNisnBanner
          isNested={isNested}
          participantIndex={participantIndex}
          nama={nama}
          formNisn={formNisn}
          setFormNisn={setFormNisn}
          isSubmittingNisn={isSubmittingNisn}
          onUpdateNisn={() => handleUpdateNisn(p["ID Peserta"] || id)}
        />
      )}

      {isNested ? (
        <NestedParticipantCard
          p={p}
          participantIndex={participantIndex}
          isHadir={isHadir}
          isLunas={isLunas}
          isPartPartial={isPartPartial}
          fotoUploaded={fotoUploaded}
          nama={nama}
          asalSekolah={asalSekolah}
          rawNisn={rawNisn}
          rawNoKta={rawNoKta}
          scores={scores}
          qrCode={qrCode}
          globalState={globalState}
          data={data}
        />
      ) : (
        <>
          {/* Tactical Hero Profile Dossier */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="relative bg-white dark:bg-[#0F141E]/95 clip-chamfer-card p-6 sm:p-8 shadow-xl dark:shadow-2xl border border-slate-200 dark:border-white/10 backdrop-blur-md overflow-hidden transition-colors">
            <TacticalOutline
              variant="card"
              className="text-slate-300 dark:text-white/15"
              zIndex="z-20"
            />
            {/* Corner Crosshairs */}
            <div className="absolute top-2 left-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
              +
            </div>
            <div className="absolute top-2 right-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
              +
            </div>
            <div className="absolute bottom-2 left-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
              +
            </div>
            <div className="absolute bottom-2 right-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
              +
            </div>

            {/* Top HUD Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-white/10 pb-4 mb-6">
              <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase font-bold">
                <span className="inline-block w-2 h-2 bg-[#FF4655] animate-ping" />
                // OPERATIONAL DOSSIER // SYS.ATHLETE-2026
              </div>
              <div className="flex items-center gap-2 text-[11px] font-mono text-slate-600 dark:text-white/60 bg-slate-100 dark:bg-white/5 px-2.5 py-1 border border-slate-200 dark:border-white/10">
                <span className={isLunas ? "text-emerald-500 dark:text-emerald-400" : "text-amber-500 dark:text-amber-400"}>
                  ●
                </span>
                <span className="font-bold">
                  {isLunas ? "VERIFIED ACCESS CLEARED" : "AUTHENTICATION REQUIRED"}
                </span>
              </div>
            </div>

            {/* Athlete Identity Row */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-slate-200 dark:border-white/10">
              <AthleteAvatar
                src={fotoUploaded}
                nama={nama}
                isHadir={isHadir}
                size="lg"
              />

              {/* Athlete Names & Kontingen */}
              <div className="flex-1 text-center sm:text-left">
                <div className="font-mono text-[#FF4655] font-bold text-xs tracking-[0.2em] uppercase mb-1.5 flex items-center justify-center sm:justify-start gap-2">
                  <span>// KONTINGEN</span>
                  <span>•</span>
                  <span>{kontingen}</span>
                </div>
                <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none mb-3">
                  {nama}
                </h1>

                {/* Status Chips */}
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                  <StatusPill
                    icon={
                      isLunas ? "✓" : isDitolak ? "✗" : isMenungguValidasi ? "⟳" : "⏳"
                    }
                    label={
                      isLunas
                        ? "PEMBAYARAN LUNAS"
                        : isDitolak
                          ? "BUKTI DITOLAK"
                          : isMenungguValidasi
                            ? "MENUNGGU VALIDASI"
                            : "MENUNGGU PEMBAYARAN"
                    }
                    color={
                      isLunas
                        ? "green"
                        : isDitolak
                          ? "red"
                          : isMenungguValidasi
                            ? "yellow"
                            : "gray"
                    }
                  />
                  <StatusPill
                    icon={isHadir ? "✓" : "○"}
                    label={isHadir ? "TELAH DAFTAR ULANG" : "BELUM DAFTAR ULANG"}
                    color={isHadir ? "green" : "gray"}
                  />
                  {p.evaluationTag && p.evaluationTag !== "-" && (
                    <div className="px-3 py-1.5 clip-chamfer-btn bg-blue-500/10 border border-blue-500/30 text-blue-600 dark:text-blue-300 text-[10px] font-display font-bold uppercase tracking-[0.15em] shadow-inner flex items-center gap-1.5">
                      <span>🏷️</span>
                      <span>{p.evaluationTag}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* HUD Specs Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
              <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
                <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">
                  // ID PESERTA
                </span>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tracking-wider">
                  {p["ID Peserta"]}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
                <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">
                  // NISN
                </span>
                <span className="text-xs font-mono font-bold text-slate-900 dark:text-white tracking-wider">
                  {rawNisn || "-"}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
                <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">
                  // ASAL SEKOLAH
                </span>
                <span className="text-xs font-sans font-bold text-slate-900 dark:text-white truncate block">
                  {asalSekolah || "-"}
                </span>
              </div>
              <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 p-3 clip-chamfer-btn text-left">
                <span className="text-[9px] font-mono text-slate-500 dark:text-white/40 uppercase tracking-widest block mb-0.5">
                  // WILAYAH
                </span>
                <span className="text-xs font-sans font-bold text-slate-900 dark:text-white truncate block">
                  {wilayahStr || "-"}
                </span>
              </div>
            </div>

            {p.bundleKta && (p.ktaFee > 0 || (p.bundleType && p.ktaNumber)) && (
              <div className="mt-3 bg-slate-50 dark:bg-[#0B0E14] border border-blue-200 dark:border-blue-500/20 p-3.5 clip-chamfer-btn flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 bg-blue-500/10 clip-chamfer border border-blue-500/20 flex items-center justify-center text-base">
                    🪪
                  </div>
                  <div>
                    <div className="font-display font-bold text-slate-900 dark:text-white text-xs uppercase tracking-wider">
                      Layanan KTA FESPATI: {p.bundleType === "RENEWAL" ? "Perpanjangan KTA" : "Pembuatan KTA Baru"}
                    </div>
                    <div className="text-[11px] font-mono text-slate-600 dark:text-slate-400 mt-0.5">
                      Biaya: Rp {Number(p.ktaFee > 0 ? p.ktaFee : (p.bundleType === "RENEWAL" ? 80000 : 125000)).toLocaleString("id-ID")} {p.ktaNumber ? `• No KTA: ${p.ktaNumber}` : ""}
                    </div>
                  </div>
                </div>
                <span className={`px-2.5 py-1 text-[10px] font-display font-bold uppercase clip-chamfer-btn self-start sm:self-center ${
                  p.ktaStatus === "ACTIVE" 
                    ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30" 
                    : p.isPaid 
                      ? "bg-blue-500/20 text-blue-600 dark:text-blue-400 border border-blue-500/30" 
                      : "bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                }`}>
                  {p.ktaStatus === "ACTIVE" 
                    ? "✓ KTA AKTIF" 
                    : p.isPaid 
                      ? "⏳ KTA DALAM PENGAJUAN" 
                      : "⏳ MENUNGGU PEMBAYARAN"}
                </span>
              </div>
            )}
          </motion.div>

          {/* Timeline Tahapan */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}>
            <AthleteTimeline steps={timelineSteps} />
          </motion.div>

          {/* Payment or E-Ticket Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}>
            <PaymentCard
              isLunas={isLunas}
              isDitolak={isDitolak}
              isMenungguValidasi={isMenungguValidasi}
              isPaymentGateway={isPaymentGateway}
              data={data}
              p={p}
              id={id}
              isNested={isNested}
              bankName={bankName}
              bankRekening={bankRekening}
              bankAtasNama={bankAtasNama}
              uploading={uploading}
              checkingDoku={checkingDoku}
              openingCheckout={openingCheckout}
              onOpenDokuPopup={handleOpenDokuPopup}
              onCheckDokuStatus={handleCheckDokuStatus}
              onUpload={handleUpload}
              showModal={showModal}
            />
            {isLunas && (
              <ETicketCard
                isHadir={isHadir}
                isOfficial={isOfficial}
                qrCode={qrCode}
              />
            )}
          </motion.div>

          {/* Scorecards per Kategori */}
          {isLunas && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="space-y-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-1 h-4 bg-[#FF4655]"></div>
                <span className="font-mono text-[9px] text-slate-500 dark:text-white/25 tracking-[0.25em] uppercase font-bold">
                  // 04_SCORING_DATA
                </span>
                <div className="flex-1 h-px bg-slate-200 dark:bg-white/5"></div>
              </div>

              {scoresLoading ? (
                <div className="flex flex-col items-center justify-center py-16 gap-4 bg-white dark:bg-[#121820] clip-chamfer shadow-md dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-white/5 relative overflow-hidden">
                  <div className="w-10 h-10 border-4 border-[#FF4655] border-t-transparent rounded-full animate-spin relative z-10" />
                  <span className="font-display text-slate-600 dark:text-slate-400 font-bold uppercase tracking-[0.2em] text-sm relative z-10 animate-pulse">
                    MENGAMBIL DATA SKOR...
                  </span>
                </div>
              ) : scores.length === 0 ? (
                <div className="bg-white dark:bg-[#121820] clip-chamfer border border-slate-200 dark:border-white/5 p-12 text-center shadow-md dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] relative overflow-hidden">
                  <div className="text-6xl mb-5 opacity-20 grayscale">🏹</div>
                  <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 relative z-10">
                    DATA SKOR BELUM TERSEDIA
                  </h3>
                  <p className="text-slate-600 dark:text-slate-500 font-medium relative z-10 max-w-md mx-auto leading-relaxed">
                    Skor akan muncul di sini secara real-time saat pertandingan Anda
                    dimulai.
                  </p>
                </div>
              ) : (
                scores.map((card) =>
                  card.isOfficial ? (
                    <OfficialCard
                      key={card.kategoriKey}
                      card={card}
                    />
                  ) : (
                    <CategoryCard
                      key={card.kategoriKey}
                      card={card}
                      participant={p}
                      isSertifikatReady={Boolean(
                        globalState.sertifikat === "done" ||
                        globalState.sertifikat === true,
                      )}
                      certificateConfig={data?.certificateConfig}
                    />
                  ),
                )
              )}
            </motion.div>
          )}
        </>
      )}

      {isRefreshing && (
        <div className="fixed bottom-4 right-4 bg-[#FF4655] text-white px-6 py-3 clip-chamfer-btn shadow-[0_0_15px_rgba(255,70,85,0.4)] font-display font-bold text-[10px] uppercase tracking-widest animate-pulse z-[100] flex items-center gap-3">
          <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          MENSINKRONISASI DATA...
        </div>
      )}

      {/* Custom Modal */}
      <AnimatePresence>
        {modalMsg && (
          <motion.div
            key="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
            <motion.div
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white dark:bg-[#121820] clip-chamfer p-8 shadow-2xl dark:shadow-[0_0_30px_rgba(0,0,0,0.8)] border border-slate-200 dark:border-white/10 max-w-sm w-full text-center relative overflow-hidden">
              <div className="absolute top-0 left-0 w-32 h-32 bg-blue-500 opacity-10 blur-[50px] pointer-events-none"></div>
              <div className="w-16 h-16 bg-blue-50 dark:bg-[#0f141f] border border-blue-200 dark:border-blue-500/30 clip-chamfer shadow-md flex items-center justify-center mx-auto mb-5 relative z-10">
                <svg
                  className="w-8 h-8 text-blue-600 dark:text-blue-500"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white uppercase tracking-widest mb-3 relative z-10">
                INFORMASI
              </h3>
              <p className="text-slate-600 dark:text-slate-400 mb-8 font-medium leading-relaxed relative z-10">
                {modalMsg}
              </p>
              <button
                onClick={() => setModalMsg("")}
                className="w-full bg-blue-600 text-white font-display font-bold text-[11px] uppercase tracking-widest py-4 px-4 clip-chamfer-btn hover:bg-blue-500 active:scale-95 transition-all shadow-md relative z-10 cursor-pointer">
                TUTUP
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
