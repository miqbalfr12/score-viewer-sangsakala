"use client";

import React, {useEffect, useState} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {CheckCircle, XCircle} from "lucide-react";
import {formatKategori} from "@/lib/format";

export default function CollectiveDashboard({id}: {id: string}) {
 const router = useRouter();
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 const [uploading, setUploading] = useState(false);
 const [error, setError] = useState("");
 const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

 const toggleRow = (id: string) => {
  setExpandedRows((prev) => {
   const next = new Set(prev);
   if (next.has(id)) next.delete(id);
   else next.add(id);
   return next;
  });
 };

 const fetchDashboard = async () => {
  try {
   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id}),
   });
   const result = await res.json();
   if (result.success) setData(result.data);
   else setError(result.message);
  } catch (err: any) {
   setError(err.message);
  } finally {
   setLoading(false);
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
  return <div className="text-center p-8">Memuat data kontingen...</div>;
 if (error)
  return <div className="text-center text-red-600 p-8">Error: {error}</div>;
 if (!data) return null;

 const isLunas = data.statusTagihan?.toLowerCase() === "lunas";
 const hasBukti = data.buktiUrl && data.buktiUrl.trim() !== "";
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
   <div className="mb-6">
    <h2 className="text-2xl font-bold text-gray-800">Dashboard Kontingen</h2>
    <p className="text-gray-500">
     Koordinator: {data.koordinator} | Order ID: {data.orderId}
    </p>

    <div className="mt-4">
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
         ⚠️ Bukti pembayaran Anda ditolak oleh panitia. Harap unggah ulang bukti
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
         <p className="text-sm font-medium text-gray-700 mb-2">
          Silakan unggah bukti transfer Anda di sini:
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
     ) : (
      <span className="inline-block mt-2 px-3 py-1 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
       PEMBAYARAN LUNAS
      </span>
     )}
    </div>
   </div>

   <div className="overflow-x-auto mt-6">
    <h3 className="font-bold text-gray-800 mb-3">
     Daftar Atlet ({data.participants.length})
    </h3>
    <table className="w-full text-xs text-left text-gray-500">
     <thead className="text-xs text-gray-700 uppercase bg-gray-50">
      <tr>
       <th className="px-4 py-3 whitespace-nowrap">Nama & ID</th>
       <th className="px-4 py-3 whitespace-nowrap">Kategori</th>
       <th className="px-4 py-3 whitespace-nowrap">No. WA</th>
       <th className="px-4 py-3 whitespace-nowrap">Kontingen</th>
       <th className="px-4 py-3 whitespace-nowrap">Sekolah</th>
       <th className="px-4 py-3 text-center">Aksi</th>
      </tr>
     </thead>
     <tbody className="divide-y divide-gray-100">
       {data.participants.map((p: any, i: number) => {
        const isExpanded = expandedRows.has(p["ID Peserta"]);
        const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "Tanpa Nama";
        const noWA = p["No WhatsApp"] || p["No WA"] || p["No HP"] || p["No Telepon"] || p["WhatsApp"] || "-";
        const kontingen = p["Asal Kontingen"] || p["Kontingen"] || p["Club/Komunitas"] || p["Klub"] || "-";
        const sekolah = p["Asal Sekolah"] || p["Sekolah"] || p["Nama Sekolah"] || "-";
        
        return (
         <React.Fragment key={p["ID Peserta"] || i}>
          <tr
           onClick={() => toggleRow(p["ID Peserta"])}
           className="bg-white hover:bg-gray-50 cursor-pointer transition-colors relative z-10">
           <td className="px-4 py-3">
            <div className="font-bold text-gray-900 text-sm">{nama}</div>
            <div className="text-gray-500 text-[11px]">{p["ID Peserta"]}</div>
           </td>
           <td className="px-4 py-3 text-blue-600 font-medium whitespace-nowrap">{formatKategori(p["Kategori"])}</td>
           <td className="px-4 py-3">{noWA}</td>
           <td className="px-4 py-3">{kontingen}</td>
           <td className="px-4 py-3">{sekolah}</td>
           <td className="px-4 py-3 text-center text-gray-400">
            <span className={`inline-block transition-transform duration-300 ${isExpanded ? "rotate-180" : "rotate-0"}`}>
             ▼
            </span>
           </td>
          </tr>
          <tr className="bg-blue-50/50">
           <td colSpan={6} className="p-0 border-0">
            <div
             className={`grid transition-all duration-300 ease-in-out ${
              isExpanded
               ? "grid-rows-[1fr] opacity-100"
               : "grid-rows-[0fr] opacity-0"
             }`}
            >
             <div className="overflow-hidden">
              <div className="px-4 py-4 border-t border-blue-100/50">
               <div className="flex flex-col md:flex-row justify-between items-center gap-4">
                <div>
                 <p className="text-xs text-gray-500 mb-1">Status Kehadiran:</p>
                 {p["Kehadiran"] === "Hadir" ? (
                  <span className="px-2 py-1 bg-green-100 text-green-700 rounded-md text-xs font-bold inline-block border border-green-200 shadow-sm">
                   HADIR
                  </span>
                 ) : (
                  <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-md text-xs font-bold inline-block border border-gray-200 shadow-sm">
                   BELUM HADIR
                  </span>
                 )}
                </div>
                {isLunas && (
                 <button
                  onClick={(e) => {
                   e.stopPropagation();
                   router.push(`/dashboard?peserta=${p["ID Peserta"]}`);
                  }}
                  className="bg-blue-600 text-white px-4 py-2 rounded-md font-medium hover:bg-blue-700 transition-colors text-xs shadow-md flex items-center gap-2 transform hover:scale-[1.02] active:scale-95">
                  Lihat Dasbor Peserta
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3"></path></svg>
                 </button>
                )}
               </div>
              </div>
             </div>
            </div>
           </td>
          </tr>
         </React.Fragment>
        );
       })}
     </tbody>
    </table>
   </div>
  </div>
 );
}
