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
 const deletedRowsRef = useRef<Set<string>>(new Set());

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

 const handleKeypad = (key: string) => {
  if (key === "CLR") {
   setArrowInputs(["", "", "", "", "", ""]);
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

  if (activeIndex < 5) {
   setActiveIndex(activeIndex + 1);
  }
 };

 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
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
  
  const newSocket = io("https://socket.sangsakala.com");
  setSocket(newSocket);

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
   setActiveLocks((prev) => {
    const newLocks = {...prev};
    delete newLocks[queueId];
    return newLocks;
   });
   
   // Track deleted rows locally using uniqueKey to prevent stale CSV data from reviving them
   if (uniqueKey) {
    deletedRowsRef.current.add(uniqueKey);
   }
   
   // Hapus langsung antrean dari layar semua orang tanpa perlu menunggu loading lambat Google Sheet
   setQueue(prevQueue => prevQueue.filter(q => {
    const qUnique = q["Timestamp"] || (q["ID Peserta"] + "_" + q["Tahapan"]);
    return qUnique !== uniqueKey;
   }));
  });

  newSocket.on("queue_added", (item) => {
    // Tarik ulang queue agar dapat data terbaru dari GAS
    fetchQueue(undefined, true);
  });

  return () => {
    newSocket.disconnect();
  };
 }, [isAuthenticated]);

 // Deteksi tabrakan (jika panitia lain sudah menyelesaikan item ini)
 useEffect(() => {
  if (selectedItem && !isSubmitting) {
   const stillInQueue = queue.find((q) => q.rowIndex === selectedItem.rowIndex);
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
       const uniqueKey = item["Timestamp"] || (item["ID Peserta"] + "_" + item["Tahapan"]);
       return !deletedRowsRef.current.has(uniqueKey);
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
 }, [selectedItem?.rowIndex]);

 const selectItem = (item: any) => {
  // Jika antrean sedang dikunci orang lain, blokir.
  const queueId = item.rowIndex.toString();
  if (activeLocks[queueId]) {
    toast.error(`Antrean ini sedang dikerjakan oleh ${activeLocks[queueId]}`);
    return;
  }

  // Jika sebelumnya punya pilihan lain, lepaskan kuncinya
  if (selectedItem && socket) {
   socket.emit('unlock_item', { 
     queueId: selectedItem.rowIndex.toString(), 
     panitiaName: sessionStorage.getItem("panitia_nama") 
   });
  }

  setSelectedItem(item);
  setArrowInputs(["", "", "", "", "", ""]);
  setActiveIndex(0);
  setSubmitMessage("");
  setIsSubmitting(false);

  // Kirim sinyal kunci ke VPS
  if (socket) {
    socket.emit('lock_item', {
      queueId: queueId,
      panitiaName: sessionStorage.getItem("panitia_nama") || "Panitia"
    });
  }
 };

 const submitScore = () => {
  if (!selectedItem) return;
  
  setIsSubmitting(true);
  setSubmitMessage("");

  const submittedItem = selectedItem;
  const queueId = submittedItem.rowIndex.toString();
  const panitiaName = sessionStorage.getItem("panitia_nama") || "Panitia";

  const scores = arrowInputs
   .map((v) => (v.trim() === "" ? "" : v.trim()))
   .filter((v) => v !== "");

  const tahapanParts = submittedItem["Tahapan"]
   ? submittedItem["Tahapan"].split(" - ")
   : [];
  const tahapan = tahapanParts[0] || "KUALIFIKASI";
  const rambahan = tahapanParts[1] || "Rambahan 1";

  const pin = sessionStorage.getItem("panitia_pin");

  // Task upload yang berjalan mandiri di background
  const uploadTask = async () => {
   try {
    const res = await fetch("/api/input-score", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({
      pin: pin,
      dataEntryName: panitiaName,
      queueRowIndex: submittedItem.rowIndex,
      idPeserta: submittedItem["ID Peserta"],
      kategori: submittedItem["Kategori"],
      tahapan: tahapan,
      rambahan: rambahan,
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
  if (socket) {
   const uniqueKey = submittedItem["Timestamp"] || (submittedItem["ID Peserta"] + "_" + submittedItem["Tahapan"]);
   socket.emit('queue_completed', { queueId, panitiaName, uniqueKey });
  }

  // 4. Cari item selanjutnya yang belum di-lock
  let nextItemToSelect = null;
  const currentIndex = queue.findIndex(
   (q) => q.rowIndex === submittedItem.rowIndex
  );
  if (currentIndex !== -1 && currentIndex + 1 < queue.length) {
    // Cari antrean berikutnya yang activeLocks-nya kosong
    for (let i = currentIndex + 1; i < queue.length; i++) {
      if (!activeLocks[queue[i].rowIndex.toString()]) {
        nextItemToSelect = queue[i];
        break;
      }
    }
  }

  // 5. Langsung reset UI dalam 300ms agar user pindah dengan cepat tanpa di block
  setTimeout(() => {
     setSelectedItem((currentSelected: any) => {
      if (currentSelected?.rowIndex === submittedItem.rowIndex) {
         setArrowInputs(["", "", "", "", "", ""]);
         setActiveIndex(0);
         setSubmitMessage("");
         setIsSubmitting(false); // Lepas kunci
         
         // Jika ada item berikutnya, langsung lock
         if (nextItemToSelect && socket) {
           socket.emit('lock_item', {
            queueId: nextItemToSelect.rowIndex.toString(),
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
  <div className="min-h-screen bg-gray-900 flex flex-col md:flex-row text-white">
   {/* Sidebar / Queue List */}
   <div className="w-full md:w-1/3 lg:w-1/4 bg-gray-800 border-r border-gray-700 flex flex-col h-screen">
    <div className="p-4 bg-gray-900 flex justify-between items-center border-b border-gray-700">
     <h1 className="font-bold text-white">Antrean Skor</h1>
     <button
      onClick={() => fetchQueue()}
      className="text-sm bg-gray-700 px-2 py-1 rounded hover:bg-gray-600 text-gray-300">
      🔄 Refresh
     </button>
    </div>
    <div className="flex-1 overflow-y-auto p-2 space-y-2">
     {loading && <p className="text-center p-4 text-gray-500">Memuat...</p>}
     {!loading && queue.length === 0 && (
      <p className="text-center p-4 text-gray-500">Tidak ada antrean.</p>
     )}
     {queue.map((item, idx) => {
       const qId = item.rowIndex.toString();
       const isLocked = activeLocks[qId] && activeLocks[qId] !== sessionStorage.getItem("panitia_nama");
       
       return (
        <div
         key={idx}
         onClick={() => selectItem(item)}
         className={`p-3 rounded-lg border transition-colors relative ${
           isLocked ? "border-red-900/50 bg-red-950/20 cursor-not-allowed opacity-60" 
           : selectedItem?.rowIndex === item.rowIndex ? "border-blue-500 bg-blue-900/40 cursor-pointer" 
           : "border-gray-700 hover:bg-gray-700/50 cursor-pointer"
         }`}>
         
         {isLocked && (
           <div className="absolute top-0 right-0 bg-red-900 text-red-200 text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-lg flex items-center gap-1">
             <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path></svg>
             {activeLocks[qId]}
           </div>
         )}
         
         <div className="flex justify-between items-start">
          <strong className="text-gray-100">
           {item["Nama Peserta"] || item["ID Peserta"]}{" "}
           <span className="text-xs text-gray-400">({item["ID Peserta"]})</span>
          </strong>
          <span className="text-xs text-gray-500">{item["Timestamp"]}</span>
         </div>
         <p className="text-sm text-gray-400">{formatKategori(item["Kategori"])}</p>
         <p className="text-xs text-blue-400 font-medium">{item["Tahapan"]}</p>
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
      <div className="w-full lg:w-1/2 p-4 bg-gray-950 flex flex-col">
       <div className="flex-1 bg-gray-800 border border-gray-700 rounded-lg overflow-auto flex items-center justify-center relative">
        <iframe
         src={selectedItem["URL Foto"]}
         width="640"
         height="640"
         className="w-full h-full">
        </iframe>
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
        <div className="col-span-2">
         <p className="text-sm text-gray-400">Tahapan / Rambahan</p>
         <p className="font-bold text-blue-400">{selectedItem["Tahapan"]}</p>
        </div>
       </div>

       <div className="mb-6">
        <label className="block text-sm font-medium text-gray-300 mb-2">
         Skor Anak Panah
        </label>
        <p className="text-xs text-gray-500 mb-3">
         Isi dari kiri ke kanan. Biarkan kosong jika jumlah anak panah kurang
         dari 6. (Gunakan 'X', 'M' sesuai template).
        </p>
         <div className="grid grid-cols-6 gap-2">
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
