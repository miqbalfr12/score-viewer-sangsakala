"use client";

import React, {useState, useEffect, useRef} from "react";
import {Html5Qrcode} from "html5-qrcode";

export default function RunnerPage() {
 const [isAuthenticated, setIsAuthenticated] = useState(false);
 const [inputPin, setInputPin] = useState("");
 const [pinError, setPinError] = useState(false);
 const [isAuthChecking, setIsAuthChecking] = useState(true);

 const [scanMode, setScanMode] = useState<"qr" | "form" | "photo" | "preview" | "success">("qr");
 const [scannedId, setScannedId] = useState("");
 const [scannedError, setScannedError] = useState("");

 const [kategori, setKategori] = useState("");
 const [tahapan, setTahapan] = useState("KUALIFIKASI");
 const [rambahan, setRambahan] = useState("Rambahan 1");
 
 const [photoBase64, setPhotoBase64] = useState("");
 const [photoMimeType, setPhotoMimeType] = useState("image/jpeg");
 const [photoName, setPhotoName] = useState("");

 const [isUploading, setIsUploading] = useState(false);
 const [uploadError, setUploadError] = useState("");
 
 const scannerRef = useRef<Html5Qrcode | null>(null);
 const videoRef = useRef<HTMLVideoElement | null>(null);
 const streamRef = useRef<MediaStream | null>(null);
 const canvasRef = useRef<HTMLCanvasElement | null>(null);

 useEffect(() => {
  const storedPin = sessionStorage.getItem("panitia_pin");
  if (storedPin) {
   fetch("/api/verify-pin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: storedPin })
   }).then(res => {
    if (res.ok) setIsAuthenticated(true);
    else sessionStorage.removeItem("panitia_pin");
   }).finally(() => setIsAuthChecking(false));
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
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ pin: inputPin })
   });

   if (res.ok) {
    sessionStorage.setItem("panitia_pin", inputPin);
    setIsAuthenticated(true);
    setPinError(false);
   } else {
    setPinError(true);
    setInputPin("");
   }
  } catch (err) {
   setPinError(true);
  } finally {
   setIsLoggingIn(false);
  }
 };

 const startScanner = async () => {
  try {
   if (!scannerRef.current) {
    scannerRef.current = new Html5Qrcode("qr-runner");
   }
   await scannerRef.current.start(
    { facingMode: "environment" },
    { 
     fps: 15,
     videoConstraints: {
      width: { ideal: 1280 },
      height: { ideal: 720 }
     }
    },
    (decodedText) => handleQrSuccess(decodedText),
    (err) => {}
   );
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

 const startPhotoCamera = async () => {
  try {
   const stream = await navigator.mediaDevices.getUserMedia({
    video: {facingMode: "environment"},
   });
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
  if (streamRef.current) {
   streamRef.current.getTracks().forEach((track) => track.stop());
   streamRef.current = null;
  }
 };

 useEffect(() => {
  if (isAuthenticated) {
   if (scanMode === "qr") {
    stopPhotoCamera();
    startScanner();
   } else if (scanMode === "photo") {
    stopScanner();
    startPhotoCamera();
   } else {
    stopScanner();
    stopPhotoCamera();
   }
  }

  return () => {
   stopScanner();
   stopPhotoCamera();
  };
 }, [isAuthenticated, scanMode]);

 const handleQrSuccess = async (encodedText: string) => {
  try {
   const decodedString = atob(encodedText);
   const parts = decodedString.split("||");

   if (parts.length >= 2 && parts[0] === "SANGSAKALA2026") {
    const qrData = parts[1].split("_");
    if (qrData.length < 3) throw new Error("Format QR tidak lengkap.");

    const rawTahap = qrData[0].toUpperCase();
    const idPeserta = qrData[1];
    const _kategori = qrData[2];

    setScannedId(idPeserta);
    setKategori(_kategori);

    if (rawTahap.includes("KUALIFIKASI")) setTahapan("KUALIFIKASI");
    else if (rawTahap.includes("ELIMINASI")) setTahapan("ELIMINASI");
    else setTahapan(rawTahap);

    setScannedError("");
    setScanMode("form");
    return;
   }
  } catch (err) {
   // Proceed to check fallback
  }

  try {
   const pin = sessionStorage.getItem("panitia_pin");
   const decodeRes = await fetch("/api/decode-qr", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ encryptedData: encodedText, pin })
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
   if (payload.id) {
    setScannedId(payload.id);
    setKategori(""); 
    setScannedError("");
    setScanMode("form");
    return;
   }
  } catch (fallbackErr: any) {
   setScannedError("QR Code tidak dikenali: " + (fallbackErr.message || ""));
   setTimeout(() => setScannedError(""), 3000);
  }
 };

 const capturePhoto = () => {
  if (videoRef.current && canvasRef.current) {
   const video = videoRef.current;
   const canvas = canvasRef.current;

   canvas.width = video.videoWidth;
   canvas.height = video.videoHeight;

   const context = canvas.getContext("2d");
   if (context) {
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
    setPhotoBase64(dataUrl);
    setPhotoName("Score_" + scannedId + "_" + tahapan + "_" + rambahan + "_" + Date.now() + ".jpg");
    setScanMode("preview");
   }
  }
 };

 const handleSubmitScorecard = async () => {
  if (!scannedId || !photoBase64 || !kategori) return;

  setIsUploading(true);
  setUploadError("");

  try {
   const pin = sessionStorage.getItem("panitia_pin");
   const res = await fetch("/api/runner-upload", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
     pin,
     idPeserta: scannedId,
     kategori,
     tahapan: tahapan + " - " + rambahan,
     fileBase64: photoBase64,
     mimeType: photoMimeType,
     fileName: photoName,
    }),
   });

   const result = await res.json();
   if (result.success) {
    setScanMode("success");
   } else {
    setUploadError(result.message || "Gagal menyimpan scorecard");
   }
  } catch (err: any) {
   setUploadError(err.message || "Terjadi kesalahan sistem");
  } finally {
   setIsUploading(false);
  }
 };

 const resetScanner = () => {
  setScannedId("");
  setPhotoBase64("");
  setUploadError("");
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
   <div className="min-h-screen bg-gray-900 flex items-center justify-center px-4">
    <div className="max-w-md w-full bg-white p-8 rounded-xl shadow-lg text-center">
     <h2 className="text-2xl font-bold text-gray-900 mb-2">
      Akses Runner Lapangan
     </h2>
     <p className="text-gray-500 mb-6">Masukkan PIN untuk mengakses sistem.</p>
     <form
      onSubmit={handleLogin}
      className="space-y-4">
      <input
       type="password"
       maxLength={6}
       value={inputPin}
       onChange={(e) => setInputPin(e.target.value)}
       className="w-full text-center text-3xl tracking-widest px-4 py-3 border rounded-lg"
       autoFocus
      />
      {pinError && <p className="text-red-500 text-sm">PIN salah.</p>}
      <button
       type="submit"
       disabled={inputPin.length < 4 || isLoggingIn}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg hover:bg-blue-700">
       {isLoggingIn ? "Memproses..." : "Buka Akses"}
      </button>
     </form>
    </div>
   </div>
  );
 }

 return (
  <div className="min-h-screen bg-gray-900 flex flex-col">
   <div className="p-4 bg-gray-800 text-white flex justify-between items-center shadow-md z-30">
    <h1 className="font-bold">Runner Score</h1>
    <button
     onClick={() => {
      sessionStorage.removeItem("panitia_pin");
      window.location.reload();
     }}
     className="text-xs bg-red-600 px-3 py-1 rounded">
     Logout
    </button>
   </div>

   <div className="flex-1 flex flex-col items-center justify-center relative overflow-hidden bg-black">
    <div className={`absolute inset-0 w-full h-full flex flex-col items-center justify-center ${scanMode === "qr" ? "block" : "hidden"}`}>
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

     <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-[90vmin] h-[90vmin] max-w-[600px] max-h-[600px] border-2 border-dashed border-white/50 rounded-xl z-20 pointer-events-none transition-all duration-300">
      <div className="absolute top-0 left-0 w-12 h-12 border-t-4 border-l-4 border-blue-500 rounded-tl-lg"></div>
      <div className="absolute top-0 right-0 w-12 h-12 border-t-4 border-r-4 border-blue-500 rounded-tr-lg"></div>
      <div className="absolute bottom-0 left-0 w-12 h-12 border-b-4 border-l-4 border-blue-500 rounded-bl-lg"></div>
      <div className="absolute bottom-0 right-0 w-12 h-12 border-b-4 border-r-4 border-blue-500 rounded-br-lg"></div>
     </div>

     <div className="absolute bottom-8 left-0 right-0 text-center px-4 z-20">
      <p className="bg-black/70 text-white p-3 rounded-lg text-sm inline-block shadow-lg border border-white/10">
       Arahkan QR Code E-Ticket atau Kartu ke area kotak
      </p>
      {scannedError && (
       <div className="mt-4 bg-red-500/90 text-white p-3 rounded-lg text-sm max-w-sm mx-auto shadow-lg animate-bounce">
        {scannedError}
       </div>
      )}
     </div>
    </div>

    {scanMode === "form" && (
     <div className="w-full max-w-md bg-white rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in p-6 z-10">
      <h2 className="text-xl font-bold text-gray-800 border-b pb-2 mb-4">
       Lengkapi Data
      </h2>
      <p className="text-sm text-gray-600 mb-4">
       Peserta: <strong className="text-blue-600">{scannedId}</strong>
      </p>

      <div className="space-y-4">
       <div>
        <label className="block text-sm font-medium text-gray-700">
         Kategori
        </label>
        <input
         type="text"
         required
         value={kategori}
         onChange={(e) => setKategori(e.target.value)}
         placeholder="Contoh: Dewasa Putra"
         className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900"
        />
       </div>
       <div className="grid grid-cols-2 gap-4">
        <div>
         <label className="block text-sm font-medium text-gray-700">
          Tahapan
         </label>
         <select
          value={tahapan}
          onChange={(e) => setTahapan(e.target.value)}
          className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900">
          <option value="KUALIFIKASI">KUALIFIKASI</option>
          <option value="ELIMINASI">ELIMINASI</option>
         </select>
        </div>
        <div>
         <label className="block text-sm font-medium text-gray-700">
          Rambahan
         </label>
         <select
          value={rambahan}
          onChange={(e) => setRambahan(e.target.value)}
          className="mt-1 w-full border rounded-md px-3 py-2 text-gray-900">
          <option value="Rambahan 1">Rambahan 1</option>
          <option value="Rambahan 2">Rambahan 2</option>
          <option value="Rambahan 3">Rambahan 3</option>
          <option value="Rambahan 4">Rambahan 4</option>
          <option value="Rambahan 5">Rambahan 5</option>
          <option value="Rambahan 6">Rambahan 6</option>
          <option value="Elim Rambahan 1">Elim Rambahan 1</option>
          <option value="Elim Rambahan 2">Elim Rambahan 2</option>
          <option value="Elim Rambahan 3">Elim Rambahan 3</option>
         </select>
        </div>
       </div>

       <div className="pt-4">
        <button
         onClick={() => setScanMode("photo")}
         disabled={!kategori || !tahapan || !rambahan}
         className="w-full bg-blue-600 text-white font-bold py-4 rounded-lg hover:bg-blue-700 disabled:opacity-50 text-lg">
         Lanjut Foto Scorecard &rarr;
        </button>
       </div>
      </div>
     </div>
    )}

    <div className={"absolute inset-0 w-full h-full flex flex-col items-center justify-center " + (scanMode === "photo" ? "block" : "hidden")}>
     <div className="absolute top-4 left-4 right-4 z-20 bg-black/70 p-3 rounded-lg border border-blue-500/50">
      <h3 className="font-bold text-blue-400">
       {scannedId}
      </h3>
      <p className="text-xs text-gray-300">{kategori}</p>
      <p className="text-xs text-gray-300 font-bold">{tahapan} - {rambahan}</p>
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
       onClick={() => setScanMode("form")}
       className="bg-gray-700 text-white px-6 py-4 rounded-full shadow-lg border-2 border-gray-500 font-bold">
       Kembali
      </button>
      <button
       onClick={capturePhoto}
       className="bg-blue-600 text-white px-10 py-4 rounded-full shadow-lg border-4 border-white font-bold text-lg flex items-center">
       Y" Jepret
      </button>
     </div>
    </div>

    {scanMode === "preview" && (
     <div className="w-full h-full flex flex-col p-4 bg-gray-900 z-10 relative">
      <div className="bg-gray-800 rounded-xl p-4 mb-4 border border-gray-700 flex-shrink-0">
       <h3 className="text-lg font-bold text-white">
        Preview Foto Scorecard
       </h3>
       <p className="text-sm text-blue-400 mt-1">
        {scannedId} ? {kategori}
       </p>
       <p className="text-xs text-gray-400">
        {tahapan} - {rambahan}
       </p>
      </div>

      <div className="flex-1 bg-black rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center relative">
       <img
        src={photoBase64}
        alt="Preview"
        className="max-h-full max-w-full object-contain"
       />
      </div>

      {uploadError && (
       <div className="mt-4 p-3 bg-red-900/50 text-red-200 rounded-lg text-sm text-center">
        {uploadError}
       </div>
      )}

      <div className="grid grid-cols-2 gap-4 mt-4 flex-shrink-0">
       <button
        onClick={() => setScanMode("photo")}
        className="bg-gray-700 text-white font-bold py-4 rounded-lg hover:bg-gray-600">
        Foto Ulang
       </button>
       <button
        onClick={handleSubmitScorecard}
        disabled={isUploading}
        className="bg-green-600 text-white font-bold py-4 rounded-lg hover:bg-green-700 disabled:opacity-50">
        {isUploading ? "Mengunggah..." : "Kirim Data"}
       </button>
      </div>
     </div>
    )}

    {scanMode === "success" && (
     <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-8 text-center animate-in fade-in z-10">
      <div className="text-green-500 text-6xl mb-4">o.</div>
      <h2 className="text-2xl font-bold text-gray-800">Terkirim!</h2>
      <p className="text-gray-600 mb-6">
       Scorecard sudah masuk antrean Data Entry.
      </p>
      <button
       onClick={resetScanner}
       className="w-full bg-blue-600 text-white font-bold py-3 rounded-lg">
       Scan Peserta Berikutnya
      </button>
     </div>
    )}
   </div>
  </div>
 );
}
