"use client";

import React, {useState, useEffect, useRef} from "react";
import {formatKategori} from "@/lib/format";
import { toast } from "sonner";
import { io, Socket } from "socket.io-client";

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

 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState("");
 const [isLoggingIn, setIsLoggingIn] = useState(false);

 const [queue, setQueue] = useState<any[]>([]);
 const [loading, setLoading] = useState(false);
 const [selectedItem, setSelectedItem] = useState<any>(null);
 const [zoomLevel, setZoomLevel] = useState(1);
 const [rotation, setRotation] = useState(0);
 const [panPosition, setPanPosition] = useState({ x: 0, y: 0 });
 const [isDragging, setIsDragging] = useState(false);
 const dragStartRef = useRef({ x: 0, y: 0 });
 const imageContainerRef = useRef<HTMLDivElement>(null);
 const [imgLoading, setImgLoading] = useState(true);
 const [imgError, setImgError] = useState(false);
 const deletedRowsRef = useRef<Set<string>>(new Set());

 // Mouse wheel zoom with passive: false to prevent page scrolling
 useEffect(() => {
   const container = imageContainerRef.current;
   if (!container) return;

   const handleWheel = (e: WheelEvent) => {
     e.preventDefault();
     const zoomDelta = e.deltaY < 0 ? 0.2 : -0.2;
     setZoomLevel((prev) => {
       const next = Math.min(5, Math.max(0.5, Math.round((prev + zoomDelta) * 10) / 10));
       return next;
     });
   };

   container.addEventListener("wheel", handleWheel, { passive: false });
   return () => {
     container.removeEventListener("wheel", handleWheel);
   };
 }, [selectedItem]);

 // Click-and-drag pan handlers
 const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
   if (e.button !== 0) return; // Only left mouse click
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

 const [showHistory, setShowHistory] = useState(false);
 const [historyData, setHistoryData] = useState<any[]>([]);
 const [isHistoryLoading, setIsHistoryLoading] = useState(false);
 const [expandedHistory, setExpandedHistory] = useState<Set<number>>(new Set());
 const [searchQuery, setSearchQuery] = useState("");

 const toggleHistory = (idx: number) => {
  setExpandedHistory(prev => {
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

 // Socket state
 const [socket, setSocket] = useState<Socket | null>(null);
 const [activeLocks, setActiveLocks] = useState<Record<string, string>>({});

 const [arrowInputs, setArrowInputs] = useState<string[]>([
  "",
  "",
  "",
  "",
  "",
  "",
 ]);
 const [activeIndex, setActiveIndex] = useState(0);
 const [isSubmitting, setIsSubmitting] = useState(false);
 const [submitMessage, setSubmitMessage] = useState("");

  const getQueueItemKey = (item: any): string => {
   if (!item) return "";
   if (item.queueId) return String(item.queueId);
   if (item.id) return String(item.id);
   return `${item["ID Peserta"] || ""}_${item["Tahapan"] || ""}_${item.rowIndex || ""}`;
  };

 const getArrowCountFromItem = (item: any): number => {
  if (!item) return 6;
  let raw = item["Arrow"];
  if (!raw && item["Tahapan"]) {
   const match = String(item["Tahapan"]).match(/\|(\d+)/);
   if (match) raw = match[1];
  }
  const num = parseInt(raw, 10);
  return !isNaN(num) && num > 0 ? num : 6;
 };

 const handleKeypad = (key: string) => {
  if (key === "CLR") {
   setArrowInputs(new Array(arrowInputs.length).fill(""));
   setActiveIndex(0);
   return;
  }
  
  if (key === "DEL") {
   const newInputs = [...arrowInputs];
   if (newInputs[activeIndex] !== "") {
    newInputs[activeIndex] = "";
    setArrowInputs(newInputs);
   } else if (activeIndex > 0) {
    newInputs[activeIndex - 1] = "";
    setArrowInputs(newInputs);
    setActiveIndex(activeIndex - 1);
   }
   return;
  }

  const newInputs = [...arrowInputs];
  newInputs[activeIndex] = key;
  setArrowInputs(newInputs);

  if (activeIndex < arrowInputs.length - 1) {
   setActiveIndex(activeIndex + 1);
  }
 };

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
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "data-entry"}),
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

 // Socket connection & logic
 useEffect(() => {
  if (!isAuthenticated) return;
  
  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "http://localhost:3002";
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
   setActiveLocks(prev => ({ ...prev, [queueId]: panitiaName }));
  });

  newSocket.on("item_unlocked", ({ queueId }) => {
   setActiveLocks(prev => {
    const newLocks = { ...prev };
    delete newLocks[queueId];
    return newLocks;
   });
  });

  newSocket.on("item_completed", (data) => {
   const { queueId, uniqueKey } = data;
   const targetKey = uniqueKey || queueId;

   setActiveLocks((prev) => {
    const newLocks = {...prev};
    if (queueId) delete newLocks[queueId];
    if (uniqueKey) delete newLocks[uniqueKey];
    return newLocks;
   });
   
   // Track deleted rows locally using targetKey to prevent stale data from reviving them
   if (targetKey) {
    deletedRowsRef.current.add(targetKey);
   }
   
   // Hapus HANYA antrean yang spesifik selesai berdasarkan unique key
   setQueue(prevQueue => prevQueue.filter(q => getQueueItemKey(q) !== targetKey));
  });

  newSocket.on("queue_added", (item) => {
    // Tarik ulang queue agar dapat data terbaru
    fetchQueue(undefined, true);
  });

  return () => {
    newSocket.disconnect();
  };
 }, [isAuthenticated]);

 // Deteksi tabrakan (jika panitia lain sudah menyelesaikan item ini)
 useEffect(() => {
  if (selectedItem && !isSubmitting) {
   const selectedKey = getQueueItemKey(selectedItem);
   const stillInQueue = queue.find((q) => getQueueItemKey(q) === selectedKey);
   if (!stillInQueue) {
    setSelectedItem(null);
    setSubmitMessage(
     "Data ini baru saja diselesaikan oleh panitia lain. Silakan pilih antrean berikutnya."
    );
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
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "data-entry"}),
   });

   let data;
   try {
     data = await res.json();
   } catch(e) {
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
    const res = await fetch(`/api/get-score-queue?pin=${currentPin}`);
    if (res.ok) {
     const data = await res.json();
     if (data.success) {
       const filteredData = data.data.filter((item: any) => {
        const key = getQueueItemKey(item);
        return !deletedRowsRef.current.has(key);
       });
       setQueue(filteredData);
     }
    }
   } catch (err) {
    console.error(err);
   } finally {
    if (!silent) setLoading(false);
   }
  };

  // Efek Suara & Panggilan Nama otomatis setiap kali antrean berubah
  useEffect(() => {
   if (selectedItem) {
    playBeep("click");
    const nameToSpeak = selectedItem["Nama Peserta"] || selectedItem["ID Peserta"];
    if (nameToSpeak) speakName(nameToSpeak);
   }
  }, [getQueueItemKey(selectedItem)]);

  const selectItem = (item: any) => {
   const itemKey = getQueueItemKey(item);
   // Jika antrean sedang dikunci orang lain, blokir.
   if (activeLocks[itemKey]) {
     toast.error(`Antrean ini sedang dikerjakan oleh ${activeLocks[itemKey]}`);
     return;
   }

   // Jika sebelumnya punya pilihan lain, lepaskan kuncinya
   if (selectedItem && socket) {
    socket.emit('unlock_item', { 
      queueId: getQueueItemKey(selectedItem), 
      panitiaName: sessionStorage.getItem("panitia_nama") 
    });
   }

   setSelectedItem(item);
   setZoomLevel(1);
   setRotation(0);
   setPanPosition({ x: 0, y: 0 });
   setImgLoading(true);
   setImgError(false);
   const numArrows = getArrowCountFromItem(item);
   setArrowInputs(new Array(numArrows).fill(""));
   setActiveIndex(0);
   setSubmitMessage("");
   setIsSubmitting(false);

   // Kirim sinyal kunci ke VPS
   if (socket) {
     socket.emit('lock_item', {
       queueId: itemKey,
       panitiaName: sessionStorage.getItem("panitia_nama") || "Panitia"
     });
   }
  };

 const submitScore = () => {
  if (!selectedItem) return;
  
  setIsSubmitting(true);
  setSubmitMessage("");

  const submittedItem = selectedItem;
  const queueId = getQueueItemKey(submittedItem);
  const panitiaName = sessionStorage.getItem("panitia_nama") || "Panitia";

  const scores = arrowInputs
   .map((v) => (v.trim() === "" ? "" : v.trim()))
   .filter((v) => v !== "");

  const rawTahapan = submittedItem["Tahapan"] || "";
  const cleanTahapanStr = rawTahapan.replace(/\|\d+/, "");
  const tahapanParts = cleanTahapanStr.split(" - ");
  // Extract the last part as rambahan, and join the rest as tahapan
  const rambahan = tahapanParts.length > 1 ? tahapanParts.pop() : "Rambahan 1";
  const tahapan = tahapanParts.length > 0 ? tahapanParts.join(" - ") : "KUALIFIKASI";
  const rambahanNumber = parseInt(String(rambahan).replace(/\D/g, "") || "1", 10);

  const pin = sessionStorage.getItem("panitia_pin");

  // Task upload yang berjalan mandiri di background
  const uploadTask = async () => {
   try {
    const res = await fetch("/api/input-score", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({
      pin: pin,
      queueId: submittedItem.queueId || submittedItem.id || "",
      dataEntryName: panitiaName,
      queueRowIndex: submittedItem.rowIndex,
      idPeserta: submittedItem["ID Peserta"],
      kategori: submittedItem["Kategori"],
      tahapan: tahapan,
      rambahan: rambahanNumber,
      scores: scores,
      photoUrl: submittedItem["URL Foto"],
     }),
    });
    const data = await res.json();
    if (res.ok && data.success) {
     toast.success("Berhasil submit!");
    } else {
     toast.error(data.message || "Gagal submit");
     // Rollback: Jika gagal di server, beri tahu semua orang untuk menarik ulang antrean
     if (socket) {
       socket.emit('new_queue_item', submittedItem);
     }
    }
   } catch (err: any) {
    toast.error("Network error: " + err.message);
    // Rollback: Jika gagal koneksi, kembalikan ke antrean
    if (socket) {
      socket.emit('new_queue_item', submittedItem);
    }
   }
  };

  // 1. Panggil background task
  uploadTask();

  // 2. Mainkan suara
  playBeep("success");

  // 3. Emit ke socket bahwa item ini komplit
  const itemKey = getQueueItemKey(submittedItem);
  if (socket) {
   socket.emit('queue_completed', { queueId: itemKey, panitiaName, uniqueKey: itemKey, kategori: submittedItem['Kategori'] });
  }

  // 4. Cari item selanjutnya yang belum di-lock
  let nextItemToSelect = null;
  const currentIndex = queue.findIndex(
   (q) => getQueueItemKey(q) === itemKey
  );
  if (currentIndex !== -1 && currentIndex + 1 < queue.length) {
    // Cari antrean berikutnya yang activeLocks-nya kosong
    for (let i = currentIndex + 1; i < queue.length; i++) {
      const nextKey = getQueueItemKey(queue[i]);
      if (!activeLocks[nextKey]) {
        nextItemToSelect = queue[i];
        break;
      }
    }
  }

  // 5. Langsung reset UI dalam 300ms agar user pindah dengan cepat tanpa di block
  setTimeout(() => {
     setSelectedItem((currentSelected: any) => {
      if (getQueueItemKey(currentSelected) === itemKey) {
         const nextCount = getArrowCountFromItem(nextItemToSelect);
         setArrowInputs(new Array(nextCount).fill(""));
         setActiveIndex(0);
         setSubmitMessage("");
         setIsSubmitting(false); // Lepas kunci
         
         // Jika ada item berikutnya, langsung lock
         if (nextItemToSelect && socket) {
           socket.emit('lock_item', {
            queueId: getQueueItemKey(nextItemToSelect),
            panitiaName
           });
         }
         return nextItemToSelect;
      }
      setIsSubmitting(false); 
      return currentSelected;
     });
  }, 300);
 };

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
     <h2 className="text-3xl font-bold text-white mb-2">Data Entry</h2>
     <p className="text-gray-400 mb-8">
      Masukkan PIN untuk mengakses Data Entry.
     </p>
     <form onSubmit={handleLogin} className="space-y-4">
      <input
       type="password"
       inputMode="numeric"
       pattern="[0-9]*"
       maxLength={6}
       value={inputPin}
       onChange={(e) => setInputPin(e.target.value.replace(/[^0-9]/g, ""))}
       className="w-full text-center text-3xl tracking-widest px-4 py-3 border border-gray-600 rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none"
       autoFocus
      />
      {pinError && <p className="text-red-400 text-sm font-medium">{pinError}</p>}
      <button
       type="submit"
       disabled={inputPin.length < 4 || isLoggingIn}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
       {isLoggingIn ? "Memeriksa..." : "Buka Akses"}
      </button>
     </form>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-gray-900 flex flex-col md:flex-row text-white relative">
    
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
                 .filter(item => {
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
                        {item["URL Foto"].includes("drive.google.com") ? (
                          <iframe
                           src={item["URL Foto"]}
                           className="w-full h-full border-0"
                           allow="autoplay"
                          ></iframe>
                        ) : (
                          <img
                            src={item["URL Foto"]}
                            alt="Foto Scorecard"
                            className="w-full h-full object-contain"
                          />
                        )}
                       </div>
                      )}
                      
                      <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                       <h4 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">Hasil Input Data Entry</h4>
                       {item["Status"] === "DONE" ? (
                        <div className="flex flex-col gap-3">
                         {item["Skor"] && (
                          <div className="bg-gray-900 rounded p-2 text-center border border-gray-700/50">
                           <p className="text-gray-500 text-[10px] uppercase mb-1">Skor Anak Panah</p>
                           <div className="flex gap-2 justify-center flex-wrap">
                            {item["Skor"].split(",").map((s: string, i: number) => (
                             <div key={i} className="flex flex-col items-center">
                              <span className="text-[9px] text-gray-500">A{i+1}</span>
                              <span className="bg-gray-800 border border-gray-700 px-2 py-1 rounded text-white font-bold text-sm min-w-[30px]">{s.trim()}</span>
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

   {/* Sidebar / Queue List */}
   <div className="w-full md:w-1/3 lg:w-1/4 bg-gray-800 border-r border-gray-700 flex flex-col h-screen">
     <div className="p-4 bg-gray-900 flex justify-between items-center border-b border-gray-700">
      <h1 className="font-bold text-white">Antrean Skor</h1>
      <div className="flex gap-2">
       <button
        onClick={loadHistory}
        className="text-sm bg-blue-600 px-2 py-1 rounded hover:bg-blue-700 text-white">
        History
       </button>
       <button
        onClick={() => fetchQueue()}
        className="text-sm bg-gray-700 px-2 py-1 rounded hover:bg-gray-600 text-gray-300">
        🔄 Refresh
       </button>
      </div>
     </div>
    <div className="flex-1 overflow-y-auto p-2 space-y-2">
     {loading && <p className="text-center p-4 text-gray-500">Memuat...</p>}
     {!loading && queue.length === 0 && (
      <p className="text-center p-4 text-gray-500">Tidak ada antrean.</p>
     )}
     {queue.map((item, idx) => {
       const qId = getQueueItemKey(item);
       const isLocked = activeLocks[qId] && activeLocks[qId] !== sessionStorage.getItem("panitia_nama");
       const isSelected = getQueueItemKey(selectedItem) === qId;
       const runnerNameLower = (item["Runner"] || "").toLowerCase();
       const isRunnerAdmin = item["IsRunnerAdmin"] || item.isRunnerAdmin || runnerNameLower.includes("admin") || runnerNameLower.includes("koreksi");
       
       return (
        <div
         key={qId || idx}
         onClick={() => selectItem(item)}
         className={`p-3 rounded-lg border transition-all relative ${
           isRunnerAdmin 
             ? (isSelected 
                 ? "border-amber-400 bg-amber-950/80 ring-2 ring-amber-400/50 shadow-lg shadow-amber-950/50 cursor-pointer animate-pulse" 
                 : "border-amber-500/80 bg-gradient-to-r from-amber-950/70 via-yellow-950/40 to-slate-900 shadow-md cursor-pointer hover:border-amber-400")
             : isLocked 
               ? "border-red-900/50 bg-red-950/20 cursor-not-allowed opacity-60" 
               : isSelected 
                 ? "border-blue-500 bg-blue-900/40 cursor-pointer" 
                 : "border-gray-700 hover:bg-gray-700/50 cursor-pointer"
         }`}>
         
         {isRunnerAdmin && (
           <div className="absolute -top-2 -left-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md border border-yellow-200 flex items-center gap-1 z-10 animate-bounce">
             <span>⚠️ KOREKSI RUNNER ADMIN</span>
           </div>
         )}

         {isLocked && (
           <div className="absolute top-0 right-0 bg-red-900 text-red-200 text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-lg flex items-center gap-1">
             <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path></svg>
             {activeLocks[qId]}
           </div>
         )}
         
         <div className="flex justify-between items-start mt-1">
          <strong className={isRunnerAdmin ? "text-amber-200 font-extrabold" : "text-gray-100"}>
           {item["Nama Peserta"] || item["ID Peserta"]}{" "}
           <span className={isRunnerAdmin ? "text-xs text-amber-400/80" : "text-xs text-gray-400"}>({item["ID Peserta"]})</span>
          </strong>
          <span className="text-xs text-gray-500">{item["Timestamp"]}</span>
         </div>
         <p className="text-sm text-gray-400">{formatKategori(item["Kategori"])}</p>
         <div className="flex justify-between items-center text-xs mt-0.5">
          <span className={isRunnerAdmin ? "text-amber-300 font-bold" : "text-blue-400 font-medium"}>
           {(item["Tahapan"] || "").replace(/\|\d+/, "")}
          </span>
          {(item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)) && (
           <span className={isRunnerAdmin ? "bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded text-[10px] font-black border border-yellow-300" : "bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-blue-800/50"}>
            {item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)?.[1]} Arrow
           </span>
          )}
         </div>
        </div>
       )
     })}
    </div>
   </div>

   {/* Main Workspace */}
   <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
    {selectedItem ? (
     <>
       {/* Left: Image Viewer */}
       <div className="w-full lg:w-1/2 p-4 bg-gray-950 flex flex-col h-full">
        <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-800 text-xs text-gray-400 flex-shrink-0">
          <span className="font-semibold text-gray-300 flex items-center gap-1.5">
            📷 Foto Scorecard
          </span>
          {/* Zoom & Rotation Controls */}
          {!selectedItem["URL Foto"]?.includes("drive.google.com") && (
            <div className="flex items-center gap-1 bg-gray-900 border border-gray-700 rounded-lg p-1">
              <button
                onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
                title="Zoom Out"
                className="px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
                -
              </button>
              <span className="px-1.5 font-mono text-[11px] text-blue-400 min-w-[40px] text-center">
                {Math.round(zoomLevel * 100)}%
              </span>
              <button
                onClick={() => setZoomLevel((z) => Math.min(3, z + 0.25))}
                title="Zoom In"
                className="px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
                +
              </button>
              <button
                onClick={() => setRotation((r) => (r + 90) % 360)}
                title="Putar 90 Derajat"
                className="px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 flex items-center gap-1">
                🔄 <span className="hidden sm:inline text-[10px]">{rotation}°</span>
              </button>
              <button
                onClick={() => { setZoomLevel(1); setRotation(0); setPanPosition({ x: 0, y: 0 }); }}
                title="Reset Tampilan (Dobel klik gambar juga bisa)"
                className="px-2 py-1 bg-gray-800 hover:bg-gray-700 rounded text-gray-400 hover:text-white text-[10px]">
                Reset
              </button>
              {selectedItem["URL Foto"] && (
                <a
                  href={selectedItem["URL Foto"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Buka Foto di Tab Baru"
                  className="px-2 py-1 bg-blue-900/60 hover:bg-blue-800 text-blue-300 rounded text-[10px] flex items-center gap-1">
                  ↗ Tab
                </a>
              )}
              <span className="hidden xl:inline text-[10px] text-gray-400 font-medium px-1">
                Scroll: Zoom • Drag: Geser
              </span>
            </div>
          )}
        </div>

        <div className="flex-1 bg-gray-900/70 border border-gray-700 rounded-lg overflow-hidden flex items-center justify-center relative p-2 select-none">
          {/* Flying Card Banner jika diupload oleh Runner Admin / Koreksi */}
          {(selectedItem?.IsRunnerAdmin || selectedItem?.isRunnerAdmin || (selectedItem?.["Runner"] || "").toLowerCase().includes("admin") || (selectedItem?.["Runner"] || "").toLowerCase().includes("koreksi")) && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-black px-4 py-2.5 rounded-2xl shadow-2xl border-2 border-yellow-200 flex items-center gap-2.5 select-none backdrop-blur-md">
              <span className="text-xl">📢</span>
              <div className="text-center">
                <span className="text-xs uppercase tracking-wider block font-extrabold text-slate-950">Scorecard Koreksi Admin Runner</span>
                <span className="text-[11px] font-bold text-slate-900 block mt-0.5">
                  Perhatikan rambahan yang dikoreksi: <u className="underline-offset-2 font-black text-slate-950">{selectedItem["Tahapan"]}</u>
                </span>
              </div>
            </div>
          )}
          {selectedItem["URL Foto"] ? (
            selectedItem["URL Foto"].includes("drive.google.com") ? (
              <iframe
                src={selectedItem["URL Foto"]}
                className="w-full h-full border-0 rounded"
                allow="autoplay">
              </iframe>
            ) : (
              <div
                ref={imageContainerRef}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onDoubleClick={() => {
                  setZoomLevel(1);
                  setRotation(0);
                  setPanPosition({ x: 0, y: 0 });
                }}
                className={`w-full h-full overflow-hidden flex items-center justify-center select-none touch-none ${
                  isDragging ? "cursor-grabbing" : "cursor-grab"
                }`}
                title="Scroll untuk Zoom in/out, Klik & Geser untuk menggeser gambar, Dobel klik untuk reset"
              >
                <img
                  src={selectedItem["URL Foto"]}
                  alt="Scorecard"
                  draggable={false}
                  onLoad={() => { setImgLoading(false); setImgError(false); }}
                  onError={() => { setImgLoading(false); setImgError(true); }}
                  style={{
                    transform: `translate3d(${panPosition.x}px, ${panPosition.y}px, 0px) scale(${zoomLevel}) rotate(${rotation}deg)`,
                    transformOrigin: "center center",
                    transition: isDragging ? "none" : "transform 0.15s ease-out",
                    maxHeight: zoomLevel <= 1 ? "100%" : "none",
                    maxWidth: zoomLevel <= 1 ? "100%" : "none",
                  }}
                  className="object-contain select-none pointer-events-none"
                />
              </div>
            )
          ) : (
            <div className="text-center p-6 text-gray-500">
              <span className="text-3xl block mb-2">📷</span>
              <p>Tidak ada URL foto untuk antrean ini.</p>
            </div>
          )}

          {imgLoading && !selectedItem["URL Foto"]?.includes("drive.google.com") && (
            <div className="absolute inset-0 bg-gray-900/60 flex items-center justify-center">
              <span className="text-xs text-gray-300 animate-pulse">Memuat foto...</span>
            </div>
          )}

          {imgError && (
            <div className="absolute inset-0 bg-gray-900/90 flex flex-col items-center justify-center p-4 text-center">
              <p className="text-red-400 font-bold mb-2 text-sm">Gagal memuat foto scorecard</p>
              <p className="text-gray-400 text-xs mb-3 font-mono break-all max-w-sm">
                {selectedItem["URL Foto"]}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setImgError(false);
                    setImgLoading(true);
                  }}
                  className="bg-gray-700 hover:bg-gray-600 text-white text-xs px-3 py-1.5 rounded">
                  🔄 Coba Lagi
                </button>
                <a
                  href={selectedItem["URL Foto"]}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs px-3 py-1.5 rounded">
                  Buka Gambar Langsung
                </a>
              </div>
            </div>
          )}
        </div>
       </div>

      {/* Right: Data Entry Form */}
      <div className="w-full lg:w-1/2 p-4 bg-gray-800 flex flex-col overflow-y-auto border-l border-gray-700">
       <h2 className="text-xl font-bold mb-4 border-b border-gray-700 pb-2 text-white">
        Form Input Skor
       </h2>

       <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-900 p-4 rounded-lg border border-gray-700">
        <div>
         <p className="text-sm text-gray-400">Nama Peserta</p>
         <p className="font-bold text-lg text-white">{selectedItem["Nama Peserta"]}</p>
        </div>
        <div>
         <p className="text-sm text-gray-400">ID Peserta</p>
         <p className="font-bold text-lg text-white">{selectedItem["ID Peserta"]}</p>
        </div>
        <div>
         <p className="text-sm text-gray-400">Kategori</p>
         <p className="font-bold text-white">{formatKategori(selectedItem["Kategori"])}</p>
        </div>
        <div className="col-span-2 flex justify-between items-center">
         <div>
          <p className="text-sm text-gray-400">Tahapan / Rambahan</p>
          <p className="font-bold text-blue-400">
           {(selectedItem["Tahapan"] || "").replace(/\|\d+/, "")}
          </p>
         </div>
         {(selectedItem["Arrow"] || String(selectedItem["Tahapan"] || "").match(/\|(\d+)/)) && (
          <div className="text-right">
           <p className="text-sm text-gray-400">Jumlah Arrow</p>
           <p className="font-bold text-amber-400">
            {selectedItem["Arrow"] || String(selectedItem["Tahapan"] || "").match(/\|(\d+)/)?.[1]} Arrow
           </p>
          </div>
         )}
        </div>
       </div>

       <div className="mb-6">
        <label className="block text-sm font-medium text-gray-300 mb-2">
         Skor Anak Panah ({arrowInputs.length} Arrow)
        </label>
        <p className="text-xs text-gray-500 mb-3">
         Isi dari kiri ke kanan. Biarkan kosong jika jumlah anak panah kurang
         dari {arrowInputs.length}. (Gunakan 'X', 'M' sesuai template).
        </p>
         <div className={`grid gap-2 ${
           arrowInputs.length === 9 ? "grid-cols-3 sm:grid-cols-9" :
           arrowInputs.length === 8 ? "grid-cols-4 sm:grid-cols-8" :
           arrowInputs.length === 5 ? "grid-cols-5" :
           arrowInputs.length === 4 ? "grid-cols-4" :
           arrowInputs.length === 3 ? "grid-cols-3" :
           arrowInputs.length === 10 ? "grid-cols-5 sm:grid-cols-10" :
           "grid-cols-6"
         }`}>
          {arrowInputs.map((val, idx) => (
           <div
            key={idx}
            onClick={() => setActiveIndex(idx)}
            className={`w-full text-center text-xl font-bold py-3 border rounded cursor-pointer select-none transition-colors flex items-center justify-center min-h-[50px] ${
             activeIndex === idx
              ? "border-blue-500 bg-blue-900/50 text-blue-200 ring-2 ring-blue-500 shadow-lg"
              : "border-gray-600 bg-gray-700 text-white hover:bg-gray-600"
            }`}
           >
            {val || <span className="text-gray-500 opacity-50">{idx + 1}</span>}
           </div>
          ))}
         </div>
         
         {/* Custom Keypad */}
         <div className="mt-6 mb-4 border-t border-gray-700 pt-4">
          <p className="text-xs text-gray-400 mb-3 text-center">Gunakan keypad di bawah untuk input cepat</p>
          <div className="grid grid-cols-4 gap-2 mb-2">
           {["1", "2", "3", "+", "4", "5", "6", "M"].map((key) => (
            <button
             key={key}
             onClick={() => handleKeypad(key)}
             className="bg-gray-700 hover:bg-gray-600 active:bg-gray-500 text-white text-xl font-bold py-4 rounded-lg shadow-sm transition-colors border border-gray-600 transform active:scale-95"
            >
             {key}
            </button>
           ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
           <button
            onClick={() => handleKeypad("DEL")}
            className="bg-red-900/50 hover:bg-red-800 active:bg-red-700 text-red-200 text-lg font-bold py-3 rounded-lg shadow-sm transition-colors border border-red-800 transform active:scale-95 flex items-center justify-center gap-2"
           >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2M3 12l6.414 6.414a2 2 0 001.414.586H19a2 2 0 002-2V7a2 2 0 00-2-2h-8.172a2 2 0 00-1.414.586L3 12z"></path></svg>
            Hapus (DEL)
           </button>
           <button
            onClick={() => handleKeypad("CLR")}
            className="bg-gray-800 hover:bg-gray-700 active:bg-gray-600 text-gray-300 text-lg font-bold py-3 rounded-lg shadow-sm transition-colors border border-gray-600 transform active:scale-95"
           >
            Kosongkan (CLR)
           </button>
          </div>
         </div>
        </div>

       {submitMessage && (
        <div className={`p-3 rounded mb-4 text-center ${submitMessage.includes("berhasil") ? "bg-green-900/50 text-green-400 border border-green-700" : "bg-red-900/50 text-red-400 border border-red-700"}`}>
         {submitMessage}
        </div>
       )}

       <button
        onClick={submitScore}
        disabled={isSubmitting}
        className="w-full bg-blue-600 text-white font-bold py-4 rounded-lg shadow-md hover:bg-blue-700 disabled:opacity-50 text-lg transition-colors">
        {isSubmitting ? "Menyimpan..." : "Simpan & Selesai"}
       </button>
      </div>
     </>
    ) : (
     <div className="flex-1 flex flex-col items-center justify-center text-gray-600 p-8 text-center">
      <svg className="w-24 h-24 mb-4 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"></path>
      </svg>
      <h2 className="text-2xl font-bold text-gray-600 mb-2">Pilih Antrean</h2>
      <p className="text-gray-600">
       Silakan pilih antrean skor di sebelah kiri untuk mulai menginput data.
      </p>
     </div>
    )}
   </div>
  </div>
 );
}
