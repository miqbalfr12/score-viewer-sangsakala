"use client";

import React, {useEffect, useState} from "react";
import { toast } from "sonner";
import {CheckCircle, XCircle} from "lucide-react";
import Link from "next/link";
import QRCode from "qrcode";

export default function ParticipantDashboard({id}: {id: string}) {
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 const [uploading, setUploading] = useState(false);
 const [error, setError] = useState("");
 const [qrCode, setQrCode] = useState("");
 const [activeTab, setActiveTab] = useState("kualifikasi");

 const fetchDashboard = async () => {
  try {
   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id}),
   });
   const result = await res.json();
   if (result.success) {
    setData(result.data);
    generateQR(result.data.participants[0]);
   } else {
    setError(result.message);
   }
  } catch (err: any) {
   setError(err.message);
  } finally {
   setLoading(false);
  }
 };

 const generateQR = async (p: any) => {
  try {
   const payloadObj = {
    id: p["ID Peserta"],
    nama: p["Nama Atlet"],
    klub: p["Klub"] || p["Kontingen"],
    kategori: p["Kategori"],
    ssId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
   };
   
   const res = await fetch("/api/generate-qr-string", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payloadObj)
   });
   const { encryptedStr } = await res.json();
   
   if (encryptedStr) {
    const url = await QRCode.toDataURL(encryptedStr, {
     errorCorrectionLevel: "M",
     margin: 1,
     width: 200,
    });
    setQrCode(url);
   }
  } catch (e) {
   console.error(e);
  }
 };

 useEffect(() => {
  fetchDashboard();
 }, [id]);

 const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;

  setUploading(true);
  setError("");

  try {
   // Kompresi gambar di client sebelum kirim
   const compressImage = (file: File): Promise<string> => {
     return new Promise((resolve, reject) => {
       const reader = new FileReader();
       reader.readAsDataURL(file);
       reader.onload = (event) => {
         const img = new Image();
         img.src = event.target?.result as string;
         img.onload = () => {
           const canvas = document.createElement("canvas");
           const MAX_WIDTH = 800;
           const MAX_HEIGHT = 800;
           let width = img.width;
           let height = img.height;

           if (width > height) {
             if (width > MAX_WIDTH) {
               height *= MAX_WIDTH / width;
               width = MAX_WIDTH;
             }
           } else {
             if (height > MAX_HEIGHT) {
               width *= MAX_HEIGHT / height;
               height = MAX_HEIGHT;
             }
           }

           canvas.width = width;
           canvas.height = height;
           const ctx = canvas.getContext("2d");
           ctx?.drawImage(img, 0, 0, width, height);
           // Format to JPEG with 0.7 quality
           const dataUrl = canvas.toDataURL("image/jpeg", 0.7);
           resolve(dataUrl);
         };
         img.onerror = (err) => reject(err);
       };
       reader.onerror = (err) => reject(err);
     });
   };

   const base64 = await compressImage(file);

   const res = await fetch("/api/upload-bukti", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
     orderId: data.orderId,
     fileBase64: base64,
     mimeType: "image/jpeg",
     fileName: `Bukti_${data.orderId}_${file.name}.jpg`,
    }),
   });
   
   // Handle HTML error responses (like 413 Payload Too Large) gracefully
   if (!res.ok) {
     const text = await res.text();
     if (text.includes("Request Entity Too Large") || res.status === 413) {
       throw new Error("Ukuran file masih terlalu besar (Maksimal 4MB).");
     }
     try {
       const result = JSON.parse(text);
       throw new Error(result.message || "Gagal mengunggah bukti.");
     } catch (e) {
       throw new Error(`Server Error (${res.status}): ${text.substring(0, 50)}`);
     }
   }

   const result = await res.json();
   if (result.success) {
    toast.success("Bukti berhasil diunggah! Menunggu validasi panitia.");
    fetchDashboard(); // Refresh data
   } else {
    setError(result.message);
   }
  } catch (err: any) {
   setError("Gagal mengunggah bukti: " + err.message);
  } finally {
   setUploading(false);
  }
 };

 if (loading)
  return <div className="text-center p-8">Memuat data peserta...</div>;
 if (error)
  return <div className="text-center text-red-600 p-8">Error: {error}</div>;
 if (!data) return null;

 const isLunas = data.statusTagihan?.toLowerCase() === "lunas";
 const hasBukti = data.buktiUrl && data.buktiUrl.trim() !== "";
 const p = data.participants[0]; // Info peserta individu

 const getDirectImageUrl = (url: string) => {
  if (!url) return "";
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match && match[1]) {
   return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w500`;
  }
  return url;
 };

 const currentStatus = data.statusTagihan?.toLowerCase() || "";

 let statusText = "Menunggu Pembayaran";
 let boxClasses = "bg-yellow-50 border-yellow-200";
 let titleClasses = "text-yellow-800";
 let pClasses = "text-yellow-700";

 if (currentStatus === "lunas") {
  statusText = "Lunas";
  boxClasses = "bg-green-50 border-green-200";
  titleClasses = "text-green-800";
  pClasses = "text-green-700";
 } else if (currentStatus === "ditolak") {
  statusText = "Bukti Pembayaran Ditolak";
  boxClasses = "bg-red-50 border-red-200";
  titleClasses = "text-red-800";
  pClasses = "text-red-700";
 } else if (
  currentStatus === "menunggu validasi" ||
  currentStatus === "revisi bukti" ||
  (hasBukti && currentStatus !== "lunas")
 ) {
  statusText = "Menunggu Validasi";
  boxClasses = "bg-blue-50 border-blue-200";
  titleClasses = "text-blue-800";
  pClasses = "text-blue-700";
 }

 return (
  <div className="p-6 bg-white rounded-xl shadow-sm border border-gray-100">
   <div className="flex items-center space-x-4 mb-6">
    <div className="h-20 w-20 bg-gray-200 rounded-full flex items-center justify-center text-gray-500 font-bold text-xl overflow-hidden shrink-0">
     {p["Foto"] ? (
      <img
       src={getDirectImageUrl(p["Foto"])}
       alt="Foto"
       className="w-full h-full object-cover"
      />
     ) : (
      "FOTO"
     )}
    </div>
    <div>
     <h2 className="text-2xl font-bold text-gray-800">
      {p["Nama Atlet"] || p["Name"] || p["Nama Peserta"]} ({p["ID Peserta"]})
     </h2>
     <p className="text-gray-500">
      {p["Klub"] || p["Kontingen"] || data.koordinator}
     </p>
     <span
      className={`inline-block mt-2 px-3 py-1 text-xs font-bold rounded-full ${p["Kehadiran"] === "Hadir" ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"}`}>
      {p["Kehadiran"] === "Hadir" ? "HADIR" : "BELUM HADIR"}
     </span>
    </div>
   </div>

   {!isLunas ? (
    <div className={`border p-4 rounded-lg mb-6 ${boxClasses}`}>
     <h3 className={`text-lg font-bold mb-2 ${titleClasses}`}>
      Status: {statusText}
     </h3>
     <p className={`text-sm mb-2 ${pClasses}`}>
      Total Tagihan:{" "}
      <strong>Rp {Number(data.total).toLocaleString("id-ID")}</strong>
     </p>

     {data.statusTagihan?.toLowerCase() === "ditolak" && (
      <p className="text-sm text-red-600 mb-4 font-medium">
       ❌ Bukti pembayaran Anda ditolak oleh panitia. Harap unggah ulang bukti
       yang valid.
      </p>
     )}

     {hasBukti && data.statusTagihan?.toLowerCase() !== "ditolak" && (
      <div className="mt-4 mb-4">
       <div className="flex items-center space-x-2 text-sm text-green-700 font-medium mb-3">
        <svg
         className="w-5 h-5"
         fill="none"
         stroke="currentColor"
         viewBox="0 0 24 24">
         <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M5 13l4 4L19 7"></path>
        </svg>
        <span>
         Bukti pembayaran telah diterima dan sedang menunggu validasi panitia.
        </span>
       </div>
       <div className="flex items-center gap-3">
        <a
         href={data.buktiUrl}
         target="_blank"
         rel="noreferrer"
         className="text-xs px-3 py-1.5 bg-blue-100 text-blue-700 hover:bg-blue-200 rounded font-medium transition-colors">
         Lihat Bukti Terunggah
        </a>
        <label className="text-xs px-3 py-1.5 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded font-medium cursor-pointer transition-colors">
         Ganti Bukti Transfer
         <input
          type="file"
          accept="image/*"
          onChange={handleUpload}
          disabled={uploading}
          className="hidden"
         />
        </label>
       </div>
      </div>
     )}

     {(!hasBukti || data.statusTagihan?.toLowerCase() === "ditolak") && (
      <div className="mt-4">
       <p className="text-sm text-gray-600 mb-2">
        {data.statusTagihan?.toLowerCase() === "ditolak"
         ? "Silakan unggah bukti transfer yang baru:"
         : "Silakan unggah bukti transfer:"}
       </p>
       {!uploading && (
        <input
         type="file"
         accept="image/*"
         onChange={handleUpload}
         disabled={uploading}
         className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
        />
       )}
      </div>
     )}
     {uploading && (
      <p className="text-xs text-blue-600 mt-2 font-bold animate-pulse">
       Mengunggah file, mohon tunggu...
      </p>
     )}
    </div>
   ) : p["Kehadiran"] === "Hadir" ? (
    <div className="mb-6 flex flex-col items-center p-4 border border-green-200 bg-green-50 rounded-lg">
     <h3 className="text-lg font-bold text-green-800">Peserta Telah Hadir</h3>
     <p className="text-sm text-green-600 mt-1">
      Absensi berhasil diverifikasi
     </p>
    </div>
   ) : (
    <div className="mb-6 flex flex-col items-center p-4 border border-blue-200 bg-blue-50 rounded-lg">
     <h3 className="text-lg font-bold text-blue-800 mb-2">E-Ticket Tersedia</h3>
     {qrCode ? (
      <img
       src={qrCode}
       alt="QR Code"
       className="w-40 h-40 border-4 border-white rounded shadow-sm"
      />
     ) : (
      <div className="w-40 h-40 bg-gray-200 animate-pulse rounded"></div>
     )}
     <p className="text-xs text-center text-blue-600 mt-2">
      Tunjukkan QR ini saat daftar ulang
     </p>
    </div>
   )}

   {isLunas && (
    <div className="border-b border-gray-200 mb-4 mt-8">
     <ul className="flex flex-wrap -mb-px text-sm font-medium text-center text-gray-500">
      <li className="mr-2">
       <button
        onClick={() => setActiveTab("kualifikasi")}
        className={`inline-block p-4 rounded-t-lg ${activeTab === "kualifikasi" ? "text-blue-600 border-b-2 border-blue-600 active" : "border-b-2 border-transparent hover:text-gray-600 hover:border-gray-300"}`}>
        Kualifikasi
       </button>
      </li>
      <li className="mr-2">
       <button
        onClick={() => setActiveTab("eliminasi")}
        className={`inline-block p-4 rounded-t-lg ${activeTab === "eliminasi" ? "text-blue-600 border-b-2 border-blue-600 active" : "border-b-2 border-transparent hover:text-gray-600 hover:border-gray-300"}`}>
        Eliminasi
       </button>
      </li>
      <li className="mr-2">
       <button
        onClick={() => setActiveTab("aduan")}
        className={`inline-block p-4 rounded-t-lg ${activeTab === "aduan" ? "text-blue-600 border-b-2 border-blue-600 active" : "border-b-2 border-transparent hover:text-gray-600 hover:border-gray-300"}`}>
        Aduan (Bagan)
       </button>
      </li>
     </ul>
    </div>
   )}
   {isLunas && (
    <div className="py-6">
     {activeTab === "kualifikasi" && (
      <div className="text-center text-gray-500">
       <p>Belum ada skor kualifikasi yang tercatat untuk turnamen ini.</p>
      </div>
     )}
     {activeTab === "eliminasi" && (
      <div className="text-center text-gray-500">
       <p>Babak eliminasi belum dimulai atau data belum tersedia.</p>
      </div>
     )}
     {activeTab === "aduan" && (
      <div className="text-center text-gray-500">
       <p>Bagan aduan (head-to-head) belum tersedia untuk saat ini.</p>
      </div>
     )}
    </div>
   )}
  </div>
 );
}
