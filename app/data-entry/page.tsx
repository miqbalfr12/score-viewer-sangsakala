"use client";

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
      <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
        <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
          <div className="mb-6 flex justify-center">
            <div className="w-20 h-20 bg-blue-900/50 rounded-full flex items-center justify-center border-4 border-blue-600">
              <svg className="w-10 h-10 text-blue-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
              </svg>
            </div>
          </div>
          <h2 className="text-2xl font-bold mb-2 text-white">Login Data-Entry</h2>
          <p className="text-gray-400 text-sm mb-6">
            Masukkan PIN Petugas Data-Entry untuk mengakses antrean skor lapangan.
          </p>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <input
                type="password"
                maxLength={6}
                value={inputPin}
                onChange={(e) => setInputPin(e.target.value)}
                placeholder="Masukkan 6 Digit PIN"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 text-center text-2xl tracking-widest text-white focus:outline-none focus:border-blue-500"
                autoFocus
              />
            </div>
            {pinError && <p className="text-red-400 text-sm">{pinError}</p>}
            <button
              type="submit"
              disabled={isLoggingIn}
              className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg shadow hover:bg-blue-700 disabled:opacity-50 transition-colors">
              {isLoggingIn ? "Memverifikasi..." : "Masuk Sistem"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col md:flex-row text-white relative">
      {/* Modal History */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
          <div className="bg-gray-800 w-full max-w-2xl rounded-xl border border-gray-700 flex flex-col max-h-[80vh]">
            <div className="p-4 border-b border-gray-700">
              <div className="flex justify-between items-center mb-3">
                <h2 className="text-white font-bold text-lg">History Input Skor</h2>
                <button onClick={() => setShowHistory(false)} className="text-gray-400 hover:text-white">
                  ✕
                </button>
              </div>
              <input
                type="text"
                placeholder="Cari berdasarkan Nama atau ID Peserta..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="p-4 overflow-y-auto flex-1">
              {isHistoryLoading ? (
                <div className="text-center text-gray-500 py-8 animate-pulse">Memuat data history...</div>
              ) : historyData.length === 0 ? (
                <div className="text-center text-gray-500 py-8">Belum ada history scan.</div>
              ) : (
                <div className="space-y-3">
                  {historyData
                    .filter((item) => {
                      if (!searchQuery) return true;
                      const q = searchQuery.toLowerCase();
                      return (
                        (item["Nama Peserta"] || "").toLowerCase().includes(q) ||
                        (item["ID Peserta"] || "").toLowerCase().includes(q)
                      );
                    })
                    .map((item, idx) => (
                      <div key={idx} className="bg-gray-900/50 p-3 rounded-lg border border-gray-700 text-sm">
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="font-bold text-white block">{item["Nama Peserta"] || "-"}</span>
                            <span className="text-gray-400 text-xs font-mono">{item["ID Peserta"] || "-"}</span>
                          </div>
                          <div className="text-right text-xs">
                            <span className="text-blue-400 font-bold block">{item["Tahapan"]}</span>
                            <span className="text-gray-500">{item["Timestamp"]}</span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-gray-700/50 text-xs">
                          <div className="flex gap-2 flex-wrap">
                            <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                              🏃‍♂️ Runner: {item["Runner"] || "-"}
                            </span>
                            <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                              💻 DE: {item["Data-Entry"] || "-"}
                            </span>
                            <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                              {item["Kategori"] || "-"}
                            </span>
                          </div>
                          {item["URL Foto"] && (
                            <button
                              onClick={() => toggleHistory(idx)}
                              className="text-blue-400 font-medium hover:underline">
                              {expandedHistory.has(idx) ? "Tutup Detail" : "Detail"}
                            </button>
                          )}
                        </div>

                        {expandedHistory.has(idx) && (
                          <div className="mt-4 flex flex-col gap-4">
                            {item["URL Foto"] && (
                              <div className="border border-gray-700 rounded-lg overflow-hidden bg-black/50 aspect-[3/4] w-full max-w-sm mx-auto flex items-center justify-center">
                                <img
                                  src={item["URL Foto"]}
                                  alt="Foto Scorecard"
                                  className="w-full h-full object-contain"
                                />
                              </div>
                            )}

                            <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                              <h4 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
                                Hasil Input Data Entry
                              </h4>
                              {item["Status"] === "DONE" ? (
                                <div className="flex flex-col gap-3">
                                  {item["Skor"] && (
                                    <div className="bg-gray-900 rounded p-2 text-center border border-gray-700/50">
                                      <p className="text-gray-500 text-[10px] uppercase mb-1">Skor Anak Panah</p>
                                      <div className="flex gap-2 justify-center flex-wrap">
                                        {item["Skor"].split(",").map((s: string, i: number) => (
                                          <div key={i} className="flex flex-col items-center">
                                            <span className="text-[9px] text-gray-500">A{i + 1}</span>
                                            <span className="bg-gray-800 border border-gray-700 px-2 py-1 rounded text-white font-bold text-sm min-w-[30px]">
                                              {s.trim()}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                                    <div className="bg-gray-900 rounded p-2">
                                      <p className="text-gray-500 text-[10px] uppercase">Jml 5</p>
                                      <p className="text-white font-bold">{item["Jml 5"] || "-"}</p>
                                    </div>
                                    <div className="bg-gray-900 rounded p-2">
                                      <p className="text-gray-500 text-[10px] uppercase">Jml 6</p>
                                      <p className="text-white font-bold">{item["Jml 6"] || "-"}</p>
                                    </div>
                                    <div className="bg-gray-900 rounded p-2">
                                      <p className="text-gray-500 text-[10px] uppercase">Jml X/+</p>
                                      <p className="text-white font-bold">{item["Jml +"] || "-"}</p>
                                    </div>
                                    <div className="bg-blue-900/30 rounded p-2 border border-blue-800/50">
                                      <p className="text-blue-400 text-[10px] uppercase">Total</p>
                                      <p className="text-blue-400 font-bold">{item["Total Rambahan"] || "-"}</p>
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <div className="text-center text-gray-500 py-2 italic text-xs">
                                  Belum diinput oleh tim Data Entry
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sidebar / Queue List & Direct Search */}
      <div className="w-full md:w-1/3 lg:w-1/4 bg-gray-800 border-r border-gray-700 flex flex-col h-screen">
        <div className="p-3 bg-gray-900 flex justify-between items-center border-b border-gray-700">
          <h1 className="font-bold text-white text-base">Antrean Skor</h1>
          <div className="flex gap-1.5">
            <button
              onClick={loadHistory}
              className="text-xs bg-blue-600 px-2 py-1 rounded hover:bg-blue-700 text-white font-semibold transition-colors">
              History
            </button>
            <button
              onClick={() => fetchQueue()}
              className="text-xs bg-gray-700 px-2 py-1 rounded hover:bg-gray-600 text-gray-300 transition-colors">
              🔄 Refresh
            </button>
          </div>
        </div>

        {/* Pencarian Peserta Langsung (Mode Koreksi Mandiri Tanpa Antrean) */}
        <div className="p-2.5 bg-gray-950 border-b border-gray-700">
          <div className="relative">
            <input
              type="text"
              placeholder="🔍 Cari Peserta (Koreksi)..."
              value={participantSearchInput}
              onChange={(e) => handleSearchParticipantChange(e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
            />
            {participantSearchInput && (
              <button
                onClick={() => {
                  setParticipantSearchInput("");
                  setParticipantSearchResults([]);
                }}
                className="absolute right-2.5 top-1.5 text-gray-400 hover:text-white text-xs">
                ✕
              </button>
            )}
          </div>

          {/* Hasil Pencarian Pop-up */}
          {participantSearchResults.length > 0 && (
            <div className="mt-2 bg-gray-900 border border-blue-500/60 rounded-lg max-h-48 overflow-y-auto divide-y divide-gray-800 shadow-2xl z-30 relative">
              {participantSearchResults.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectDirectParticipant(p)}
                  className="w-full text-left p-2 hover:bg-blue-950/40 transition-colors flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-white block">{p.name}</span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {p.uniqueId} • {p.kontingen}
                    </span>
                  </div>
                  <span className="text-[10px] bg-blue-900/60 text-blue-300 font-semibold px-1.5 py-0.5 rounded border border-blue-700/50">
                    {formatKategori(p.kategoriSlug)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Daftar Antrean Foto Lapangan */}
        <div className="flex-1 overflow-y-auto p-2 space-y-2">
          {loading && <p className="text-center p-4 text-gray-500 text-xs">Memuat antrean...</p>}
          {!loading && queue.length === 0 && (
            <p className="text-center p-4 text-gray-500 text-xs">Tidak ada antrean pending.</p>
          )}
          {queue.map((item, idx) => {
            const qId = getQueueItemKey(item);
            const isLocked = activeLocks[qId] && activeLocks[qId] !== sessionStorage.getItem("panitia_nama");
            const isSelected = getQueueItemKey(selectedItem) === qId;
            const runnerNameLower = (item["Runner"] || "").toLowerCase();
            const isRunnerAdmin =
              item["IsRunnerAdmin"] ||
              item.isRunnerAdmin ||
              runnerNameLower.includes("admin") ||
              runnerNameLower.includes("koreksi");

            // Bersihkan teks rambahan yang membingungkan
            const rawTahap = item["Tahapan"] || "";
            const isAduan = rawTahap.toUpperCase().includes("ADUAN");
            const isElim = rawTahap.toUpperCase().includes("ELIM");
            let tahapLabel = "KUALIFIKASI";
            if (isAduan) {
              const matchRound = rawTahap.match(/aduan\s*-\s*([^-|]+)/i);
              tahapLabel = matchRound && matchRound[1] ? `ADUAN (${matchRound[1].trim()})` : "ADUAN";
            } else if (isElim) {
              tahapLabel = "ELIMINASI";
            }

            // Target koreksi jika ada
            const isCheckAll =
              item.targetRambahan === "ALL" ||
              item["TargetRambahan"] === "ALL" ||
              rawTahap.toLowerCase().includes("cek semua") ||
              rawTahap.toLowerCase().includes("periksa semua");
            const matchR = rawTahap.match(/rambahan\s*(\d+)/i) || rawTahap.match(/R(\d+)/i);
            const targetR = isCheckAll ? "ALL" : (item.targetRambahan || (matchR ? matchR[1] : null));

            return (
              <div
                key={qId || idx}
                onClick={() => selectItem(item)}
                className={`p-3 rounded-lg border transition-all relative ${
                  isRunnerAdmin
                    ? isSelected
                      ? "border-amber-400 bg-amber-950/80 ring-2 ring-amber-400/50 shadow-lg shadow-amber-950/50 cursor-pointer"
                      : "border-amber-500/80 bg-gradient-to-r from-amber-950/70 via-yellow-950/40 to-slate-900 shadow-md cursor-pointer hover:border-amber-400"
                    : isLocked
                    ? "border-red-900/50 bg-red-950/20 cursor-not-allowed opacity-60"
                    : isSelected
                    ? "border-blue-500 bg-blue-900/40 cursor-pointer"
                    : "border-gray-700 hover:bg-gray-700/50 cursor-pointer"
                }`}>
                {isRunnerAdmin && (
                  <div className="absolute -top-2 -left-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md border border-yellow-200 flex items-center gap-1 z-10 animate-bounce">
                    <span>📢 {targetR === "ALL" ? "REVISI FULL SCORECARD" : "KOREKSI RUNNER ADMIN"}</span>
                    {targetR && targetR !== "ALL" && <span>(R{targetR})</span>}
                  </div>
                )}

                {isLocked && (
                  <div className="absolute top-0 right-0 bg-red-900 text-red-200 text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-lg flex items-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
                    </svg>
                    {activeLocks[qId]}
                  </div>
                )}

                <div className="flex justify-between items-start mt-1">
                  <strong className={isRunnerAdmin ? "text-amber-200 font-extrabold" : "text-gray-100"}>
                    {item["Nama Peserta"] || item["ID Peserta"]}{" "}
                    <span className={isRunnerAdmin ? "text-xs text-amber-400/80" : "text-xs text-gray-400"}>
                      ({item["ID Peserta"]})
                    </span>
                  </strong>
                  <span className="text-xs text-gray-500">{item["Timestamp"]}</span>
                </div>
                <p className="text-xs text-gray-400">{formatKategori(item["Kategori"])}</p>

                <div className="flex justify-between items-center text-xs mt-1">
                  <span
                    className={
                      isRunnerAdmin
                        ? "text-amber-300 font-bold flex items-center gap-1"
                        : isAduan
                        ? "text-purple-400 font-bold flex items-center gap-1"
                        : isElim
                        ? "text-amber-400 font-semibold"
                        : "text-blue-400 font-semibold"
                    }>
                    {tahapLabel}
                    {isRunnerAdmin && targetR && (
                      <span className="text-[10px] bg-amber-400 text-slate-950 px-1 py-0.2 rounded font-black">
                        Target R{targetR}
                      </span>
                    )}
                  </span>
                  {(item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)) && (
                    <span
                      className={
                        isRunnerAdmin
                          ? "bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded text-[10px] font-black border border-yellow-300"
                          : "bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-blue-800/50"
                      }>
                      {item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)?.[1]} Panah
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
        {selectedItem ? (
          <>
            {/* Left: Scorecard Image Viewer */}
            <div className="w-full lg:w-1/2 p-3 bg-gray-950 flex flex-col h-full border-r border-gray-800">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-800 text-xs text-gray-400 flex-shrink-0">
                <span className="font-semibold text-gray-300 flex items-center gap-1.5">
                  📷 {selectedItem.isDirectCorrection ? "Scorecard Peserta (Mode Koreksi)" : "Foto Scorecard Lapangan"}
                </span>

                {/* Kontrol Zoom & Putar Gambar */}
                {selectedItem["URL Foto"] && (
                  <div className="flex items-center gap-1 bg-gray-900 border border-gray-700 rounded-lg p-1">
                    <button
                      onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                      title="Zoom Out"
                      className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
                      -
                    </button>
                    <span className="px-1.5 font-mono text-[11px] text-blue-400 min-w-[40px] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button
                      onClick={() => setZoomLevel((z) => Math.min(4, z + 0.25))}
                      title="Zoom In"
                      className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
                      +
                    </button>
                    <button
                      onClick={() => setRotation((r) => (r + 90) % 360)}
                      title="Putar 90 Derajat"
                      className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 flex items-center gap-1">
                      🔄 <span className="hidden sm:inline text-[10px]">{rotation}°</span>
                    </button>
                    <button
                      onClick={() => {
                        setZoomLevel(1);
                        setRotation(0);
                        setPanPosition({ x: 0, y: 0 });
                      }}
                      title="Reset Tampilan"
                      className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-400 hover:text-white text-[10px]">
                      Reset
                    </button>
                    <a
                      href={selectedItem["URL Foto"]}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Buka Foto di Tab Baru"
                      className="px-2 py-0.5 bg-blue-900/60 hover:bg-blue-800 text-blue-300 rounded text-[10px] flex items-center gap-1">
                      ↗ Tab
                    </a>
                  </div>
                )}
              </div>

              <div className="flex-1 bg-gray-900/70 border border-gray-700 rounded-lg overflow-hidden flex items-center justify-center relative p-2 select-none">
                {/* Banner Melayang jika diupload Runner Admin untuk koreksi */}
                {targetRambahanAdmin && (
                  <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-black px-4 py-2 rounded-2xl shadow-2xl border-2 border-yellow-200 flex items-center gap-2 select-none backdrop-blur-md">
                    <span className="text-xl">📢</span>
                    <div className="text-center">
                      <span className="text-xs uppercase tracking-wider block font-extrabold text-slate-950">
                        {targetRambahanAdmin === "ALL" ? "Revisi Full Scorecard" : "Scorecard Koreksi Admin Runner"}
                      </span>
                      <span className="text-[11px] font-bold text-slate-900 block mt-0.5">
                        {targetRambahanAdmin === "ALL" ? (
                          <u className="font-black text-slate-950">Cek / Periksa Semua Rambahan</u>
                        ) : (
                          <>Target Koreksi: <u className="font-black text-slate-950">Rambahan {targetRambahanAdmin}</u></>
                        )}
                      </span>
                    </div>
                  </div>
                )}

                {selectedItem["URL Foto"] ? (
                  <div
                    ref={imageContainerRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onDoubleClick={() => {
                      setZoomLevel(1);
                      setRotation(0);
                      setPanPosition({ x: 0, y: 0 });
                    }}
                    className="w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing relative">
                    {imgLoading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-10">
                        <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
                      </div>
                    )}
                    {imgError && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center text-red-400 p-4 text-center z-10">
                        <p className="font-bold text-sm">Gagal memuat gambar.</p>
                      </div>
                    )}
                    <img
                      src={selectedItem["URL Foto"]}
                      alt="Foto Scorecard Bantalan"
                      onLoad={() => setImgLoading(false)}
                      onError={() => {
                        setImgLoading(false);
                        setImgError(true);
                      }}
                      style={{
                        transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomLevel}) rotate(${rotation}deg)`,
                        transformOrigin: "center center",
                        transition: isDragging ? "none" : "transform 0.1s ease-out",
                      }}
                      className="max-w-full max-h-full object-contain pointer-events-none"
                    />
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
                    <div className="w-16 h-16 rounded-full bg-blue-950/40 border border-blue-800/40 flex items-center justify-center text-blue-400 text-2xl mb-3">
                      ✏️
                    </div>
                    <h4 className="text-white font-bold text-base mb-1">Mode Koreksi Langsung</h4>
                    <p className="text-xs text-gray-400 max-w-xs mb-3">
                      Anda sedang membuka scorecard{" "}
                      <span className="text-blue-300 font-semibold">{selectedItem["Nama Peserta"]}</span> secara langsung
                      tanpa antrean foto.
                    </p>
                    <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 text-[11px] text-gray-400 text-left space-y-1">
                      <p>• Pilih rambahan yang ingin dikoreksi pada matriks di sebelah kanan.</p>
                      <p>• Ubah angka anak panah melalui keypad atau keyboard fisik.</p>
                      <p>• Klik tombol <strong className="text-blue-400">"Simpan & Perbarui Skor"</strong>.</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Modern Matrix & Input Form */}
            <div className="w-full lg:w-1/2 p-4 bg-gray-800 flex flex-col overflow-y-auto">
              {/* Header Info Peserta */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 bg-gray-900 p-3 rounded-xl border border-gray-700">
                <div className="col-span-2">
                  <p className="text-[11px] text-gray-400">Nama Atlet</p>
                  <p className="font-extrabold text-base text-white truncate">{selectedItem["Nama Peserta"]}</p>
                  <p className="text-xs text-blue-400 font-mono">{selectedItem["ID Peserta"]}</p>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400">Kategori & Sasaran</p>
                  <p className="font-bold text-xs text-white truncate">{formatKategori(selectedItem["Kategori"])}</p>
                  <span className="inline-block mt-0.5 text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                    {targetFaceType}
                  </span>
                </div>
                <div>
                  <p className="text-[11px] text-gray-400">Babak & Panah</p>
                  <p className="font-bold text-xs text-amber-400">
                    {(() => {
                      const t = String(selectedItem["Tahapan"] || "");
                      const upperT = t.toUpperCase();
                      if (upperT.includes("ADUAN")) {
                        const m = t.match(/aduan\s*-\s*([^-|]+)/i);
                        return m && m[1] ? `ADUAN - ${m[1].trim()}` : "ADUAN";
                      }
                      if (upperT.includes("ELIM")) return "ELIMINASI";
                      return "KUALIFIKASI";
                    })()}
                  </p>
                  <p className="text-[11px] text-gray-400">{numArrows} Anak Panah</p>
                </div>
              </div>

              {/* Alert Banner jika Full Review Scorecard dari Admin Runner */}
              {targetRambahanAdmin === "ALL" && (
                <div className="mb-4 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border-2 border-amber-500 rounded-xl p-3 flex items-center gap-3 animate-in fade-in">
                  <div className="w-10 h-10 rounded-full bg-amber-500/30 text-amber-400 flex items-center justify-center text-xl shrink-0 border border-amber-400">
                    🔍
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-amber-300 font-extrabold text-sm uppercase tracking-wide">
                        Revisi Full Scorecard (Cek Semua Rambahan)
                      </span>
                      <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                        Admin Runner
                      </span>
                    </div>
                    <p className="text-gray-300 text-xs mt-0.5">
                      Scorecard ini dikirim oleh <strong className="text-white">{selectedItem["Runner"] || "Admin Runner"}</strong> untuk diperiksa dan dikoreksi seluruh rambahannya jika terdapat ketidakcocokan nilai.
                    </p>
                  </div>
                </div>
              )}

              {/* Matriks Seluruh Rambahan (Mirroring Lembar Fisik) */}
              <div className="mb-4 bg-gray-900/90 p-3 rounded-xl border border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
                      Matriks Scorecard ({numRambahans} Rambahan)
                    </span>
                    {isLoadingScores && (
                      <span className="text-[10px] text-blue-400 animate-pulse flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
                        Memuat...
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-xs text-gray-400">Total Kumulatif:</span>{" "}
                    <span className="text-lg font-black text-amber-400">{cumulativeScore}</span>{" "}
                    <span className="text-xs text-gray-400">pts</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
                  {Array.from({ length: numRambahans }, (_, i) => i + 1).map((rNum) => {
                    const rData = getRambahanDisplay(rNum);
                    const isActive = activeRambahan === rNum;
                    const isTargetKoreksi = targetRambahanAdmin === rNum;

                    return (
                      <button
                        key={rNum}
                        type="button"
                        onClick={() => switchActiveRambahan(rNum)}
                        className={`p-2 rounded-lg border text-left transition-all relative flex flex-col justify-between min-h-[64px] ${
                          isActive
                            ? "border-blue-500 bg-blue-950/80 ring-2 ring-blue-500 shadow-md text-white"
                            : isTargetKoreksi
                            ? "border-amber-500/90 bg-amber-950/50 hover:bg-amber-900/60 text-amber-200"
                            : rData.hasScores
                            ? "border-emerald-700/60 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-100"
                            : "border-gray-700 bg-gray-800/60 hover:bg-gray-700/60 text-gray-400"
                        }`}>
                        <div className="flex items-center justify-between w-full">
                          <span className="text-xs font-bold flex items-center gap-1">
                            R{rNum}
                            {isTargetKoreksi && <span className="text-[10px]">📢</span>}
                          </span>
                          {isActive ? (
                            <span className="text-[9px] bg-blue-500 text-white font-bold px-1.5 py-0.2 rounded">
                              ✍️ Aktif
                            </span>
                          ) : rData.hasScores ? (
                            <span className="text-[9px] text-emerald-400 font-bold">
                              {rData.isModified ? "✏️ Edit" : "✓"}
                            </span>
                          ) : (
                            <span className="text-[9px] text-gray-500">-</span>
                          )}
                        </div>

                        <div className="mt-1 flex items-baseline justify-between w-full">
                          <span className="text-sm font-black">{rData.hasScores ? rData.total : "-"}</span>
                          {rData.hasScores && (
                            <span className="text-[10px] text-gray-400 font-mono truncate max-w-[65px]">
                              {rData.scores.filter(Boolean).join(" ")}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Kotak Input Rambahan yang Sedang Aktif */}
              <div className="mb-4 bg-gray-900 p-4 rounded-xl border border-gray-700">
                <div className="flex justify-between items-center mb-3">
                  <div>
                    <h3 className="font-extrabold text-white text-base flex items-center gap-2">
                      <span>Rambahan {activeRambahan}</span>
                      {targetRambahanAdmin === "ALL" && (
                        <span className="text-xs bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                          Full Review
                        </span>
                      )}
                      {targetRambahanAdmin === activeRambahan && (
                        <span className="text-xs bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                          Target Koreksi
                        </span>
                      )}
                      {modifiedRambahans[activeRambahan] && (
                        <span className="text-xs bg-emerald-600/80 text-white font-semibold px-2 py-0.5 rounded">
                          Telah Diedit
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Isi skor {arrowInputs.length} anak panah untuk Rambahan {activeRambahan}
                    </p>
                  </div>

                  {activeRambahan < numRambahans && (
                    <button
                      type="button"
                      onClick={() => switchActiveRambahan(activeRambahan + 1)}
                      className="text-xs bg-gray-800 hover:bg-gray-700 text-blue-400 hover:text-blue-300 font-semibold px-2.5 py-1.5 rounded-lg border border-gray-700 flex items-center gap-1 transition-colors">
                      Lanjut R{activeRambahan + 1} ➡️
                    </button>
                  )}
                </div>

                {/* Kotak Nilai Arrow */}
                <div
                  className={`grid gap-2 mb-4 ${
                    arrowInputs.length === 9
                      ? "grid-cols-3 sm:grid-cols-9"
                      : arrowInputs.length === 8
                      ? "grid-cols-4 sm:grid-cols-8"
                      : arrowInputs.length === 5
                      ? "grid-cols-5"
                      : arrowInputs.length === 4
                      ? "grid-cols-4"
                      : arrowInputs.length === 3
                      ? "grid-cols-3"
                      : arrowInputs.length === 10
                      ? "grid-cols-5 sm:grid-cols-10"
                      : "grid-cols-6"
                  }`}>
                  {arrowInputs.map((val, idx) => (
                    <div
                      key={idx}
                      onClick={() => setActiveIndex(idx)}
                      className={`w-full text-center text-xl font-black py-3 border rounded-xl cursor-pointer select-none transition-all flex flex-col items-center justify-center min-h-[56px] ${
                        activeIndex === idx
                          ? "border-blue-500 bg-blue-900/60 text-blue-100 ring-2 ring-blue-500 shadow-lg scale-105"
                          : val
                          ? "border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                          : "border-gray-700 bg-gray-800/40 text-gray-500 hover:bg-gray-700/40"
                      }`}>
                      <span className="text-[10px] text-gray-500 font-mono">A{idx + 1}</span>
                      <span>{val || <span className="text-gray-600 opacity-40">-</span>}</span>
                    </div>
                  ))}
                </div>

                {/* Dynamic Keypad per Target Face */}
                <div className="border-t border-gray-800 pt-3">
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-[11px] text-gray-400">
                      Keypad Sasaran: <span className="font-bold text-amber-400">{targetFaceType}</span>
                    </p>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {targetFaceType === "PUTA"
                        ? "1 (Kena) & M"
                        : targetFaceType === "RING_PUTA"
                        ? "2, 1 & M"
                        : targetFaceType === "MEGA_MENDUNG"
                        ? "10 s/d 1 & M"
                        : targetFaceType === "RING_5"
                        ? "+ (5), 5..1 & M"
                        : "+ (6), 6..1 & M"}
                    </span>
                  </div>
                  <div className={`grid gap-2 mb-2 ${
                    targetFaceType === "PUTA"
                      ? "grid-cols-2"
                      : targetFaceType === "RING_PUTA"
                      ? "grid-cols-3"
                      : "grid-cols-4"
                  }`}>
                    {getKeypadButtons(targetFaceType)
                      .filter((b) => b.value !== "DEL")
                      .map((btn) => (
                        <button
                          key={btn.value}
                          type="button"
                          onClick={() => handleKeypad(btn.value)}
                          title={btn.title}
                          className={`${btn.className} py-3.5 rounded-xl shadow-sm transition-all border transform active:scale-95 flex items-center justify-center`}>
                          {btn.label}
                        </button>
                      ))}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleKeypad("DEL")}
                      className="bg-red-950/60 hover:bg-red-900/80 active:bg-red-800 text-red-300 text-sm font-bold py-2.5 rounded-lg border border-red-800/60 flex items-center justify-center gap-1.5 transition-colors">
                      ⌫ Hapus (DEL)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleKeypad("CLR")}
                      className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-bold py-2.5 rounded-lg border border-gray-700 transition-colors">
                      Kosongkan (CLR)
                    </button>
                  </div>
                </div>
              </div>

              {/* Banner Error Simpan (Anti-Data-Loss) */}
              {submitError && (
                <div className="p-3.5 rounded-xl mb-4 bg-red-950/80 border border-red-600 text-red-200 text-sm space-y-2 animate-in fade-in">
                  <div className="flex items-center gap-2 font-bold text-red-300">
                    <span>⚠️ Gagal Menyimpan Skor</span>
                  </div>
                  <p className="text-xs text-red-200/90 leading-relaxed">{submitError}</p>
                  <div className="pt-1 flex gap-2">
                    <button
                      type="button"
                      onClick={submitScore}
                      disabled={isSubmitting}
                      className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1 shadow">
                      🔄 Coba Simpan Ulang
                    </button>
                  </div>
                </div>
              )}

              {submitMessage && (
                <div
                  className={`p-3 rounded mb-4 text-center ${
                    submitMessage.includes("berhasil")
                      ? "bg-green-900/50 text-green-400 border border-green-700"
                      : "bg-red-900/50 text-red-400 border border-red-700"
                  }`}>
                  {submitMessage}
                </div>
              )}

              {/* Tombol Tindakan: Foto Buram / Lewati ATAU Simpan Nilai */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleSkipUnclearPhoto}
                  disabled={isSubmitting}
                  title="Lepas antrean jika foto lembar skor tidak jelas/buram tanpa mengubah nilai database"
                  className="px-4 py-4 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/80 hover:border-rose-500 rounded-xl text-xs font-bold text-rose-200 hover:text-white flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 disabled:opacity-50 shrink-0">
                  <span>📷 Foto Buram / Lewati</span>
                </button>
                <button
                  onClick={submitScore}
                  disabled={isSubmitting}
                  className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl shadow-lg hover:shadow-blue-600/30 disabled:opacity-50 text-base transition-all transform active:scale-[0.99] flex items-center justify-center gap-2">
                  {isSubmitting ? (
                    <>
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Menyimpan ke Server...</span>
                    </>
                  ) : (
                    <>
                      <span>💾 Simpan & Selesai</span>
                      {Object.keys(modifiedRambahans).length > 1 && (
                        <span className="bg-blue-800 text-blue-100 text-xs font-bold px-2 py-0.5 rounded-full border border-blue-400/40">
                          {Object.keys(modifiedRambahans).length} Rambahan
                        </span>
                      )}
                    </>
                  )}
                </button>
              </div>
            </div>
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
