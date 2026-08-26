"use client";

import React, {useState, useEffect, useRef} from "react";
import {formatKategori} from "@/lib/format";
import { toast } from "sonner";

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
    oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.5);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.5);
   } else if (type === "error") {
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.3);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.3);
   }
  } catch (e) {}
 };

 const speakName = (name: string) => {
  if ('speechSynthesis' in window) {
   window.speechSynthesis.cancel();
   const msg = new SpeechSynthesisUtterance(name);
   msg.lang = 'id-ID';
   msg.rate = 1.0;
   window.speechSynthesis.speak(msg);
  }
 };

 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState(false);

 const [queue, setQueue] = useState<any[]>([]);
 const [loading, setLoading] = useState(false);
 const [selectedItem, setSelectedItem] = useState<any>(null);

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

  // Input M, 1-6, + (atau karakter spesifik)
  const newInputs = [...arrowInputs];
  newInputs[activeIndex] = key;
  setArrowInputs(newInputs);

  // Auto-advance
  if (activeIndex < 5) {
   setActiveIndex(activeIndex + 1);
  }
 };

 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
   // Validate pin silently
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
    }
   });
  }
 }, []);

 // Auto-refresh antrean setiap 5 detik (Real-time polling)
 useEffect(() => {
  if (!isAuthenticated) return;
  const interval = setInterval(() => {
   fetchQueue(undefined, true);
  }, 5000);
  return () => clearInterval(interval);
 }, [isAuthenticated]);

 // Deteksi tabrakan (jika panitia lain sudah menyelesaikan item ini)
 useEffect(() => {
  if (selectedItem && queue.length > 0 && !isSubmitting) {
   const stillExists = queue.find(q => q.rowIndex === selectedItem.rowIndex);
   if (!stillExists) {
    setSubmitMessage("⚠️ Perhatian: Antrean ini baru saja diselesaikan oleh panitia lain! Anda boleh pindah ke antrean berikutnya.");
   }
  }
 }, [queue, selectedItem, isSubmitting]);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "data-entry"}),
   });

   if (res.ok) {
    sessionStorage.setItem("panitia_pin", inputPin);
    setIsAuthenticated(true);
    setPinError(false);
    fetchQueue(inputPin);
   } else {
    setPinError(true);
    setInputPin("");
   }
  } catch (err) {
   console.error("Gagal koneksi server", err);
   setPinError(true);
  }
 };

 const fetchQueue = async (pin?: string, silent = false) => {
  if (!silent) setLoading(true);
  const currentPin = pin || sessionStorage.getItem("panitia_pin");
  try {
   const res = await fetch(`/api/get-score-queue?pin=${currentPin}`);
   const result = await res.json();
   if (result.success || result.status === "success") {
    setQueue(result.data);
   } else {
    if (res.status === 401) setIsAuthenticated(false);
   }
  } catch (err) {
   console.error(err);
  } finally {
   if (!silent) setLoading(false);
  }
 };

 // Efek Suara & Panggilan Nama otomatis setiap kali antrean berubah (baik diklik manual maupun auto-next)
 useEffect(() => {
  if (selectedItem) {
   playBeep("click");
   const nameToSpeak = selectedItem["Nama Peserta"] || selectedItem["ID Peserta"];
   if (nameToSpeak) speakName(nameToSpeak);
  }
 }, [selectedItem?.rowIndex]);

 const selectItem = (item: any) => {
  setSelectedItem(item);
  setArrowInputs(["", "", "", "", "", ""]);
  setActiveIndex(0);
  setSubmitMessage("");
  setIsSubmitting(false);
 };

 const handleArrowChange = (index: number, value: string) => {
  const newInputs = [...arrowInputs];
  newInputs[index] = value.toUpperCase();
  setArrowInputs(newInputs);
 };

 const submitScore = () => {
  if (!selectedItem) return;
  
  // Set flag agar tombol submit tidak bisa dispam klik untuk item ini
  setIsSubmitting(true);
  setSubmitMessage("");

  const submittedItem = selectedItem;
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
      queueRowIndex: submittedItem.rowIndex,
      idPeserta: submittedItem["ID Peserta"],
      kategori: submittedItem["Kategori"],
      tahapan: tahapan,
      rambahan: rambahan,
      scores: scores,
      photoUrl: submittedItem["URL Foto"],
     }),
    });
    
    const result = await res.json();
    
    if (result.success || result.status === "success") {
       playBeep("success");
       toast.success(`Skor ${submittedItem["ID Peserta"]} berhasil masuk!`);
    } else {
       playBeep("error");
       toast.error(`Gagal menyimpan skor ${submittedItem["ID Peserta"]}: ${result.message}`);
    }
   } catch (err: any) {
     playBeep("error");
     toast.error(`Koneksi terputus saat menyimpan skor ${submittedItem["ID Peserta"]}`);
   }
  };

  // 1. Eksekusi Upload (Fire and Forget)
  uploadTask();

  // 2. Langsung Optimistic UI Update (Keluarkan dari Sidebar instan)
  let nextItemToSelect: any = null;
  setQueue((prevQueue) => {
     const filtered = prevQueue.filter(q => q.rowIndex !== submittedItem.rowIndex);
     if (filtered.length > 0) nextItemToSelect = filtered[0];
     return filtered;
  });

  // 3. Notifikasi instan warna hijau, dan otomatis lepas form
  setSubmitMessage("Skor dikirim ke server...");
  toast.info(`Mengirim skor ${submittedItem["ID Peserta"]} ke server...`);
  
  // 4. Langsung reset UI dalam 300ms agar user pindah dengan cepat tanpa di block
  setTimeout(() => {
     setSelectedItem((currentSelected: any) => {
      // JIKA user masih berada di item yang baru saja di-submit
      if (currentSelected?.rowIndex === submittedItem.rowIndex) {
         setArrowInputs(["", "", "", "", "", ""]);
         setActiveIndex(0);
         setSubmitMessage("");
         setIsSubmitting(false); // Lepas kunci
         return nextItemToSelect; // Lompat ke antrean berikutnya
      }
      
      // Jika user sudah klik antrean lain (saking cepatnya mengetik)
      // JANGAN rubah data inputan yang sedang dia ketik!
      setIsSubmitting(false); // Lepas kunci
      return currentSelected;
     });
     
     // Silent queue update agar tersinkronisasi
     fetchQueue(undefined, true);
  }, 300);
 };

 if (!isAuthenticated) {
  return (
   <div className="fixed inset-0 bg-gray-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-gray-800 p-8 rounded-xl shadow-lg text-center border border-gray-700">
     <h2 className="text-2xl font-bold text-white mb-2">Akses Data Entry</h2>
     <p className="text-gray-400 mb-6">
      Masukkan PIN untuk mengakses form Data Entry.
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
      {pinError && <p className="text-red-400 text-sm">PIN salah.</p>}
      <button
       type="submit"
       disabled={inputPin.length < 4}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50">
       Login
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
     {queue.map((item, idx) => (
      <div
       key={idx}
       onClick={() => selectItem(item)}
       className={`p-3 rounded-lg border cursor-pointer transition-colors ${selectedItem?.rowIndex === item.rowIndex ? "border-blue-500 bg-blue-900/40" : "border-gray-700 hover:bg-gray-700/50"}`}>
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
     ))}
    </div>
   </div>

   {/* Main Workspace */}
   <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden">
    {selectedItem ? (
     <>
      {/* Left: Image Viewer */}
      <div className="w-full lg:w-1/2 p-4 bg-gray-950 flex flex-col">
       <div className="flex-1 bg-gray-800 border border-gray-700 rounded-lg overflow-auto flex items-center justify-center">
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
