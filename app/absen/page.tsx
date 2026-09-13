"use client";

import { io } from "socket.io-client";
import React, {useState, useEffect, useRef} from "react";
import {Html5Qrcode, Html5QrcodeSupportedFormats} from "html5-qrcode";
import {formatKategori} from "@/lib/format";
import {toast} from "sonner"; // If needed later
import {CheckCircle, XCircle} from "lucide-react";

export default function AbsenScannerPage() {
 const playBeep = (type: "scan" | "success" | "error") => {
  try {
   const audioCtx = new (
    window.AudioContext || (window as any).webkitAudioContext
   )();
   const oscillator = audioCtx.createOscillator();
   const gainNode = audioCtx.createGain();
   oscillator.connect(gainNode);
   gainNode.connect(audioCtx.destination);
   if (type === "scan") {
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(800, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
     0.01,
     audioCtx.currentTime + 0.1,
    );
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.1);
   } else if (type === "success") {
    oscillator.type = "triangle";
    oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
     0.01,
     audioCtx.currentTime + 0.5,
    );
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.5);
   } else if (type === "error") {
    oscillator.type = "square";
    oscillator.frequency.setValueAtTime(300, audioCtx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(
     150,
     audioCtx.currentTime + 0.3,
    );
    gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
     0.01,
     audioCtx.currentTime + 0.3,
    );
    oscillator.start(audioCtx.currentTime);
    oscillator.stop(audioCtx.currentTime + 0.3);
   }
  } catch (e) {}
 };

 const speakName = (name: string) => {
  if ("speechSynthesis" in window) {
   window.speechSynthesis.cancel();
   const msg = new SpeechSynthesisUtterance(name);
   msg.lang = "id-ID";
   msg.rate = 1.0;
   window.speechSynthesis.speak(msg);
  }
 };

 // === Auth State ===
 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState(false);
 const [isAuthChecking, setIsAuthChecking] = useState(true);

 // === Scanner State ===
 const [scanMode, setScanMode] = useState<
  "qr" | "fetching" | "photo" | "preview" | "success"
 >("qr");
 const [scannedData, setScannedData] = useState<any>(null);
 const [scannedError, setScannedError] = useState("");

 // === Photo State ===
 const [photoBase64, setPhotoBase64] = useState("");
 const [photoMimeType, setPhotoMimeType] = useState("image/jpeg");
 const [photoName, setPhotoName] = useState("");

 const [isUploading, setIsUploading] = useState(false);
 const [uploadError, setUploadError] = useState("");

 const scannerRef = useRef<Html5Qrcode | null>(null);
 const videoRef = useRef<HTMLVideoElement | null>(null);
 const streamRef = useRef<MediaStream | null>(null);
 const canvasRef = useRef<HTMLCanvasElement | null>(null);

 // === Check Auth on Load ===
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
   // Validate pin silently on load
   fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: storedPin, role: "absen"}),
   })
    .then((res) => {
     if (res.ok) setIsAuthenticated(true);
     else sessionStorage.removeItem("panitia_pin");
    })
    .finally(() => setIsAuthChecking(false));
  } else {
   setIsAuthChecking(false);
  }
 }, []);

 const [isLoggingIn, setIsLoggingIn] = useState(false);

 const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();
  setIsLoggingIn(true);
  try {
   const res = await fetch("/api/verify-pin", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({pin: inputPin, role: "absen"}),
   });

   if (res.ok) {
    sessionStorage.setItem("panitia_pin", inputPin);
      sessionStorage.setItem("panitia_login_time", Date.now().toString());
    setIsAuthenticated(true);
    setPinError(false);
   } else {
    setPinError(true);
    setInputPin("");
   }
  } catch (err) {
   toast.error("Gagal terhubung ke server");
  } finally {
   setIsLoggingIn(false);
  }
 };

 const [cameras, setCameras] = useState<{id: string; label: string}[]>([]);
 const [cameraIndex, setCameraIndex] = useState(0);

 const startQrScanner = async (idx?: number) => {
  if (scannerRef.current?.isScanning) return;
  try {
   if (!scannerRef.current) {
    scannerRef.current = new Html5Qrcode("qr-reader", {
     verbose: false,
     formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
    });
   }

   // getCameras() meminta izin kamera dan mengembalikan label asli
   let camList = cameras;
   if (camList.length === 0) {
    try {
     camList = await Html5Qrcode.getCameras();
     setCameras(camList);
     let backIdx = camList.findIndex(
      (c) =>
       c.label.toLowerCase().includes("back") ||
       c.label.toLowerCase().includes("environment") ||
       c.label.toLowerCase().includes("belakang"),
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
    if (cam?.id) {
     await scannerRef.current.start(
      cam.id,
      {fps: 15},
      (decodedText) => handleQrSuccess(decodedText),
      (error) => {},
     );
    } else {
     await scannerRef.current.start(
      {facingMode: "environment"},
      {fps: 15},
      (decodedText) => handleQrSuccess(decodedText),
      (error) => {},
     );
    }
   } catch (e1) {
    try {
     await scannerRef.current.start(
      {facingMode: "environment"},
      {fps: 15},
      (decodedText) => handleQrSuccess(decodedText),
      (error) => {},
     );
    } catch (e2) {}
   }
  } catch (err) {
   console.error("Gagal memulai kamera", err);
   setScannedError(
    "Kamera tidak dapat diakses. Pastikan Anda telah memberikan izin kamera.",
   );
  }
 };

 const stopQrScanner = async () => {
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
     ? {video: {deviceId: {exact: cam.id}}}
     : {video: {facingMode: "environment"}};
    stream = await navigator.mediaDevices.getUserMedia(constraints);
   } catch (e) {
    try {
     stream = await navigator.mediaDevices.getUserMedia({
      video: {facingMode: "environment"},
     });
    } catch (e2) {
     stream = await navigator.mediaDevices.getUserMedia({video: true});
    }
   }

   if (videoRef.current) {
    videoRef.current.srcObject = stream;
   }
   streamRef.current = stream;
  } catch (err) {
   console.error("Error accessing camera for photo", err);
   setScannedError("Tidak dapat mengakses kamera untuk mengambil foto.");
  }
 };

 const stopPhotoCamera = () => {
  if (streamRef.current) {
   streamRef.current.getTracks().forEach((track) => track.stop());
   streamRef.current = null;
  }
 };

 useEffect(() => {
  if (isAuthenticated) {
   if (scanMode === "qr") {
    stopPhotoCamera();
    startQrScanner();
   } else if (scanMode === "photo") {
    stopQrScanner();
    startPhotoCamera();
   } else {
    stopQrScanner();
    stopPhotoCamera();
   }
  }

  return () => {
   stopQrScanner();
   stopPhotoCamera();
  };
 }, [isAuthenticated, scanMode]);

 const isProcessingQr = useRef(false);

 const handleQrSuccess = async (encryptedPayload: string) => {
  if (isProcessingQr.current) return;
  try {
   isProcessingQr.current = true;

   const pin = sessionStorage.getItem("panitia_pin");
   const decodeRes = await fetch("/api/decode-qr", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({encryptedData: encryptedPayload, pin}),
   });

   const decodeData = await decodeRes.json();
   if (!decodeData.success) {
    if (decodeRes.status === 401) {
     sessionStorage.removeItem("panitia_pin");
     setIsAuthenticated(false);
     throw new Error("Sesi login berakhir. Silakan login ulang.");
    }
    throw new Error(decodeData.message || "QR Code tidak valid.");
   }

   const payload = decodeData.payload;
   if (!payload.id) throw new Error("Format QR tidak dikenali.");

   // If new QR code (has nama, klub), skip fetching
   if (payload.nama && payload.klub) {
    setScannedData(payload);
    setScannedError("");
    playBeep("scan");
    speakName(payload.nama);
    setScanMode("photo");
    isProcessingQr.current = false;
    return;
   }

   // Legacy QR Code -> Fetch details
   setScanMode("fetching");
   await stopQrScanner();

   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id: payload.id}),
   });
   const result = await res.json();

   if (result.success && result.data.participants?.length > 0) {
    const p =
     result.data.participants.find(
      (item: any) =>
       item["ID Peserta"] === payload.id ||
       item["uniqueId"] === payload.id,
     ) || result.data.participants[0];
    payload.nama =
     p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || payload.id;
    payload.klub = p["Klub"] || p["Kontingen"] || result.data.koordinator || "";
    payload.kategori = p["Kategori"] || "";
   } else {
    payload.nama = payload.id;
   }

   setScannedData(payload);
   setScannedError("");
   playBeep("scan");
   speakName(payload.nama);
   setScanMode("photo");
  } catch (err: any) {
   playBeep("error");
   setScannedError(err.message || "QR Code tidak valid.");
   setScanMode("qr");
   setTimeout(() => setScannedError(""), 3000);
  } finally {
   isProcessingQr.current = false;
  }
 };

 const capturePhoto = () => {
  if (videoRef.current && canvasRef.current) {
   const video = videoRef.current;
   const canvas = canvasRef.current;

   // Set canvas dimensions to match video
   canvas.width = video.videoWidth;
   canvas.height = video.videoHeight;

   const context = canvas.getContext("2d");
   if (context) {
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setPhotoBase64(dataUrl);
    setPhotoName(`Absen_${scannedData?.id}_${Date.now()}.jpg`);
    setScanMode("preview");
   }
  }
 };

 const retakePhoto = () => {
  setPhotoBase64("");
  setScanMode("photo");
 };

 const [bgUploadError, setBgUploadError] = useState<{
  id: string;
  name: string;
  msg: string;
 } | null>(null);

 const handleSubmitAbsen = () => {
  if (!scannedData?.id || !photoBase64) return;

  const currentData = scannedData;

  const uploadTask = async () => {
   try {
    const res = await fetch("/api/absen-scanner", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({
      idPeserta: currentData.id,
      fileBase64: photoBase64,
      mimeType: photoMimeType,
      fileName: photoName,
     }),
    });

    const result = await res.json();

    if (result.success || result.status === "success") {
     playBeep("success");
     toast.success(
      `Absensi ${currentData.nama} (${currentData.id}) berhasil dicatat!`,
     );
    } else {
     playBeep("error");
     setBgUploadError({
      id: currentData.id,
      name: currentData.nama || currentData.id,
      msg: result.message || "Gagal menyimpan absensi",
     });
    }
   } catch (err: any) {
    playBeep("error");
    setBgUploadError({
     id: currentData.id,
     name: currentData.nama || currentData.id,
     msg: err.message || "Terjadi kesalahan sistem/koneksi saat mengunggah",
    });
   }
  };

  uploadTask();

  toast.info(
   `Mengunggah foto absensi ${currentData.nama}... Silakan lanjut absen!`,
  );
  resetScanner();
 };

 const resetScanner = () => {
  setScannedData(null);
  setPhotoBase64("");
  setScannedError("");
  setUploadError("");
  setScanMode("qr");
  isProcessingQr.current = false;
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
   <div className="min-h-screen bg-gray-900 flex items-center justify-center text-white">
    Memuat sistem kamera...
   </div>
  );
 }

 // === PIN LOCK SCREEN ===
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
     <h2 className="text-3xl font-bold text-white mb-2">Absensi</h2>
     <p className="text-gray-400 mb-8">
      Masukkan PIN untuk mengakses Absensi.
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
      {pinError && <p className="text-red-400 text-sm font-medium">PIN salah atau akses ditolak.</p>}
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

 const toggleCamera = async () => {
  if (cameras.length <= 1) return;
  const nextIdx = (cameraIndex + 1) % cameras.length;
  setCameraIndex(nextIdx);

  if (scanMode === "qr") {
   await stopQrScanner();
   startQrScanner(nextIdx);
  } else if (scanMode === "photo") {
   await stopPhotoCamera();
   startPhotoCamera(nextIdx);
  }
 };

 return (
  <div className="min-h-screen bg-gray-900 flex flex-col text-white">
   {/* Header */}
   <div className="bg-gray-900 p-4 shadow-md z-10 border-b border-gray-800 flex justify-between items-center">
    <div>
     <h1 className="text-lg font-bold">Scanner Absensi Peserta</h1>
     <p className="text-xs text-gray-400">Pastikan pencahayaan cukup</p>
    </div>
    <button
     onClick={() => {
      sessionStorage.removeItem("panitia_pin");
      setIsAuthenticated(false);
     }}
     className="text-sm bg-red-600 text-white px-3 py-1.5 rounded-lg font-medium hover:bg-red-700">
     Keluar
    </button>
   </div>

   {/* Main Content Area */}
   <div
    className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-black"
    onDoubleClick={toggleCamera}>
    {/* State 1: QR Scanning */}
    <div
     className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center ${scanMode === "qr" ? "block" : "hidden"}`}>
     <style
      dangerouslySetInnerHTML={{
       __html: `
            #qr-reader video {
              object-fit: cover !important;
              width: 100% !important;
              height: 100% !important;
            }
          `,
      }}
     />
     <div
      id="qr-reader"
      className="w-full h-full overflow-hidden bg-black relative"
     />

     <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[90vmin] h-[90vmin] max-w-[600px] max-h-[600px] border-2 border-dashed border-white/50 rounded-xl z-20 pointer-events-none transition-all duration-300">
      <div className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
      <div className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
      <div className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
      <div className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
     </div>

     <div className="absolute bottom-16 left-0 right-0 text-center px-4 z-20 pointer-events-none">
      <p className="bg-black/70 text-white p-3 rounded-lg text-sm inline-block shadow-lg border border-white/10">
       Arahkan QR Code E-Ticket peserta ke area kotak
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

    {/* State 2: Live Camera Photo */}
    <div
     className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center ${scanMode === "photo" ? "block" : "hidden"}`}>
     <div className="absolute top-4 left-4 right-4 z-20 bg-black/70 p-3 rounded-lg border border-blue-500/50">
      <h3 className="font-bold text-blue-400">
       {scannedData?.nama
        ? `${scannedData.nama} (${scannedData.id})`
        : scannedData?.id}
      </h3>
      <p className="text-xs text-gray-300">{scannedData?.klub}</p>
      <p className="text-xs text-gray-300 font-bold">
       {formatKategori(scannedData?.kategori)}
      </p>
      <p className="text-xs text-gray-400 mt-1 italic">
       Ambil foto wajah peserta untuk verifikasi absensi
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

     <div className="absolute bottom-12 left-0 right-0 flex justify-center z-20 gap-4">
      <button
       onClick={resetScanner}
       className="w-16 h-16 rounded-full bg-gray-600 border-4 border-gray-400 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
       <svg
        className="w-8 h-8"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth="2"
         d="M6 18L18 6M6 6l12 12"></path>
       </svg>
      </button>
      <button
       onClick={capturePhoto}
       className="w-20 h-20 rounded-full bg-white border-4 border-gray-300 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
       <div className="w-16 h-16 rounded-full bg-white border-2 border-gray-400"></div>
      </button>
     </div>
    </div>

    {/* State 3: Photo Preview & Submit */}
    <div
     className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center bg-gray-900 ${scanMode === "preview" ? "block" : "hidden"}`}>
     <div className="p-4 w-full h-full flex flex-col">
      <div className="bg-gray-800 rounded-xl p-4 mb-4 border border-gray-700 flex-shrink-0">
       <h3 className="text-lg font-bold text-white">
        {scannedData?.nama
         ? `${scannedData.nama} (${scannedData.id})`
         : scannedData?.id || "Peserta"}
       </h3>
       <p className="text-sm text-blue-400 mt-1">
        {scannedData?.klub} • {formatKategori(scannedData?.kategori)}
       </p>
      </div>

      <div className="flex-1 relative rounded-xl overflow-hidden border-2 border-gray-700 bg-black">
       {photoBase64 ? (
        <img
         src={photoBase64}
         alt="Preview"
         className="w-full h-full object-contain"
        />
       ) : null}
      </div>

      {uploadError && (
       <p className="text-red-400 text-sm text-center mt-4 p-2 bg-red-900/50 rounded-lg">
        {uploadError}
       </p>
      )}

      <div className="mt-6 flex flex-col gap-3 flex-shrink-0 pb-6">
       <button
        onClick={handleSubmitAbsen}
        disabled={isUploading}
        className="w-full bg-blue-600 text-white font-bold py-4 rounded-xl shadow-lg active:bg-blue-700 transition-colors disabled:opacity-50">
        {isUploading ? "Menyimpan Absensi..." : "Konfirmasi Kehadiran"}
       </button>

       <button
        onClick={retakePhoto}
        disabled={isUploading}
        className="w-full bg-gray-700 text-white font-bold py-4 rounded-xl shadow-md active:bg-gray-600 transition-colors disabled:opacity-50">
        Foto Ulang
       </button>
      </div>
     </div>
    </div>

    {/* State 4: Success */}
    {scanMode === "success" && (
     <div className="absolute inset-0 bg-green-600 flex flex-col items-center justify-center z-50 text-center px-4">
      <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-6">
       <svg
        className="w-12 h-12 text-green-600"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth="3"
         d="M5 13l4 4L19 7"></path>
       </svg>
      </div>
      <h2 className="text-3xl font-bold text-white mb-2">Absensi Berhasil!</h2>
      <p className="text-green-100 mb-8">
       {scannedData?.nama
        ? `${scannedData.nama} (${scannedData.id})`
        : scannedData?.id}{" "}
       telah tercatat hadir.
      </p>

      <button
       onClick={resetScanner}
       className="bg-white text-green-700 font-bold py-3 px-8 rounded-full shadow-lg active:bg-gray-100 transition-colors">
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
