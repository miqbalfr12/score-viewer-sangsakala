"use client";
import { DataEntryLoginModal } from "./_components/DataEntryLoginModal";
import { DataEntryHistoryModal } from "./_components/DataEntryHistoryModal";
import { ParticipantQueueSidebar } from "./_components/ParticipantQueueSidebar";
import { ScorecardViewer } from "./_components/ScorecardViewer";
import { RambahanScoreTable } from "./_components/RambahanScoreTable";
import { QueueItem, HistoryItem, ParticipantSearchResult, RambahanDisplayData } from "./_components/types";

import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { formatKategori } from "@/lib/format";
import { toast } from "sonner";
import { io, Socket } from "socket.io-client";
import {
  TargetFaceType,
  normalizeTargetFace,
  getKeypadButtons,
  isKeyAllowed,
  calculateLocalScoresDynamic,
  getTieBreakerColumns,
} from "@/lib/targetFace";

interface RambahanRecord {
  rambahan: number;
  scores: string[];
  total: number;
  jmlPlus: number;
  jml6: number;
  jml5: number;
  photoUrl: string | null;
  createdAt?: string | null;
  isFilled: boolean;
}

export default function DataEntryPage() {
  const playBeep = (type: "scan" | "success" | "click" | "error") => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      if (type === "click") {
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(600, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.1);
      } else if (type === "success") {
        oscillator.type = "triangle";
        oscillator.frequency.setValueAtTime(400, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(800, audioCtx.currentTime + 0.2);
        gainNode.gain.setValueAtTime(0.2, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.2);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.2);
      } else if (type === "error") {
        oscillator.type = "sawtooth";
        oscillator.frequency.setValueAtTime(200, audioCtx.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, audioCtx.currentTime + 0.3);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        oscillator.start(audioCtx.currentTime);
        oscillator.stop(audioCtx.currentTime + 0.3);
      }
    } catch (e) {
      // Ignore audio errors
    }
  };

  const speakName = (name: string) => {
    if (!("speechSynthesis" in window)) return;
    const utterance = new SpeechSynthesisUtterance(name);
    utterance.lang = "id-ID";
    utterance.rate = 1.1;
    speechSynthesis.speak(utterance);
  };

  // Target Face & Error State
  const [targetFaceType, setTargetFaceType] = useState<TargetFaceType>("RING_6");
  const [submitError, setSubmitError] = useState<string | null>(null);

  // Local Draft Storage Helpers
  const getDraftKey = (participantId: string, rambahan: number) =>
    `sangsakala_draft_${participantId}_r${rambahan}`;

  const saveDraft = (participantId: string, rambahan: number, inputs: string[]) => {
    try {
      if (typeof window !== "undefined" && participantId) {
        const hasData = inputs.some((v) => v && v.trim() !== "");
        const key = getDraftKey(participantId, rambahan);
        if (hasData) {
          localStorage.setItem(key, JSON.stringify({ inputs, updatedAt: Date.now() }));
        } else {
          localStorage.removeItem(key);
        }
      }
    } catch (_) {}
  };

  const loadDraft = (participantId: string, rambahan: number): string[] | null => {
    try {
      if (typeof window !== "undefined" && participantId) {
        const raw = localStorage.getItem(getDraftKey(participantId, rambahan));
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed?.inputs)) return parsed.inputs;
        }
      }
    } catch (_) {}
    return null;
  };

  const clearDraftsForParticipant = (participantId: string, totalRambahans: number = 10) => {
    try {
      if (typeof window !== "undefined" && participantId) {
        for (let r = 1; r <= totalRambahans; r++) {
          localStorage.removeItem(getDraftKey(participantId, r));
        }
      }
    } catch (_) {}
  };

  const calculateLocalScores = (scores: string[]) => {
    return calculateLocalScoresDynamic(scores, targetFaceType);
  };

  // Auth state
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [inputPin, setInputPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Queue state
  const [queue, setQueue] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);

  // Image viewer state
  const [zoomLevel, setZoomLevel] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0 });
  const imageContainerRef = useRef<HTMLDivElement>(null);
  const [imgLoading, setImgLoading] = useState(true);
  const [imgError, setImgError] = useState(false);
  const deletedRowsRef = useRef<Set<string>>(new Set());

  // Participant Score Matrix State (Full Dynamic)
  const [participantScores, setParticipantScores] = useState<RambahanRecord[]>([]);
  const [isLoadingScores, setIsLoadingScores] = useState(false);
  const [activeRambahan, setActiveRambahan] = useState<number>(1);
  const [numRambahans, setNumRambahans] = useState<number>(6);
  const [numArrows, setNumArrows] = useState<number>(6);
  const [targetRambahanAdmin, setTargetRambahanAdmin] = useState<number | "ALL" | null>(null);

  // In-session modifications: rambahanNumber -> array of arrow values
  const [modifiedRambahans, setModifiedRambahans] = useState<Record<number, string[]>>({});

  // Active arrow inputs for the currently focused rambahan
  const [arrowInputs, setArrowInputs] = useState<string[]>(new Array(6).fill(""));
  const [activeIndex, setActiveIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");

  // Direct Participant Search Mode (Koreksi Tanpa Antrean)
  const [participantSearchInput, setParticipantSearchInput] = useState("");
  const [participantSearchResults, setParticipantSearchResults] = useState<any[]>([]);
  const [isSearchingParticipants, setIsSearchingParticipants] = useState(false);
  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  // Global History Modal State
  const [showHistory, setShowHistory] = useState(false);
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [isHistoryLoading, setIsHistoryLoading] = useState(false);
  const [expandedHistory, setExpandedHistory] = useState<Set<number>>(new Set());
  const [searchQuery, setSearchQuery] = useState("");

  // Socket state
  const [socket, setSocket] = useState<Socket | null>(null);
  const [activeLocks, setActiveLocks] = useState<Record<string, string>>({});

  // Mouse wheel zoom
  useEffect(() => {
    const container = imageContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const zoomDelta = e.deltaY < 0 ? 0.2 : -0.2;
      setZoomLevel((prev) => {
        return Math.min(5, Math.max(0.5, Math.round((prev + zoomDelta) * 10) / 10));
      });
    };

    container.addEventListener("wheel", handleWheel, { passive: false });
    return () => {
      container.removeEventListener("wheel", handleWheel);
    };
  }, [selectedItem]);

  // Click-and-drag pan handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX - panPosition.x,
      y: e.clientY - panPosition.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    setPanPosition({
      x: e.clientX - dragStartRef.current.x,
      y: e.clientY - dragStartRef.current.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      try {
        (e.currentTarget as HTMLDivElement).releasePointerCapture(e.pointerId);
      } catch (_) {}
      setIsDragging(false);
    }
  };

  const toggleHistory = (idx: number) => {
    setExpandedHistory((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const loadHistory = async () => {
    setShowHistory(true);
    setIsHistoryLoading(true);
    try {
      const pin = sessionStorage.getItem("panitia_pin") || "";
      const res = await fetch(`/api/runner-history?pin=${pin}`);
      const data = await res.json();
      if (data.success) {
        setHistoryData(data.data);
      } else {
        toast.error("Gagal memuat history");
      }
    } catch (e) {
      toast.error("Gagal memuat history");
    } finally {
      setIsHistoryLoading(false);
    }
  };

  const getQueueItemKey = (item: any): string => {
    if (!item) return "";
    if (item.queueId) return String(item.queueId);
    if (item.id) return String(item.id);
    return `${item["ID Peserta"] || ""}_${item["Tahapan"] || ""}_${item.rowIndex || ""}`;
  };

  // Check login on mount
  useEffect(() => {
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: storedPin, role: "data-entry" }),
      }).then((res) => {
        if (res.ok) {
          setIsAuthenticated(true);
          fetchQueue(storedPin);
        } else {
          sessionStorage.removeItem("panitia_pin");
          sessionStorage.removeItem("panitia_nama");
        }
      });
    }
  }, []);

  // Socket connection & listeners
  useEffect(() => {
    if (!isAuthenticated) return;

    const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.on("force_logout", () => {
      sessionStorage.removeItem("panitia_pin");
      sessionStorage.removeItem("panitia_nama");
      sessionStorage.removeItem("panitia_login_time");
      alert("Anda telah dikeluarkan (Logout) secara paksa oleh Admin dari pusat pengendali.");
      window.location.reload();
    });

    newSocket.on("sync_locks", (locks) => {
      setActiveLocks(locks);
    });

    newSocket.on("item_locked", ({ queueId, panitiaName }) => {
      setActiveLocks((prev) => ({ ...prev, [queueId]: panitiaName }));
    });

    newSocket.on("item_unlocked", ({ queueId }) => {
      setActiveLocks((prev) => {
        const newLocks = { ...prev };
        delete newLocks[queueId];
        return newLocks;
      });
    });

    newSocket.on("lock_denied", ({ queueId }) => {
      toast.error("Gagal mengunci! Antrean sudah diambil panitia lain.");
      setSelectedItem((prev: any) => {
        if (prev && getQueueItemKey(prev) === queueId) {
          return null; // Force close modal if denied
        }
        return prev;
      });
      fetchQueue(sessionStorage.getItem("panitia_pin") || ""); // Refresh to see who took it
    });

    newSocket.on("item_completed", (data) => {
      const { queueId, uniqueKey } = data;
      const targetKey = uniqueKey || queueId;

      setActiveLocks((prev) => {
        const newLocks = { ...prev };
        if (queueId) delete newLocks[queueId];
        if (uniqueKey) delete newLocks[uniqueKey];
        return newLocks;
      });

      if (targetKey) {
        deletedRowsRef.current.add(targetKey);
      }

      setQueue((prevQueue) => prevQueue.filter((q) => getQueueItemKey(q) !== targetKey));
    });

    const handleQueueChange = () => {
      fetchQueue(undefined, true);
    };

    newSocket.on("queue_added", handleQueueChange);
    newSocket.on("new_queue_item", handleQueueChange);
    newSocket.on("queue_updated", handleQueueChange);
    newSocket.on("livescore_updated", handleQueueChange);

    return () => {
      newSocket.disconnect();
    };
  }, [isAuthenticated]);

  // Tabrakan antrean
  useEffect(() => {
    if (selectedItem && !isSubmitting && !selectedItem.isDirectCorrection) {
      const selectedKey = getQueueItemKey(selectedItem);
      const stillInQueue = queue.find((q) => getQueueItemKey(q) === selectedKey);
      if (!stillInQueue) {
        setSelectedItem(null);
        setSubmitMessage("Data ini baru saja diselesaikan oleh panitia lain. Silakan pilih antrean berikutnya.");
      }
    }
  }, [queue, selectedItem, isSubmitting]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError("");
    setIsLoggingIn(true);
    try {
      const res = await fetch("/api/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: inputPin, role: "data-entry" }),
      });

      let data;
      try {
        data = await res.json();
      } catch (e) {
        throw new Error("Invalid server response");
      }

      if (res.ok && data.success) {
        sessionStorage.setItem("panitia_pin", inputPin);
        sessionStorage.setItem("panitia_login_time", Date.now().toString());
        if (data.nama) sessionStorage.setItem("panitia_nama", data.nama);

        setIsAuthenticated(true);
        setPinError("");
        fetchQueue(inputPin);
      } else {
        setPinError(data.message || "PIN salah");
        setInputPin("");
      }
    } catch (err) {
      console.error("Gagal koneksi server", err);
      setPinError("Gagal terhubung ke server");
    } finally {
      setIsLoggingIn(false);
    }
  };

  const fetchQueue = async (pin?: string, silent = false) => {
    if (!silent) setLoading(true);
    const currentPin = pin || sessionStorage.getItem("panitia_pin");
    try {
      const res = await fetch(`/api/get-score-queue?pin=${currentPin}&_t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          const filteredData = data.data.filter((item: any) => {
            const key = getQueueItemKey(item);
            return !deletedRowsRef.current.has(key);
          });
          setQueue(filteredData);

          // 🚀 Sinkronisasi Instan jika item yang sedang aktif di-supersede oleh runner (retake / rambahan baru)
          setSelectedItem((currentSelected: any) => {
            if (!currentSelected) return null;
            const currentKey = getQueueItemKey(currentSelected);
            const currentPartId = currentSelected["ID Peserta"] || currentSelected.uniqueId || currentSelected.participantId;

            const updatedItem = filteredData.find((item: any) => {
              const itemPartId = item["ID Peserta"] || item.uniqueId || item.participantId;
              return getQueueItemKey(item) === currentKey || (currentPartId && itemPartId === currentPartId);
            });

            if (updatedItem) {
              const oldPhoto = currentSelected["URL Foto"] || currentSelected.photoUrl;
              const newPhoto = updatedItem["URL Foto"] || updatedItem.photoUrl;
              const oldTahapan = currentSelected["Tahapan"] || currentSelected.tahapan;
              const newTahapan = updatedItem["Tahapan"] || updatedItem.tahapan;

              if (oldPhoto !== newPhoto || oldTahapan !== newTahapan) {
                toast.info(
                  `Scorecard terbaru diterima untuk ${updatedItem["Nama Peserta"] || updatedItem["ID Peserta"]}! Foto diperbarui otomatis.`
                );
                return {
                  ...currentSelected,
                  ...updatedItem,
                };
              }
            }
            return currentSelected;
          });
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Reset loading & error status saat foto kartu skor berganti
  useEffect(() => {
    if (selectedItem?.["URL Foto"]) {
      setImgLoading(true);
      setImgError(false);
    }
  }, [selectedItem?.["URL Foto"]]);

  // Suara & TTS saat item dipilih
  useEffect(() => {
    if (selectedItem) {
      playBeep("click");
      const nameToSpeak = selectedItem["Nama Peserta"] || selectedItem["ID Peserta"];
      if (nameToSpeak) speakName(nameToSpeak);
    }
  }, [getQueueItemKey(selectedItem)]);

  // Memuat seluruh skor rambahan peserta
  const loadParticipantScores = async (
    idPeserta: string,
    kategori: string,
    tahapan: string,
    targetRambahan?: number | "ALL" | null,
    queueArrowCount?: number | null
  ) => {
    setIsLoadingScores(true);
    try {
      const pin = sessionStorage.getItem("panitia_pin") || "";
      let eventSlug: string | null = null;
      if (typeof window !== "undefined") {
        const hostname = window.location.hostname;
        const parts = hostname.split(".");
        if (parts.length > 2 && parts[0] !== "www" && parts[0] !== "admin" && parts[0] !== "api") {
          eventSlug = parts[0];
        }
      }
      const eventQuery = eventSlug ? `&eventSlug=${encodeURIComponent(eventSlug)}` : "";
      const res = await fetch(
        `/api/participant-scores?idPeserta=${encodeURIComponent(idPeserta)}&kategori=${encodeURIComponent(
          kategori
        )}&tahapan=${encodeURIComponent(tahapan)}&pin=${pin}${eventQuery}`
      );
      const data = await res.json();

      if (data.success) {
        const detectedTf = normalizeTargetFace(
          data.targetFaceType ||
          data.category?.targetFaceType ||
          data.category?.target_face_type ||
          kategori
        );
        setTargetFaceType(detectedTf);

        const fetchedRambahans: RambahanRecord[] = data.rambahans || [];
        setParticipantScores(fetchedRambahans);

        const totalR = data.numRambahan || 6;
        // Prioritas jumlah panah: Hasil scan QR fisik dari antrean jika ada, atau konfigurasi dinamis kategori dari database
        const totalA = (queueArrowCount && queueArrowCount > 0) ? queueArrowCount : (data.numArrows || 6);
        setNumRambahans(totalR);
        setNumArrows(totalA);

        // Smart Auto-Focus:
        let focusNum = 1;
        if (targetRambahan === "ALL") {
          focusNum = 1; // Mulai dari R1 untuk full scorecard review
        } else if (targetRambahan && typeof targetRambahan === "number" && targetRambahan > 0 && targetRambahan <= totalR) {
          focusNum = targetRambahan; // Prioritas target koreksi admin runner
        } else if (data.firstUnfilledRambahan && data.firstUnfilledRambahan <= totalR) {
          focusNum = data.firstUnfilledRambahan; // Rambahan kosong pertama
        } else {
          focusNum = totalR; // Jika sudah penuh semua, buka rambahan terakhir
        }

        setActiveRambahan(focusNum);

        // Inisialisasi kotak panah untuk rambahan yang difokuskan:
        // Prioritaskan draft lokal jika ada
        const draft = idPeserta ? loadDraft(idPeserta, focusNum) : null;
        const targetRec = fetchedRambahans.find((r) => r.rambahan === focusNum);

        if (draft && draft.some((v) => v && v.trim() !== "")) {
          const filled = [...draft];
          while (filled.length < totalA) filled.push("");
          setArrowInputs(filled.slice(0, totalA));
          setModifiedRambahans({ [focusNum]: filled.slice(0, totalA) });
          toast.info(`Draft lokal Rambahan ${focusNum} dipulihkan.`);
        } else if (targetRec && targetRec.isFilled && targetRec.scores.length > 0) {
          const filled = [...targetRec.scores];
          while (filled.length < totalA) filled.push("");
          setArrowInputs(filled.slice(0, totalA));
          setModifiedRambahans({});
        } else {
          setArrowInputs(new Array(totalA).fill(""));
          setModifiedRambahans({});
        }

        setActiveIndex(0);
      }
    } catch (err) {
      console.error("Gagal memuat rincian skor rambahan:", err);
    } finally {
      setIsLoadingScores(false);
    }
  };

  const selectItem = (item: any) => {
    const itemKey = getQueueItemKey(item);
    if (!item.isDirectCorrection && activeLocks[itemKey]) {
      toast.error(`Antrean ini sedang dikerjakan oleh ${activeLocks[itemKey]}`);
      return;
    }

    if (selectedItem && socket && !selectedItem.isDirectCorrection) {
      socket.emit("unlock_item", {
        queueId: getQueueItemKey(selectedItem),
        panitiaName: sessionStorage.getItem("panitia_nama"),
      });
    }

    // Tentukan target face aktif
    const rawTf = item.targetFaceType || item["Target Face"] || item.target_face_type;
    const detectedTf = normalizeTargetFace(rawTf || item["Kategori"] || item.kategori);
    setTargetFaceType(detectedTf);

    setSelectedItem(item);
    setZoomLevel(1);
    setRotation(0);
    setPanPosition({ x: 0, y: 0 });
    setImgLoading(true);
    setImgError(false);
    setSubmitMessage("");
    setSubmitError(null);
    setIsSubmitting(false);

    // Deteksi target rambahan dari runner admin jika ada
    const runnerNameLower = (item["Runner"] || "").toLowerCase();
    const isRunnerAdmin =
      item["IsRunnerAdmin"] ||
      item.isRunnerAdmin ||
      runnerNameLower.includes("admin") ||
      runnerNameLower.includes("koreksi");

    let targetR: number | "ALL" | null = null;
    const tahapanStr = String(item["Tahapan"] || "");
    const isCheckAll =
      item.targetRambahan === "ALL" ||
      item["TargetRambahan"] === "ALL" ||
      tahapanStr.toLowerCase().includes("cek semua") ||
      tahapanStr.toLowerCase().includes("periksa semua");

    if (isCheckAll) {
      targetR = "ALL";
    } else if (item.targetRambahan && !isNaN(Number(item.targetRambahan))) {
      targetR = Number(item.targetRambahan);
    } else if (item["TargetRambahan"] && !isNaN(Number(item["TargetRambahan"]))) {
      targetR = Number(item["TargetRambahan"]);
    } else if (isRunnerAdmin) {
      const match =
        tahapanStr.match(/rambahan\s*(\d+)/i) ||
        tahapanStr.match(/R(\d+)/i);
      if (match) targetR = parseInt(match[1], 10);
    }
    setTargetRambahanAdmin(targetR);

    // Kunci antrean via socket
    if (socket && !item.isDirectCorrection) {
      socket.emit("lock_item", {
        queueId: itemKey,
        panitiaName: sessionStorage.getItem("panitia_nama") || "Panitia",
      });
    }

    // Deteksi jumlah panah fisik dari QR code / antrean
    const rawArrowCount = item["Arrow"] || item.arrowCount || item["Arrow Count"] || item["Jumlah Panah"];
    let queueArrow: number | null = null;
    if (rawArrowCount && !isNaN(Number(rawArrowCount)) && Number(rawArrowCount) > 0) {
      queueArrow = Number(rawArrowCount);
    }

    // Ambil matriks seluruh rambahan dari server
    loadParticipantScores(
      item["ID Peserta"] || item.idPeserta || item.uniqueId,
      item["Kategori"] || item.kategori,
      item["Tahapan"] || "KUALIFIKASI",
      targetR,
      queueArrow
    );
  };

  // Berpindah antar rambahan
  const switchActiveRambahan = (targetRambahanNum: number) => {
    if (targetRambahanNum === activeRambahan) return;

    const participantId = selectedItem?.["ID Peserta"] || selectedItem?.idPeserta || selectedItem?.uniqueId || "";

    // Simpan data rambahan yang sedang aktif jika ada isinya
    const hasInput = arrowInputs.some((v) => v && v.trim() !== "");
    const updatedModified = { ...modifiedRambahans };
    if (hasInput) {
      updatedModified[activeRambahan] = [...arrowInputs];
      setModifiedRambahans(updatedModified);
      if (participantId) saveDraft(participantId, activeRambahan, arrowInputs);
    }

    setActiveRambahan(targetRambahanNum);

    // Muat data untuk rambahan tujuan:
    // 1. Cek in-session modified
    if (updatedModified[targetRambahanNum]) {
      setArrowInputs([...updatedModified[targetRambahanNum]]);
    } else {
      // 2. Cek local storage draft
      const draft = participantId ? loadDraft(participantId, targetRambahanNum) : null;
      if (draft && draft.some((v) => v && v.trim() !== "")) {
        const inputs = [...draft];
        while (inputs.length < numArrows) inputs.push("");
        setArrowInputs(inputs.slice(0, numArrows));
        setModifiedRambahans((prev) => ({ ...prev, [targetRambahanNum]: inputs.slice(0, numArrows) }));
        toast.info(`Draft lokal Rambahan ${targetRambahanNum} dipulihkan.`);
      } else {
        // 3. Cek server data
        const existing = participantScores.find((r) => r.rambahan === targetRambahanNum);
        if (existing && existing.isFilled && existing.scores.length > 0) {
          const inputs = [...existing.scores];
          while (inputs.length < numArrows) inputs.push("");
          setArrowInputs(inputs.slice(0, numArrows));
        } else {
          setArrowInputs(new Array(numArrows).fill(""));
        }
      }
    }

    setActiveIndex(0);
    playBeep("click");
  };

  // Keypad & Input Handler
  const handleKeypad = (key: string) => {
    setSubmitError(null);
    const participantId = selectedItem?.["ID Peserta"] || selectedItem?.idPeserta || selectedItem?.uniqueId || "";

    if (key === "CLR") {
      const cleared = new Array(arrowInputs.length).fill("");
      setArrowInputs(cleared);
      setActiveIndex(0);
      setModifiedRambahans((prev) => ({ ...prev, [activeRambahan]: cleared }));
      if (participantId) saveDraft(participantId, activeRambahan, cleared);
      return;
    }

    if (key === "DEL") {
      const newInputs = [...arrowInputs];
      if (newInputs[activeIndex] !== "") {
        newInputs[activeIndex] = "";
        setArrowInputs(newInputs);
        setModifiedRambahans((prev) => ({ ...prev, [activeRambahan]: newInputs }));
        if (participantId) saveDraft(participantId, activeRambahan, newInputs);
      } else if (activeIndex > 0) {
        newInputs[activeIndex - 1] = "";
        setArrowInputs(newInputs);
        setModifiedRambahans((prev) => ({ ...prev, [activeRambahan]: newInputs }));
        setActiveIndex(activeIndex - 1);
        if (participantId) saveDraft(participantId, activeRambahan, newInputs);
      }
      return;
    }

    const newInputs = [...arrowInputs];
    newInputs[activeIndex] = key;
    setArrowInputs(newInputs);
    setModifiedRambahans((prev) => ({ ...prev, [activeRambahan]: newInputs }));
    if (participantId) saveDraft(participantId, activeRambahan, newInputs);

    // Auto-advance ke kotak anak panah berikutnya
    if (activeIndex < arrowInputs.length - 1) {
      setActiveIndex(activeIndex + 1);
    }
  };

  // Keyboard fisik listener untuk input super cepat
  useEffect(() => {
    if (!selectedItem) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Abaikan jika user sedang mengetik di input box biasa (search, pin, dll)
      const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (targetTag === "input" || targetTag === "textarea") return;

      const key = e.key;

      if (key === "Backspace" || key === "Delete") {
        e.preventDefault();
        handleKeypad("DEL");
        return;
      }

      if (key === "ArrowLeft") {
        e.preventDefault();
        if (activeIndex > 0) setActiveIndex(activeIndex - 1);
        return;
      }

      if (key === "ArrowRight") {
        e.preventDefault();
        if (activeIndex < arrowInputs.length - 1) setActiveIndex(activeIndex + 1);
        return;
      }

      // Shortcut khusus Mega Mendung: jika ketik "0" setelah "1", jadikan "10"
      if (targetFaceType === "MEGA_MENDUNG" && key === "0") {
        if (activeIndex > 0 && arrowInputs[activeIndex - 1] === "1") {
          e.preventDefault();
          const newInputs = [...arrowInputs];
          newInputs[activeIndex - 1] = "10";
          setArrowInputs(newInputs);
          setModifiedRambahans((prev) => ({ ...prev, [activeRambahan]: newInputs }));
          const participantId = selectedItem?.["ID Peserta"] || selectedItem?.idPeserta || selectedItem?.uniqueId || "";
          if (participantId) saveDraft(participantId, activeRambahan, newInputs);
          return;
        }
      }

      // Verifikasi tombol yang diizinkan untuk sasaran saat ini
      if (!isKeyAllowed(key, targetFaceType)) return;

      if (key === "+" || key.toLowerCase() === "x") {
        e.preventDefault();
        handleKeypad("+");
      } else if (key.toLowerCase() === "m" || key === "0") {
        e.preventDefault();
        handleKeypad("M");
      } else {
        e.preventDefault();
        handleKeypad(key);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedItem, activeIndex, arrowInputs, activeRambahan, modifiedRambahans, targetFaceType]);

  // Kalkulasi display tiap rambahan
  const getRambahanDisplay = (rNum: number) => {
    const isCurrentlyActive = activeRambahan === rNum;
    const currentModified = isCurrentlyActive ? arrowInputs : modifiedRambahans[rNum];

    if (currentModified && currentModified.some((v) => v.trim() !== "")) {
      const calc = calculateLocalScores(currentModified);
      return {
        scores: currentModified,
        total: calc.total,
        jmlPlus: calc.jmlPlus,
        jml6: calc.jml6,
        jml5: calc.jml5,
        isModified: true,
        hasScores: true,
      };
    }

    const existing = participantScores.find((r) => r.rambahan === rNum);
    if (existing && existing.isFilled) {
      return {
        scores: existing.scores,
        total: existing.total,
        jmlPlus: existing.jmlPlus,
        jml6: existing.jml6,
        jml5: existing.jml5,
        isModified: false,
        hasScores: true,
      };
    }

    return {
      scores: [],
      total: 0,
      jmlPlus: 0,
      jml6: 0,
      jml5: 0,
      isModified: false,
      hasScores: false,
    };
  };

  // Total kumulatif seluruh rambahan yang terisi
  const cumulativeScore = useMemo(() => {
    let sum = 0;
    for (let r = 1; r <= numRambahans; r++) {
      const disp = getRambahanDisplay(r);
      sum += disp.total;
    }
    return sum;
  }, [participantScores, modifiedRambahans, arrowInputs, activeRambahan, numRambahans]);

  // Pencarian peserta langsung (Mode Koreksi Mandiri)
  const handleSearchParticipantChange = (text: string) => {
    setParticipantSearchInput(text);
    if (searchDebounceRef.current) clearTimeout(searchDebounceRef.current);

    if (text.trim().length < 2) {
      setParticipantSearchResults([]);
      setIsSearchingParticipants(false);
      return;
    }

    setIsSearchingParticipants(true);
    searchDebounceRef.current = setTimeout(async () => {
      try {
        const pin = sessionStorage.getItem("panitia_pin") || "";
        const res = await fetch(`/api/search-participants?q=${encodeURIComponent(text.trim())}&pin=${pin}`);
        const data = await res.json();
        if (data.success) {
          setParticipantSearchResults(data.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setIsSearchingParticipants(false);
      }
    }, 250);
  };

  const selectDirectParticipant = (p: any) => {
    setParticipantSearchInput("");
    setParticipantSearchResults([]);

    const virtualItem = {
      "ID Peserta": p.uniqueId,
      "Nama Peserta": p.name,
      "Kategori": p.kategoriSlug,
      "Tahapan": "KUALIFIKASI",
      "URL Foto": "",
      isDirectCorrection: true,
    };

    selectItem(virtualItem);
    toast.info(`Membuka scorecard peserta: ${p.name}`);
  };

  // Melepas antrean jika foto buram / tidak terbaca (Skor database tetap aman 100%)
  const handleSkipUnclearPhoto = async () => {
    if (!selectedItem) return;

    const confirmSkip = window.confirm(
      `Apakah Anda yakin foto lembar skor "${selectedItem["Nama Peserta"]}" buram atau tidak terbaca?\n\nAntrean ini akan dilepas tanpa mengubah skor yang sudah ada di database.`
    );
    if (!confirmSkip) return;

    setIsSubmitting(true);
    const submittedItem = selectedItem;
    const itemKey = getQueueItemKey(submittedItem);
    const panitiaName = sessionStorage.getItem("panitia_nama") || "Panitia";
    const pin = sessionStorage.getItem("panitia_pin") || "";

    try {
      const res = await fetch("/api/skip-queue", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          queueId: submittedItem.queueId || submittedItem.id || "",
          dataEntryName: panitiaName,
          reason: "Foto Buram / Tidak Terbaca",
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        playBeep("success");
        toast.info("Antrean dilepas (Foto buram/tidak terbaca). Nilai database tetap aman.");

        if (socket && submittedItem.queueId) {
          socket.emit("queue_completed", {
            queueId: itemKey,
            panitiaName,
            uniqueKey: itemKey,
            kategori: submittedItem["Kategori"],
            reason: "BLUR",
          });
        }

        deletedRowsRef.current.add(itemKey);
        setQueue((prevQueue) => prevQueue.filter((q) => getQueueItemKey(q) !== itemKey));

        // Auto-advance ke item berikutnya
        let nextItemToSelect: any = null;
        const currentIndex = queue.findIndex((q) => getQueueItemKey(q) === itemKey);
        if (currentIndex !== -1 && currentIndex + 1 < queue.length) {
          for (let i = currentIndex + 1; i < queue.length; i++) {
            const nextKey = getQueueItemKey(queue[i]);
            if (!activeLocks[nextKey]) {
              nextItemToSelect = queue[i];
              break;
            }
          }
        }

        setTimeout(() => {
          setSelectedItem((currentSelected: any) => {
            if (!currentSelected || getQueueItemKey(currentSelected) === itemKey) {
              setModifiedRambahans({});
              setParticipantScores([]);
              setIsSubmitting(false);

              if (nextItemToSelect) {
                selectItem(nextItemToSelect);
                return nextItemToSelect;
              }
              return null;
            }
            return currentSelected;
          });
        }, 200);
      } else {
        toast.error(data.message || "Gagal melepas antrean");
        setIsSubmitting(false);
      }
    } catch (err: any) {
      toast.error("Gagal melepas antrean: " + err.message);
      setIsSubmitting(false);
    }
  };

  // Simpan nilai (Mendukung multi-rambahan batch & Anti-Data-Loss)
  const submitScore = async () => {
    if (!selectedItem) return;

    // Pastikan rambahan yang sedang aktif tersimpan ke modified
    const currentModified = { ...modifiedRambahans };
    if (arrowInputs.some((v) => v && v.trim() !== "")) {
      currentModified[activeRambahan] = [...arrowInputs];
    }

    const rambahansPayload: { rambahan: number; scores: string[] }[] = [];
    for (const [rNumStr, scores] of Object.entries(currentModified)) {
      const rNum = parseInt(rNumStr, 10);
      const validScores = scores.map((s) => s.trim()).filter((s) => s !== "");
      if (validScores.length > 0) {
        rambahansPayload.push({
          rambahan: rNum,
          scores: validScores,
        });
      }
    }

    if (rambahansPayload.length === 0) {
      toast.error("Belum ada angka baru yang diisi! Jika foto buram atau tidak terbaca, gunakan tombol '📷 Foto Buram / Lewati'.");
      return;
    }

    setIsSubmitting(true);
    setSubmitMessage("");
    setSubmitError(null);

    const submittedItem = selectedItem;
    const itemKey = getQueueItemKey(submittedItem);
    const panitiaName = sessionStorage.getItem("panitia_nama") || "Panitia";
    const pin = sessionStorage.getItem("panitia_pin") || "";
    const rawTahapan = submittedItem["Tahapan"] || "";
    const isAduan = rawTahapan.toUpperCase().includes("ADUAN");
    const isElim = rawTahapan.toUpperCase().includes("ELIM");
    const tahap = isAduan ? rawTahapan : isElim ? "ELIMINASI" : "KUALIFIKASI";
    const participantId = submittedItem["ID Peserta"] || submittedItem.idPeserta || submittedItem.uniqueId || "";

    try {
      const res = await fetch("/api/input-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pin,
          queueId: submittedItem.queueId || submittedItem.id || "",
          dataEntryName: panitiaName,
          queueRowIndex: submittedItem.rowIndex,
          idPeserta: participantId,
          kategori: submittedItem["Kategori"],
          tahapan: tahap,
          rambahans: rambahansPayload,
          photoUrl: submittedItem["URL Foto"],
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok || !data.success) {
        playBeep("error");
        const errMsg = data.message || "Gagal menyimpan skor ke server. Periksa PIN atau koneksi Anda.";
        setSubmitError(errMsg);
        toast.error(errMsg);
        setIsSubmitting(false);
        // PENTING (Anti-Data-Loss): DILARANG reset form / unselect / pop queue jika request gagal!
        return;
      }

      // Berhasil disimpan
      playBeep("success");
      setSubmitMessage(`Berhasil simpan skor ${rambahansPayload.length} rambahan!`);
      toast.success(`Berhasil simpan skor ${rambahansPayload.length} rambahan!`);

      // Bersihkan draft lokal karena skor telah tersimpan definitif di database
      clearDraftsForParticipant(participantId, numRambahans);

      if (socket && submittedItem.queueId) {
        socket.emit("queue_completed", {
          queueId: itemKey,
          panitiaName,
          uniqueKey: itemKey,
          kategori: submittedItem["Kategori"],
        });
      }

      deletedRowsRef.current.add(itemKey);
      setQueue((prevQueue) => prevQueue.filter((q) => getQueueItemKey(q) !== itemKey));

      // Cari item selanjutnya dalam antrean
      let nextItemToSelect: any = null;
      const currentIndex = queue.findIndex((q) => getQueueItemKey(q) === itemKey);
      if (currentIndex !== -1 && currentIndex + 1 < queue.length) {
        for (let i = currentIndex + 1; i < queue.length; i++) {
          const nextKey = getQueueItemKey(queue[i]);
          if (!activeLocks[nextKey]) {
            nextItemToSelect = queue[i];
            break;
          }
        }
      }

      // Auto-advance ke peserta berikutnya
      setTimeout(() => {
        setSelectedItem((currentSelected: any) => {
          if (!currentSelected || getQueueItemKey(currentSelected) === itemKey) {
            setModifiedRambahans({});
            setParticipantScores([]);
            setIsSubmitting(false);

            if (nextItemToSelect) {
              selectItem(nextItemToSelect);
              return nextItemToSelect;
            }
            return null;
          }
          setIsSubmitting(false);
          return currentSelected;
        });
      }, 250);
    } catch (err: any) {
      playBeep("error");
      const errMsg = `Kesalahan jaringan: ${err.message || "Koneksi terputus"}. Skor belum tersimpan ke server.`;
      setSubmitError(errMsg);
      toast.error(errMsg);
      setIsSubmitting(false);
      // PENTING (Anti-Data-Loss): Nilai tetap utuh di layar operator untuk dicoba simpan ulang
    }
  };


  // Tampilan Login jika belum autentikasi
  if (!isAuthenticated) {
    return (
      <DataEntryLoginModal
        inputPin={inputPin}
        setInputPin={setInputPin}
        pinError={pinError}
        isLoggingIn={isLoggingIn}
        onLogin={handleLogin}
      />
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col md:flex-row text-white relative">
      <DataEntryHistoryModal
        showHistory={showHistory}
        onClose={() => setShowHistory(false)}
        historyData={historyData}
        isHistoryLoading={isHistoryLoading}
      />

      <ParticipantQueueSidebar
        queue={queue}
        loading={loading}
        selectedItem={selectedItem}
        activeLocks={activeLocks}
        participantSearchInput={participantSearchInput}
        participantSearchResults={participantSearchResults}
        onSearchParticipantChange={handleSearchParticipantChange}
        onClearSearch={() => {
          setParticipantSearchInput("");
          setParticipantSearchResults([]);
        }}
        onSelectDirectParticipant={selectDirectParticipant}
        onSelectItem={selectItem}
        onRefreshQueue={() => fetchQueue()}
        onLoadHistory={loadHistory}
        getQueueItemKey={getQueueItemKey}
      />

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
        {selectedItem ? (
          <>
            <ScorecardViewer
              selectedItem={selectedItem}
              zoomLevel={zoomLevel}
              setZoomLevel={setZoomLevel}
              rotation={rotation}
              setRotation={setRotation}
              panPosition={panPosition}
              setPanPosition={setPanPosition}
              isDragging={isDragging}
              imgLoading={imgLoading}
              setImgLoading={setImgLoading}
              imgError={imgError}
              setImgError={setImgError}
              targetRambahanAdmin={targetRambahanAdmin}
              imageContainerRef={imageContainerRef}
              handlePointerDown={handlePointerDown}
              handlePointerMove={handlePointerMove}
              handlePointerUp={handlePointerUp}
            />

            <RambahanScoreTable
              selectedItem={selectedItem}
              targetFaceType={targetFaceType}
              numArrows={numArrows}
              numRambahans={numRambahans}
              isLoadingScores={isLoadingScores}
              cumulativeScore={cumulativeScore}
              activeRambahan={activeRambahan}
              targetRambahanAdmin={targetRambahanAdmin}
              modifiedRambahans={modifiedRambahans}
              arrowInputs={arrowInputs}
              activeIndex={activeIndex}
              setActiveIndex={setActiveIndex}
              switchActiveRambahan={switchActiveRambahan}
              getRambahanDisplay={getRambahanDisplay}
              handleKeypad={handleKeypad}
              submitError={submitError}
              submitMessage={submitMessage}
              isSubmitting={isSubmitting}
              submitScore={submitScore}
              handleSkipUnclearPhoto={handleSkipUnclearPhoto}
            />
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-600 p-8 text-center">
            <svg className="w-24 h-24 mb-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
            </svg>
            <h2 className="text-2xl font-bold text-gray-500 mb-2">Pilih Antrean Skor</h2>
            <p className="text-gray-500 max-w-sm">
              Silakan pilih salah satu antrean di panel kiri atau cari nama peserta untuk mulai menginput atau mengoreksi skor.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
