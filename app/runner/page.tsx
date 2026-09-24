"use client";

import React, {useState, useEffect, useRef} from "react";
import {Html5Qrcode} from "html5-qrcode";
import Image from "next/image";
import { toast } from "sonner";
import { io } from "socket.io-client";
import {formatKategori} from "@/lib/format";
import { useRouter } from "next/navigation";

export default function RunnerPage() {
 const playBeep = (type: "scan" | "success" | "error") => {
  try {
   const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
   const oscillator = audioCtx.createOscillator();
   const gainNode = audioCtx.createGain();
   oscillator.connect(gainNode);
   gainNode.connect(audioCtx.destination);
   if (type === "scan") {
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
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
   // Stop current speech to avoid overlap
   window.speechSynthesis.cancel();
   const msg = new SpeechSynthesisUtterance(name);
   msg.lang = 'id-ID';
   msg.rate = 1.0;
   window.speechSynthesis.speak(msg);
  }
 };

 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState("");
 const [isAuthChecking, setIsAuthChecking] = useState(true);

 const [scanMode, setScanMode] = useState<
  "qr" | "form" | "photo" | "preview" | "success"
 >("qr");
 const [scannedId, setScannedId] = useState("");
 const [scannedName, setScannedName] = useState("");
 const [scannedError, setScannedError] = useState("");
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

 const [kategori, setKategori] = useState("");
 const [tahapan, setTahapan] = useState("KUALIFIKASI");
 const [arrowCount, setArrowCount] = useState("");
 const [ssId, setSsId] = useState("");
 const [rambahan, setRambahan] = useState("Cek Semua");
 const [targetRambahan, setTargetRambahan] = useState<number | "ALL" | null>(null);
 const [userRole, setUserRole] = useState<string>("");
 const [showRambahanPicker, setShowRambahanPicker] = useState(false);
 const [allowManualRambahan, setAllowManualRambahan] = useState(false);

 const isRunnerAdmin = ["runner_admin", "master", "admin"].includes(userRole);

 const [photoBase64, setPhotoBase64] = useState("");
 const [photoMimeType, setPhotoMimeType] = useState("image/jpeg");
 const [photoName, setPhotoName] = useState("");

 const [isUploading, setIsUploading] = useState(false);
 const [uploadError, setUploadError] = useState("");

 const scannerRef = useRef<Html5Qrcode | null>(null);
 const videoRef = useRef<HTMLVideoElement | null>(null);
 const streamRef = useRef<MediaStream | null>(null);
 const canvasRef = useRef<HTMLCanvasElement | null>(null);

 const [isLoggingIn, setIsLoggingIn] = useState(false);
 const [isSocketConnected, setIsSocketConnected] = useState(false);
 const [socket, setSocket] = useState<any>(null);
 const router = useRouter();

 // Check PIN
 useEffect(() => {
  const savedPin = localStorage.getItem("sangsakala_runner_pin");
  if (savedPin === "082026") {
   setIsAuthenticated(true);
   setUserRole("master");
   setTargetRambahan("ALL");
   setRambahan("Cek Semua");
  }
 }, []);

 // Konek Socket
 useEffect(() => {
  if (!isAuthenticated) return;

  const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const newSocket = io(SOCKET_URL);
  
  newSocket.on("force_logout", () => {
      sessionStorage.removeItem("panitia_pin");
      sessionStorage.removeItem("panitia_nama");
      sessionStorage.removeItem("panitia_role");
      sessionStorage.removeItem("panitia_login_time");
      alert("Anda telah dikeluarkan (Logout) secara paksa oleh Admin dari pusat pengendali.");
      window.location.reload();
    });
    newSocket.on("connect", () => {
   setIsSocketConnected(true);
  });
  
  newSocket.on("disconnect", () => {
   setIsSocketConnected(false);
  });

   newSocket.on("sync_global_state", (state) => {
     const currentRole = sessionStorage.getItem("panitia_role") || userRole || "";
     const isRunnerAdminUser = ["runner_admin", "master", "admin"].includes(currentRole);
     if (!isRunnerAdminUser && state && state.rambahan) {
       setRambahan(state.rambahan);
     }
     if (state && typeof state.allowRunnerManualRambahan !== "undefined") {
       setAllowManualRambahan(!!state.allowRunnerManualRambahan);
     }
   });

   newSocket.on("global_state_changed", (state) => {
     const currentRole = sessionStorage.getItem("panitia_role") || userRole || "";
     const isRunnerAdminUser = ["runner_admin", "master", "admin"].includes(currentRole);
     if (!isRunnerAdminUser && state && state.rambahan) {
       setRambahan(state.rambahan);
     }
     if (state && typeof state.allowRunnerManualRambahan !== "undefined") {
       setAllowManualRambahan(!!state.allowRunnerManualRambahan);
     }
   });

  setSocket(newSocket);

  return () => {
   newSocket.disconnect();
  };
 }, [isAuthenticated, userRole]);

 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  const storedRole = sessionStorage.getItem("panitia_role") || "";
  if (storedRole) {
    setUserRole(storedRole);
    if (["runner_admin", "master", "admin"].includes(storedRole)) {
      setAllowManualRambahan(true);
      setTargetRambahan("ALL");
      setRambahan("Cek Semua");
    }
  }

  if (storedPin) {
     const loginTime = parseInt(sessionStorage.getItem("panitia_login_time") || "0");
     if (Date.now() - loginTime > 24 * 60 * 60 * 1000) {
       sessionStorage.removeItem("panitia_pin");
       sessionStorage.removeItem("panitia_nama");
       sessionStorage.removeItem("panitia_role");
       sessionStorage.removeItem("panitia_login_time");
       alert("Sesi login Anda telah kedaluwarsa (1 Hari). Silakan login kembali.");
       window.location.reload();
       return;
     }
   fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "runner"}),
   })
    .then(async (res) => {
     if (res.ok) {
      const data = await res.json().catch(() => ({}));
      const role = data.role || (storedPin === "082026" ? "master" : "runner");
      sessionStorage.setItem("panitia_role", role);
      setUserRole(role);
      if (["runner_admin", "master", "admin"].includes(role)) {
        setAllowManualRambahan(true);
        setTargetRambahan("ALL");
        setRambahan("Cek Semua");
      }
      setIsAuthenticated(true);
     } else {
      sessionStorage.removeItem("panitia_pin");
      sessionStorage.removeItem("panitia_nama");
      sessionStorage.removeItem("panitia_role");
     }
    })
    .finally(() => setIsAuthChecking(false));
  } else {
   setIsAuthChecking(false);
  }
 }, []);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsLoggingIn(true);
  setPinError("");
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "runner"}),
   });

   const data = await res.json();

    if (res.ok && data.success) {
     sessionStorage.setItem("panitia_pin", inputPin);
     sessionStorage.setItem("panitia_login_time", Date.now().toString());
     if (data.nama) sessionStorage.setItem("panitia_nama", data.nama);
     const role = data.role || (inputPin === "082026" ? "master" : "runner");
     sessionStorage.setItem("panitia_role", role);
     setUserRole(role);
     if (["runner_admin", "master", "admin"].includes(role)) {
      setAllowManualRambahan(true);
      setTargetRambahan("ALL");
      setRambahan("Cek Semua");
     }
     
     setIsAuthenticated(true);
     setPinError("");
    } else {
    setPinError(data.message || "PIN salah");
    setInputPin("");
   }
  } catch (err) {
   setPinError("Gagal terhubung ke server");
  } finally {
   setIsLoggingIn(false);
  }
 };

 const [cameras, setCameras] = useState<{id: string, label: string}[]>([]);
 const [cameraIndex, setCameraIndex] = useState(0);

 const startScanner = async (idx?: number) => {
  if (scannerRef.current?.isScanning) return;
  try {
   if (!scannerRef.current) {
    scannerRef.current = new Html5Qrcode("qr-runner");
   }

   // Ambil daftar kamera SETELAH izin diberikan (getCameras memicu permission request)
   let camList = cameras;
   if (camList.length === 0) {
    try {
     camList = await Html5Qrcode.getCameras();
     setCameras(camList);
     // Pilih kamera belakang: cari label "back/environment", fallback ke index terakhir
     let backIdx = camList.findIndex(c =>
      c.label.toLowerCase().includes("back") ||
      c.label.toLowerCase().includes("environment") ||
      c.label.toLowerCase().includes("belakang")
     );
     if (backIdx === -1) backIdx = camList.length > 1 ? camList.length - 1 : 0;
     if (idx === undefined) {
      idx = backIdx;
      setCameraIndex(backIdx);
     }
    } catch (e) {}
   }

   const targetIdx = idx !== undefined ? idx : cameraIndex;
   const cam = camList[targetIdx];

   try {
    // Pakai deviceId spesifik - ini cara paling ampuh, tidak bisa salah kamera
    if (cam?.id) {
     await scannerRef.current.start(
      cam.id,
      { fps: 10 },
      (decodedText) => handleQrSuccess(decodedText),
      (err) => {},
     );
    } else {
     // Fallback kalau getCameras gagal
     await scannerRef.current.start(
      { facingMode: "environment" },
      { fps: 10 },
      (decodedText) => handleQrSuccess(decodedText),
      (err) => {},
     );
    }
   } catch (e1) {
    try {
     await scannerRef.current.start(
      { facingMode: "environment" },
      { fps: 10 },
      (decodedText) => handleQrSuccess(decodedText),
      (err) => {},
     );
    } catch (e2) {}
   }
  } catch (err: any) {
   if (!err?.toString().includes("already under transition")) {
    console.error("Failed to start scanner:", err);
   }
  }
 };

 const stopScanner = async () => {
  if (scannerRef.current && scannerRef.current.isScanning) {
   try {
    await scannerRef.current.stop();
   } catch (err: any) {
    if (!err?.toString().includes("already under transition")) {
     console.error("Gagal menghentikan kamera", err);
    }
   }
  }
 };

 const startPhotoCamera = async (idx = cameraIndex) => {
  try {
   let stream;
   const cam = cameras[idx];
   
   try {
    const constraints = cam?.id
     ? { video: { deviceId: { exact: cam.id } } }
     : { video: { facingMode: "environment" } };
    stream = await navigator.mediaDevices.getUserMedia(constraints);
   } catch (e) {
    try {
     stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
    } catch (e2) {
     stream = await navigator.mediaDevices.getUserMedia({ video: true });
    }
   }
   
   if (videoRef.current) {
    videoRef.current.srcObject = stream;
   }
   streamRef.current = stream;
  } catch (err) {
   console.error("Error accessing camera for photo", err);
   setUploadError("Tidak dapat mengakses kamera untuk mengambil foto.");
  }
 };

  const stopPhotoCamera = () => {
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    let timer: any;
    if (isAuthenticated) {
      if (scanMode === "qr") {
        stopPhotoCamera();
        timer = setTimeout(() => {
          startScanner();
        }, 150);
      } else if (scanMode === "photo") {
        stopScanner();
        timer = setTimeout(() => {
          startPhotoCamera();
        }, 150);
      } else {
        stopScanner();
        stopPhotoCamera();
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
      stopScanner();
      stopPhotoCamera();
    };
  }, [isAuthenticated, scanMode]);

 const handleQrSuccess = async (encodedText: string) => {
  try {
   // 1. Dekripsi Sandi Geser (Caesar -3)
   let decrypted = "";
   for (let i = 0; i < encodedText.length; i++) {
    const charCode = encodedText.charCodeAt(i);
    if (charCode >= 65 && charCode <= 90) { // A-Z
     decrypted += String.fromCharCode(((charCode - 65 - 3 + 26) % 26) + 65);
    } else if (charCode >= 97 && charCode <= 122) { // a-z
     decrypted += String.fromCharCode(((charCode - 97 - 3 + 26) % 26) + 97);
    } else {
     decrypted += encodedText.charAt(i);
    }
   }
   
   // Fallback buat backwards compatibility dengan Base64 JSON lama
   let parts = decrypted.split("*");
   
   if (parts.length < 2 || parts[0] !== "SS26") { 
     try {
       const decodedString = atob(encodedText);
       const oldParts = decodedString.split("||");
       if (oldParts.length >= 2 && oldParts[0] === "SANGSAKALA2026") {
         const dataString = oldParts.slice(1).join("||");
         try {
           const jsonData = JSON.parse(dataString);
           parts = ["SS26", jsonData.id || "", jsonData.n || "", jsonData.kat || "", (jsonData.t || "").toUpperCase(), ""];
         } catch (e) {
           parts = [];
         }
       }
     } catch(e) {
       // Not base64, ignore
     }
   }

   if (parts.length >= 2 && parts[0] === "SS26") {
    let rawTahap = "";
    let idPeserta = "";
    let _kategori = "";
    let _ssId = "";
    let _nama = "";
    let _arrow = "";

    idPeserta = parts[1] || "";
    _nama = parts[2] || "";
    _kategori = parts[3] || "";
    rawTahap = parts[4] || "";
    _arrow = parts[5] || ""; // Ambil arrow jika ada

    // Bersihkan jika rawTahap mengandung pipe '|'
    let cleanTahap = rawTahap;
    if (rawTahap.includes("|")) {
      const splitT = rawTahap.split("|");
      cleanTahap = splitT[0].trim();
      if (!_arrow && splitT[1]) {
        _arrow = splitT[1].trim();
      }
    }

    setScannedId(idPeserta);
    setKategori(_kategori);
    setSsId(_ssId);
    setScannedName(_nama);

    if (cleanTahap.toUpperCase().includes("KUALIFIKASI")) {
      setTahapan("KUALIFIKASI");
    } else if (cleanTahap.toUpperCase().includes("ELIMINASI")) {
      setTahapan("ELIMINASI");
    } else {
      setTahapan(cleanTahap);
    }

    setArrowCount(_arrow ? String(_arrow).trim() : "");

    setScannedError("");
    await stopScanner();

    // Suara tet dan sebut nama
    playBeep("scan");
    if (_nama) speakName(_nama);

    // Skip form, go straight to photo
    setScanMode("photo");
   } else {
    playBeep("error");
    setScannedError("QR Code tidak dikenali (Salah format/Kunci).");
   }
  } catch (err) {
   playBeep("error");
   setScannedError("Gagal membaca QR Code.");
  }
 };

  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;

      // Batasi resolusi maksimal 1280px agar upload dari venue cepat dan hemat kuota
      const MAX_WIDTH = 1280;
      let w = video.videoWidth || 1280;
      let h = video.videoHeight || 720;
      if (w > MAX_WIDTH) {
        h = Math.round((h * MAX_WIDTH) / w);
        w = MAX_WIDTH;
      }

      canvas.width = w;
      canvas.height = h;

      const context = canvas.getContext("2d");
      if (context) {
        context.drawImage(video, 0, 0, w, h);
        // Kualitas JPEG 0.75 menghasilkan gambar ~200-300KB (jauh lebih ringan dari ~3.5MB namun angka tetap sangat tajam)
        const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
        setPhotoBase64(dataUrl);
        const currentRole = sessionStorage.getItem("panitia_role") || userRole || "";
        const isRunnerAdminUser = ["runner_admin", "master", "admin"].includes(currentRole);
        const tag = isRunnerAdminUser
          ? (targetRambahan === "ALL" || rambahan.includes("Semua") ? "ALL" : `R${targetRambahan || 1}`)
          : "Scorecard";

        setPhotoName(
          "Score_" +
            scannedId +
            "_" +
            tahapan +
            "_" +
            tag +
            "_" +
            Date.now() +
            ".jpg",
        );
        setScanMode("preview");
      }
    }
  };

 const [bgUploadError, setBgUploadError] = useState<{
  id: string;
  name: string;
  msg: string;
   } | null>(null);

 const handleSubmitScorecard = () => {
  if (!scannedId || !photoBase64 || !kategori) return;

  const storedName = sessionStorage.getItem("panitia_nama") || "Runner";
  const storedRole = sessionStorage.getItem("panitia_role") || userRole || "";
  const isRunnerAdminUser = ["runner_admin", "master", "admin"].includes(storedRole);
  const finalRunnerName = isRunnerAdminUser ? `${storedName} (Admin Runner)` : storedName;
  const effectiveArrow = arrowCount ? Number(arrowCount) || 6 : 6;

  // Formulasikan tahapan & targetRambahan
  let submissionTahapan = tahapan;
  let finalTargetRambahan: number | "ALL" | undefined = undefined;

  if (isRunnerAdminUser) {
    if (targetRambahan === "ALL" || rambahan.toLowerCase().includes("semua")) {
      submissionTahapan = `${tahapan} - Cek Semua`;
      finalTargetRambahan = "ALL";
    } else {
      const effectiveR = (!rambahan || rambahan.includes("Menunggu")) ? "Rambahan 1" : rambahan;
      submissionTahapan = `${tahapan} - ${effectiveR}`;
      const numMatch = effectiveR.match(/\d+/);
      finalTargetRambahan = numMatch ? Number(numMatch[0]) : (typeof targetRambahan === "number" ? targetRambahan : 1);
    }
  } else {
    // Regular runner: Tidak mencantumkan rambahan spesifik
    submissionTahapan = tahapan;
    finalTargetRambahan = undefined;
  }

  // Siapkan data untuk dikirim
  const payload = {
   pin: sessionStorage.getItem("panitia_pin"),
   runnerName: finalRunnerName,
   runnerRole: isRunnerAdminUser ? "runner_admin" : "runner",
   targetRambahan: finalTargetRambahan,
   idPeserta: scannedId,
   namaPeserta: scannedName,
   kategori,
   tahapan: submissionTahapan,
   arrowCount: effectiveArrow,
   ssId: ssId,
   fileBase64: photoBase64,
   mimeType: photoMimeType,
   fileName: photoName,
  };

  const currentId = scannedId;
  const currentName = scannedName;

  // Jalankan fetch secara asinkron di latar belakang
  const uploadTask = async () => {
   try {
    const res = await fetch("/api/runner-upload", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify(payload),
    });

    const result = await res.json();
    if (result.success || result.status === "success") {
     playBeep("success");
     toast.success(`Scorecard ${currentName} (${currentId}) berhasil diunggah!`);
     
     // Emit to existing Socket connection
     try {
       if (socket && socket.connected) {
         socket.emit("new_queue_item", {
           idPeserta: currentId,
           namaPeserta: currentName,
           kategori: kategori,
           tahapan: submissionTahapan,
           targetRambahan: finalTargetRambahan,
           isRunnerAdmin: isRunnerAdminUser,
           runnerRole: isRunnerAdminUser ? "runner_admin" : "runner",
           arrow: arrowCount,
           arrowCount: arrowCount,
         });
       }
     } catch (err) {
       console.error("Socket error", err);
     }
    } else {
     playBeep("error");
     setBgUploadError({
      id: currentId,
      name: currentName,
      msg: result.message || "Gagal menyimpan scorecard",
     });
    }
   } catch (err: any) {
    playBeep("error");
    setBgUploadError({
     id: currentId,
     name: currentName,
     msg: err.message || "Terjadi kesalahan sistem/koneksi saat mengunggah",
    });
   }
  };

  // 1. Panggil fungsinya tanpa ditunggu (fire and forget)
  uploadTask();

  // 2. Beri notifikasi instan dan langsung reset UI agar Runner bisa kabur!
  toast.info(
   `Mengunggah data ${currentName}... Silakan lanjut scan berikutnya!`,
  );
  resetScanner();
 };

 const resetScanner = () => {
  setScannedId("");
  setPhotoBase64("");
  setUploadError("");
  setArrowCount("");
  setScanMode("qr");
 };

 if (isAuthChecking)
  return (
   <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center">
    Memuat...
   </div>
  );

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
     <h2 className="text-3xl font-bold text-white mb-2">Runner</h2>
     <p className="text-gray-400 mb-8">
      Masukkan PIN untuk mengakses Runner.
     </p>
     <form onSubmit={handleLogin} className="space-y-4">
      <input
       type="password"
       inputMode="numeric"
       pattern="[0-9]*"
       maxLength={6}
       value={inputPin}
       onChange={(e) => setInputPin(e.target.value.replace(/[^0-9]/g, ""))}
       className={`w-full text-center text-3xl tracking-widest px-4 py-3 border ${pinError ? 'border-red-500' : 'border-gray-600'} rounded-lg bg-gray-700 text-white placeholder-gray-500 focus:border-blue-500 focus:outline-none`}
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

 const toggleCamera = async () => {
  if (cameras.length <= 1) return;
  const nextIdx = (cameraIndex + 1) % cameras.length;
  setCameraIndex(nextIdx);
  
  if (scanMode === "qr") {
   await stopScanner();
   startScanner(nextIdx);
  } else if (scanMode === "photo") {
   await stopPhotoCamera();
   startPhotoCamera(nextIdx);
  }
 };

 return (
    <div className="h-screen h-[100dvh] max-h-[100dvh] bg-gray-900 flex flex-col overflow-hidden select-none">
     <div className="p-3 sm:p-4 bg-gray-800 text-white flex justify-between items-center shadow-md z-30 flex-shrink-0">
        <h1 className="font-bold text-base sm:text-lg">Runner Score</h1>
        <div className="flex gap-2">
          <button
           onClick={loadHistory}
           className="text-xs bg-blue-600 px-3 py-1.5 rounded hover:bg-blue-700 font-medium">
           History
          </button>
          <button
           onClick={() => {
            sessionStorage.removeItem("panitia_pin");
            setIsAuthenticated(false);
           }}
           className="text-xs bg-red-600 px-3 py-1.5 rounded hover:bg-red-700 font-medium">
           Logout
          </button>
        </div>
     </div>

    {showHistory && (
      <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
        <div className="bg-gray-800 w-full max-w-2xl rounded-xl border border-gray-700 flex flex-col max-h-[80vh]">
          <div className="p-4 border-b border-gray-700">
            <div className="flex justify-between items-center mb-3">
             <h2 className="text-white font-bold text-lg">History Runner</h2>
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

    <div className="flex-1 min-h-0 w-full flex flex-col items-center justify-center relative overflow-hidden bg-black" onDoubleClick={toggleCamera}>
     <div
      className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center ${scanMode === "qr" ? "block" : "hidden"}`}>
     <style
      dangerouslySetInnerHTML={{
       __html: `
            #qr-runner video {
              object-fit: cover !important;
              width: 100% !important;
              height: 100% !important;
            }
          `,
      }}
     />
     <div
      id="qr-runner"
      className="w-full h-full overflow-hidden bg-black relative"
     />
      {isRunnerAdmin ? (
        <div className="absolute top-4 left-4 right-4 z-30 bg-black/90 rounded-xl p-3 border-2 border-amber-500 shadow-xl flex flex-col items-center">
          <div className="flex items-center justify-between w-full mb-1">
            <label className="text-amber-400 text-xs font-black uppercase tracking-wider flex items-center gap-1.5">
              <span>🛡️ ADMIN RUNNER</span>
              <div className={`w-2 h-2 rounded-full ${isSocketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            </label>
            <button
              onClick={() => setShowRambahanPicker(!showRambahanPicker)}
              className="text-[10px] text-amber-200 font-bold bg-amber-900/80 hover:bg-amber-800 px-2 py-0.5 rounded border border-amber-600 transition-colors">
              {showRambahanPicker ? "Tutup" : "✏️ Pilih Target"}
            </button>
          </div>

          <div 
            onClick={() => setShowRambahanPicker(!showRambahanPicker)}
            className="w-full cursor-pointer text-center py-1 hover:opacity-90 transition-opacity">
            {targetRambahan === "ALL" || rambahan.includes("Semua") ? (
              <span className="text-xs font-black bg-amber-500 text-slate-950 px-3 py-1 rounded-full shadow inline-block tracking-wide">
                🔍 Cek Semua Rambahan (Full Review)
              </span>
            ) : (
              <span className="text-sm font-extrabold text-amber-300">
                ✏️ Target Koreksi: {rambahan}
              </span>
            )}
          </div>

          {showRambahanPicker && (
            <div className="mt-2 pt-2 border-t border-gray-700 w-full flex flex-col gap-2 animate-in fade-in">
              <button
                onClick={() => {
                  setRambahan("Cek Semua");
                  setTargetRambahan("ALL");
                  setShowRambahanPicker(false);
                  toast.info("Mode disetel: Cek Semua Rambahan (Full Scorecard Review)");
                }}
                className={`w-full py-2 px-3 rounded-lg text-xs font-bold border transition-all flex items-center justify-center gap-2 ${
                  targetRambahan === "ALL" || rambahan.includes("Semua")
                    ? "bg-amber-500 text-slate-950 border-amber-300 shadow ring-2 ring-amber-400"
                    : "bg-amber-950/60 text-amber-300 border-amber-700 hover:bg-amber-900/60"
                }`}>
                <span>🔍</span> Periksa Semua Rambahan (Full Review)
              </button>
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => {
                  const rLabel = `Rambahan ${num}`;
                  const isSel = targetRambahan === num;
                  return (
                    <button
                      key={num}
                      onClick={() => {
                        setRambahan(rLabel);
                        setTargetRambahan(num);
                        setShowRambahanPicker(false);
                        toast.info(`Target koreksi disetel ke ${rLabel}`);
                      }}
                      className={`text-xs py-2 px-1 rounded font-bold border transition-all ${
                        isSel
                          ? "bg-blue-600 text-white border-blue-400 shadow ring-1 ring-blue-300"
                          : "bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700"
                      }`}>
                      R{num}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="absolute top-4 left-4 right-4 z-30 bg-black/80 backdrop-blur-sm rounded-xl px-4 py-2.5 border border-blue-500/50 shadow-lg flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold text-white tracking-wide">🏃 Runner Scanner</span>
            <span className="text-[10px] bg-blue-900/60 text-blue-300 px-2 py-0.5 rounded border border-blue-700/50 font-semibold">Aktif</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-gray-300">
            <div className={`w-2 h-2 rounded-full ${isSocketConnected ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
            <span className="text-[11px] font-medium">{isSocketConnected ? 'Online' : 'Offline'}</span>
          </div>
        </div>
      )}

     <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[90vmin] h-[90vmin] max-w-[600px] max-h-[600px] border-2 border-dashed border-white/50 rounded-xl z-20 pointer-events-none transition-all duration-300">
      <div className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
      <div className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
      <div className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
      <div className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
     </div>

     <div className="absolute bottom-16 left-0 right-0 text-center px-4 z-20 pointer-events-none">
      <p className="bg-black/70 text-white p-3 rounded-lg text-sm inline-block shadow-lg border border-white/10">
       Arahkan QR Code E-Ticket atau Kartu ke area kotak
      </p>
     </div>

     <div className="absolute bottom-4 left-0 right-0 text-center px-4 z-20 pointer-events-none">
      {scannedError && (
       <div className="bg-red-500/90 text-white p-3 rounded-lg text-sm max-w-sm mx-auto shadow-lg animate-bounce">
        {scannedError}
       </div>
      )}
     </div>
    </div>

    <div
     className={
      "absolute inset-0 w-full h-full flex flex-col items-center justify-center " +
      (scanMode === "photo" ? "block" : "hidden")
     }>
     <div className="absolute top-4 left-4 right-4 z-20 bg-black/70 p-3 rounded-lg border border-blue-500/50">
      <h3 className="font-bold text-blue-400">
       {scannedName ? `${scannedName} (${scannedId})` : scannedId}
      </h3>
      <p className="text-xs text-gray-300">{formatKategori(kategori)}</p>
      <p className="text-xs text-gray-300 font-bold">
       {tahapan}
       {isRunnerAdmin ? (
         targetRambahan === "ALL" || rambahan.includes("Semua") ? (
           <span className="text-amber-400 font-extrabold ml-1.5">• 🔍 Cek Semua</span>
         ) : (
           <span className="text-amber-400 font-bold ml-1.5">• ✏️ {rambahan}</span>
         )
       ) : null}
       {arrowCount ? ` • ${arrowCount} Arrow` : ""}
      </p>
      <p className="text-xs text-gray-400 mt-1 italic">
       Ambil foto kertas scorecard dengan jelas
      </p>
     </div>

     <video
      ref={videoRef}
      autoPlay
      playsInline
      className="w-full h-full object-cover"
     />
     <canvas
      ref={canvasRef}
      className="hidden"
     />

     <div className="absolute bottom-10 left-0 right-0 flex justify-center z-20 gap-4 px-4">
      <button
       onClick={() => setScanMode("qr")}
       className="bg-gray-700 text-white px-6 py-4 rounded-full shadow-lg border-2 border-gray-500 font-bold">
       🔙
      </button>
      <button
       onClick={capturePhoto}
       className="bg-blue-600 text-white px-10 py-4 rounded-full shadow-lg border-4 border-white font-bold text-lg flex items-center">
       📸
      </button>
     </div>
    </div>

    {scanMode === "preview" && (
     <div className="absolute inset-0 w-full h-full flex flex-col p-2.5 sm:p-4 bg-gray-900 z-30 overflow-hidden">
      {/* Header Info */}
      <div className="bg-gray-800 rounded-lg p-2.5 sm:p-3 border border-gray-700 flex-shrink-0 shadow">
       <div className="flex justify-between items-start">
        <div className="pr-2 min-w-0 flex-1">
         <h3 className="text-sm sm:text-base font-bold text-white leading-tight">Preview Foto Scorecard</h3>
         <p className="text-xs sm:text-sm text-blue-400 font-semibold mt-0.5 truncate">
          {scannedName ? `${scannedName} (${scannedId})` : scannedId} - {formatKategori(kategori)}
         </p>
        </div>
        {isRunnerAdmin ? (
          <span className={`text-[10px] sm:text-xs font-bold px-2 py-0.5 rounded border shrink-0 ${
            targetRambahan === "ALL" || rambahan.includes("Semua")
              ? "bg-amber-500 text-slate-950 border-amber-400 shadow font-black"
              : "bg-blue-900/60 text-blue-300 border-blue-700/50"
          }`}>
           {targetRambahan === "ALL" || rambahan.includes("Semua") ? "🔍 Cek Semua" : rambahan}
          </span>
        ) : (
          <span className="text-[10px] sm:text-xs bg-gray-800 text-gray-300 font-semibold px-2 py-0.5 rounded border border-gray-700 shrink-0">
           {tahapan}
          </span>
        )}
       </div>
       <p className="text-[11px] text-gray-400 mt-0.5">
        {tahapan} {arrowCount ? `• ${arrowCount} Arrow` : ""}
       </p>
      </div>

      {/* Image Preview Container - shrinkable, fits in viewport without scrolling */}
      <div className="flex-1 min-h-0 w-full bg-black rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center relative my-2">
       <img
        src={photoBase64}
        alt="Preview"
        className="w-full h-full max-h-full max-w-full object-contain pointer-events-none"
       />
      </div>

      {uploadError && (
       <div className="mb-2 p-2 bg-red-900/60 border border-red-700 text-red-200 rounded-lg text-xs text-center flex-shrink-0">
        {uploadError}
       </div>
      )}

      {/* Buttons - anchored at bottom within view */}
      <div className="grid grid-cols-2 gap-3 flex-shrink-0 pb-1 sm:pb-2">
       <button
        onClick={() => setScanMode("photo")}
        className="bg-gray-700 hover:bg-gray-600 text-white font-bold py-3 px-4 rounded-xl text-sm sm:text-base transition-colors flex items-center justify-center gap-1.5 shadow active:scale-[0.98]">
        <span>🔄</span> Foto Ulang
       </button>
       <button
        onClick={handleSubmitScorecard}
        disabled={isUploading}
        className="bg-green-600 hover:bg-green-700 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-sm sm:text-base shadow-lg transition-colors flex items-center justify-center gap-1.5 active:scale-[0.98]">
        {isUploading ? (
         <>
          <span className="inline-block animate-spin">⏳</span> Mengunggah...
         </>
        ) : (
         <>
          <span>📤</span> Kirim Data
         </>
        )}
       </button>
      </div>
     </div>
    )}

    {scanMode === "success" && (
     <div className="w-full max-w-sm mx-4 bg-white rounded-xl shadow-xl p-6 sm:p-8 text-center animate-in fade-in z-10">
      <div className="text-green-500 text-5xl sm:text-6xl mb-3 sm:mb-4">✅</div>
      <h2 className="text-xl sm:text-2xl font-bold text-gray-800">Terkirim!</h2>
      <p className="text-gray-600 text-sm sm:text-base mb-6">
       Scorecard sudah masuk antrean Data Entry.
      </p>
      <button
       onClick={resetScanner}
       className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-lg shadow transition-colors">
       Scan Peserta Berikutnya
      </button>
     </div>
    )}
    {bgUploadError && (
     <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-2xl p-6 text-center animate-in zoom-in-95">
       <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg
         className="w-8 h-8 text-red-600"
         fill="none"
         stroke="currentColor"
         viewBox="0 0 24 24">
         <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path>
        </svg>
       </div>
       <h2 className="text-xl font-bold text-gray-900 mb-2">
        Gagal Mengunggah!
       </h2>
       <p className="text-gray-600 text-sm mb-1">
        Data:{" "}
        <strong className="text-gray-900">
         {bgUploadError.name} ({bgUploadError.id})
        </strong>
       </p>
       <p className="text-red-600 text-sm mb-6 bg-red-50 p-3 rounded-lg border border-red-100">
        {bgUploadError.msg}
       </p>

       <button
        onClick={() => setBgUploadError(null)}
        className="w-full bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-gray-800 transition-colors">
        Tutup & Lanjutkan
       </button>
      </div>
     </div>
    )}
   </div>
  </div>
 );
}
