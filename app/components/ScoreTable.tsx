"use client";

import React, {useState, useMemo} from "react";
import { motion } from "framer-motion";

export type RambahanData = {
 nomor: number;
 arrows: (string | number)[];
 totalRambahan: string | number;
};

export type PesertaData = {
 gelombang: string;
 bantalan: string;
 gbt?: string;
 nama: string;
 kontingen: string;
 totalSkor: string | number;
 rank: string | number;
 rambahanData: RambahanData[];
};

type Props = {
 data: PesertaData[];
 title?: string;
};

// Tipe data untuk menyimpan konfigurasi sorting
type SortConfig = {
 key: keyof PesertaData | "originalIndex";
 direction: "asc" | "desc";
} | null;

export default function ScoreTable({data, title}: Props) {
 // Simpan index asli agar row yang di-expand tidak tertukar saat urutan berubah
 const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());
 const [sortConfig, setSortConfig] = useState<SortConfig>({ key: "totalSkor", direction: "desc" });

 const toggleRow = (originalIndex: number) => {
  const newSet = new Set(expandedRows);
  if (newSet.has(originalIndex)) {
   newSet.delete(originalIndex);
  } else {
   newSet.add(originalIndex);
  }
  setExpandedRows(newSet);
 };

 // Fungsi untuk mengurutkan data (berjalan otomatis setiap ada perubahan sortConfig atau data)
 const sortedData = useMemo(() => {
  // 1. Sisipkan originalIndex agar kolom "No. Urut" tetap sesuai dengan data asli dari Excel
  let sortableItems = data.map((item, index) => ({
   ...item,
   originalIndex: index + 1,
  }));

  if (sortConfig !== null) {
   sortableItems.sort((a, b) => {
    let aValue = a[sortConfig.key] ?? "";
    let bValue = b[sortConfig.key] ?? "";

    // Penanganan khusus untuk angka (Total Skor & Rank)
    if (sortConfig.key === "totalSkor" || sortConfig.key === "rank") {
     // Bersihkan string dari huruf untuk mendapatkan angkanya (misal Rank "Kalkulasi" jadi NaN)
     const numA = parseInt(aValue.toString().replace(/\D/g, ""), 10);
     const numB = parseInt(bValue.toString().replace(/\D/g, ""), 10);

     // Jika hasilnya bukan angka, anggap nilainya paling besar (999999) agar pindah ke bawah saat asc
     const validA = isNaN(numA) ? 999999 : numA;
     const validB = isNaN(numB) ? 999999 : numB;

     if (validA < validB) return sortConfig.direction === "asc" ? -1 : 1;
     if (validA > validB) return sortConfig.direction === "asc" ? 1 : -1;
     return 0;
    }

    // Komparasi natural untuk teks dan angka (membantu sorting Bantalan seperti 1A vs 10A)
    const strA = (aValue || "").toString().toLowerCase();
    const strB = (bValue || "").toString().toLowerCase();
    const cmp = strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });
    return sortConfig.direction === "asc" ? cmp : -cmp;
   });
  }
  return sortableItems;
 }, [data, sortConfig]);

 // Fungsi penanda arah sorting saat klik header
 const requestSort = (key: keyof PesertaData | "originalIndex") => {
  let direction: "asc" | "desc" = "asc";
  if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
   direction = "desc";
  }
  setSortConfig({key, direction});
 };

 // Icon pembantu agar user tahu kolom sedang disortir ke arah mana
 const getSortIcon = (key: keyof PesertaData | "originalIndex") => {
  if (!sortConfig || sortConfig.key !== key) return " ↕ ";
  return sortConfig.direction === "asc" ? " ↑ " : " ↓";
 };

 if (data.length === 0) {
  return (
   <div className="p-8 text-center text-gray-500 font-medium bg-white shadow-lg border border-gray-300">
    Data tidak ditemukan atau belum tersedia.
   </div>
  );
 }

 // CSS Class yang sama untuk semua header agar mudah diklik
 const headerClass =
  "p-3 text-center border border-red-700 font-bold whitespace-nowrap cursor-pointer hover:bg-red-700 transition-colors select-none";

 return (
  <div className="overflow-x-auto bg-white shadow-lg border border-gray-300 rounded-lg">
   <table className="min-w-full border-collapse">
    <thead className="bg-red-600 text-white">
     <tr>
      <th className={headerClass} onClick={() => requestSort("rank")}>
       Rank <span className="text-red-300 text-xs ml-1">{getSortIcon("rank")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("originalIndex")}>
       No. Urut <span className="text-red-300 text-xs ml-1">{getSortIcon("originalIndex")}</span>
      </th>
      <th className={headerClass} onClick={() => requestSort("nama")}>
       Nama Peserta <span className="text-red-300 text-xs ml-1">{getSortIcon("nama")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("kontingen")}>
       Asal Kontingen <span className="text-red-300 text-xs ml-1">{getSortIcon("kontingen")}</span>
      </th>
      <th className={`${headerClass} md:hidden`} onClick={() => requestSort("bantalan")}>
       G-BT <span className="text-red-300 text-xs ml-1">{getSortIcon("bantalan")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("gelombang")}>
       Gel <span className="text-red-300 text-xs ml-1">{getSortIcon("gelombang")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("bantalan")}>
       Bantalan <span className="text-red-300 text-xs ml-1">{getSortIcon("bantalan")}</span>
      </th>
      <th className={headerClass} onClick={() => requestSort("totalSkor")}>
       Skor <span className="text-red-300 text-xs ml-1">{getSortIcon("totalSkor")}</span>
      </th>
      <th className="p-3 text-center border border-red-700 w-8">
      </th>
     </tr>
    </thead>

    {sortedData.map((peserta, indexBarisTerurut) => {
     const isExpanded = expandedRows.has(peserta.originalIndex);

     return (
      <motion.tbody
       layout
       initial={{ opacity: 0, y: 20 }}
       animate={{ opacity: 1, y: 0 }}
       transition={{ type: "spring", stiffness: 300, damping: 30 }}
       key={peserta.originalIndex}
       className="text-gray-800 text-sm md:text-base">
         <tr
          onClick={() => toggleRow(peserta.originalIndex)}
          className={`cursor-pointer transition-colors ${
           indexBarisTerurut % 2 === 0 ? "bg-white" : "bg-red-50"
          } hover:bg-red-100 group`}>
          {/* Rank */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-bold text-red-600 bg-red-50/50">
           {peserta.rank || "-"}
          </td>
          {/* No Urut (Desktop) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center hidden md:table-cell">
           {peserta.originalIndex}
          </td>
          {/* Nama */}
          <td className="p-3 border border-gray-300 whitespace-nowrap font-semibold">
           {peserta.nama || "-"}
          </td>
          {/* Kontingen (Desktop) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap hidden md:table-cell">
           {peserta.kontingen || "-"}
          </td>
          {/* G-BT (Mobile) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center text-xs md:hidden font-mono">
           {peserta.gbt && peserta.gbt !== "-"
             ? peserta.gbt
             : (peserta.bantalan && peserta.bantalan.includes("-")
               ? peserta.bantalan
               : (peserta.gelombang && peserta.bantalan && peserta.gelombang !== "-" && peserta.bantalan !== "-"
                 ? `${peserta.gelombang}-${peserta.bantalan}`
                 : (peserta.bantalan && peserta.bantalan !== "-" ? peserta.bantalan : (peserta.gelombang || "-"))))}
          </td>
          {/* Gelombang (Desktop) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center hidden md:table-cell">
           {peserta.gelombang || "-"}
          </td>
          {/* Bantalan (Desktop) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-bold hidden md:table-cell">
           {peserta.bantalan && peserta.bantalan.includes("-")
             ? peserta.bantalan.split("-").slice(1).join("-")
             : (peserta.bantalan || "-")}
          </td>
          {/* Skor */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-bold text-red-700">
           {peserta.totalSkor || "0"}
          </td>
          {/* Icon Expand */}
          <td className="p-3 border border-gray-300 text-center text-gray-400 group-hover:text-red-600 transition-colors w-8">
           <svg className={`w-5 h-5 mx-auto transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
           </svg>
          </td>
         </tr>

        {/* EXPANDED ROW (Sub-Table) DENGAN ANIMASI */}
        <tr className="bg-gray-100 shadow-inner">
         <td
          colSpan={9}
          className="p-0 border-0">
          {/* Pembungkus Animasi Grid */}
          <div
           className={`grid transition-all duration-300 ease-in-out ${
            isExpanded
             ? "grid-rows-[1fr] opacity-100"
             : "grid-rows-[0fr] opacity-0"
           }`}>
           <div className="overflow-hidden">
            {/* Konten Asli (Padding dipindah ke sini agar animasi tidak tersendat) */}
            <div className="p-4 border-b border-gray-300">
             {/* --- EXTRA MOBILE DETAILS --- */}
             <div className="md:hidden flex flex-col gap-2 mb-4 p-3 bg-white border border-gray-200 rounded-md shadow-sm text-sm">
               <div><span className="font-semibold text-gray-500">Asal Kontingen:</span> {peserta.kontingen || "-"}</div>
               <div><span className="font-semibold text-gray-500">Gelombang:</span> {peserta.gelombang || "-"}</div>
               <div><span className="font-semibold text-gray-500">Bantalan:</span> {peserta.bantalan && peserta.bantalan.includes("-") ? peserta.bantalan.split("-").slice(1).join("-") : (peserta.bantalan || "-")}</div>
               <div><span className="font-semibold text-gray-500">G-BT:</span> {peserta.gbt && peserta.gbt !== "-" ? peserta.gbt : (peserta.bantalan && peserta.bantalan.includes("-") ? peserta.bantalan : (peserta.gelombang && peserta.bantalan ? `${peserta.gelombang}-${peserta.bantalan}` : "-"))}</div>
             </div>
             
             <div className="bg-white p-4 rounded-md shadow-sm border border-gray-200">
              <h3 className="font-bold text-red-600 mb-3 border-b pb-2">
               Detail {title || "Kualifikasi"} - {peserta.nama}
              </h3>
              {peserta.rambahanData.length > 0 ? (() => {
               const maxArrows = Math.max(
                 ...peserta.rambahanData.map((r) => (r.arrows ? r.arrows.length : 0)),
                 0
               );
               const arrowCount = maxArrows > 0 ? maxArrows : 6;
               const arrowHeaders = Array.from({ length: arrowCount }, (_, i) => `A${i + 1}`);

               return (
                <div className="overflow-x-auto">
                 <table className="w-full text-sm border-collapse">
                  <thead className="bg-gray-200 text-gray-700">
                   <tr>
                    <th className="p-2 border border-gray-300 text-center w-32">
                     Rambahan Ke-
                    </th>
                    {arrowHeaders.map((hdr, i) => (
                     <th
                      key={i}
                      className="p-2 border border-gray-300 text-center">
                      {hdr}
                     </th>
                    ))}
                    <th className="p-2 border border-gray-300 text-center font-bold w-24">
                     Total
                    </th>
                   </tr>
                  </thead>
                  <tbody>
                   {peserta.rambahanData.map((rambahan, rIdx) => (
                    <tr
                     key={rIdx}
                     className="hover:bg-gray-50">
                     <td className="p-2 border border-gray-300 text-center font-semibold text-gray-600">
                      {rambahan.nomor}
                     </td>
                     {arrowHeaders.map((_, aIdx) => {
                      const score = rambahan.arrows?.[aIdx];
                      return (
                       <td
                        key={aIdx}
                        className="p-2 border border-gray-300 text-center">
                        {score !== undefined && score !== null && score !== "" ? score : "-"}
                       </td>
                      );
                     })}
                     <td className="p-2 border border-gray-300 text-center font-bold text-red-600 bg-red-50">
                      {rambahan.totalRambahan === "" || rambahan.totalRambahan === undefined
                       ? "-"
                       : rambahan.totalRambahan}
                     </td>
                    </tr>
                   ))}
                  </tbody>
                 </table>
                </div>
               );
              })() : (
               <p className="text-gray-500 italic text-center py-2">
                Belum ada data rambahan.
               </p>
              )}
             </div>
            </div>
           </div>
          </div>
         </td>
        </tr>
       </motion.tbody>
      );
     })}
    </table>
   </div>
  );
}
