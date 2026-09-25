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
 evaluationTag?: string | null;
 totalSkor: string | number;
 jmlPlus?: number;
 jml6?: number;
 jml5?: number;
 rank: string | number;
 rambahanData: RambahanData[];
 shootoffScore?: string | null;
 shootoffClosest?: boolean;
 isShootoffDone?: boolean;
 needsShootoff?: boolean;
 shootoffNotes?: string | null;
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
 const [sortConfig, setSortConfig] = useState<SortConfig>({ key: "rank", direction: "asc" });

 const toggleRow = (originalIndex: number) => {
  const newSet = new Set(expandedRows);
  if (newSet.has(originalIndex)) {
   newSet.delete(originalIndex);
  } else {
   newSet.add(originalIndex);
  }
  setExpandedRows(newSet);
 };

 // Cek apakah sudah ada peserta yang memiliki data skor (totalSkor > 0 atau ada rambahan/skor)
 const hasAnyScoreData = useMemo(() => {
  return data.some((item) => {
   const score = typeof item.totalSkor === "number" ? item.totalSkor : parseInt(String(item.totalSkor || "0"), 10);
   if (!isNaN(score) && score > 0) return true;
   if (item.rambahanData && item.rambahanData.some((r) => r.totalRambahan && parseInt(String(r.totalRambahan), 10) > 0)) {
    return true;
   }
   return false;
  });
 }, [data]);

 // Track apakah user sudah pernah klik header tabel secara manual
 const [userHasSortedManually, setUserHasSortedManually] = useState(false);

 // Default effective sort key: Jika ada skor/manual click -> "totalSkor" desc, Jika belum ada skor -> "bantalan" asc
 const effectiveSortConfig = useMemo(() => {
  if (sortConfig && userHasSortedManually) {
   return sortConfig;
  }
  if (hasAnyScoreData) {
   return { key: "totalSkor" as const, direction: "desc" as const };
  }
  return { key: "bantalan" as const, direction: "asc" as const };
 }, [sortConfig, userHasSortedManually, hasAnyScoreData]);

 // Fungsi untuk mengurutkan data (berjalan otomatis setiap ada perubahan sortConfig atau data)
 const sortedData = useMemo(() => {
  // 1. Pakai noUrut / originalIndex permanen dari data jika tersedia
  let sortableItems = data.map((item, index) => ({
   ...item,
   originalIndex: (item as any).originalIndex ?? (item as any).noUrut ?? (index + 1),
  }));

  if (effectiveSortConfig !== null) {
   sortableItems.sort((a, b) => {
    let aValue = a[effectiveSortConfig.key] ?? "";
    let bValue = b[effectiveSortConfig.key] ?? "";

    // Penanganan khusus untuk angka (Total Skor & Rank)
    if (effectiveSortConfig.key === "totalSkor" || effectiveSortConfig.key === "rank") {
     const isTotalSkor = effectiveSortConfig.key === "totalSkor";
     
     // Cek apakah peserta memiliki skor valid
     const hasScoreA = a.totalSkor !== "-" && a.totalSkor !== "" && a.totalSkor !== null && a.totalSkor !== undefined;
     const hasScoreB = b.totalSkor !== "-" && b.totalSkor !== "" && b.totalSkor !== null && b.totalSkor !== undefined;
     
     const numA = hasScoreA ? parseInt(a.totalSkor.toString().replace(/\D/g, ""), 10) : NaN;
     const numB = hasScoreB ? parseInt(b.totalSkor.toString().replace(/\D/g, ""), 10) : NaN;

     const rankNumA = parseInt((a.rank || "").toString().replace(/\D/g, ""), 10);
     const rankNumB = parseInt((b.rank || "").toString().replace(/\D/g, ""), 10);

     // Jika yang di-sort adalah Total Skor
     if (isTotalSkor) {
      if (isNaN(numA) && !isNaN(numB)) return 1; // Unscored (-) selalu paling bawah
      if (!isNaN(numA) && isNaN(numB)) return -1;
      if (isNaN(numA) && isNaN(numB)) {
       return (a.bantalan || "").toString().localeCompare((b.bantalan || "").toString(), undefined, { numeric: true, sensitivity: 'base' });
      }
      
      // Jika dua-duanya punya rank angka murni (Rank 1, 2, 3)
      const validRankA = isNaN(rankNumA) ? 999999 : rankNumA;
      const validRankB = isNaN(rankNumB) ? 999999 : rankNumB;

      // Jika keduanya memiliki peringkat angka resmi (bukan SO), urutkan berdasarkan rank
      if (validRankA !== 999999 && validRankB !== 999999) {
       if (validRankA !== validRankB) return validRankA - validRankB;
      } else if (validRankA !== 999999 && validRankB === 999999) {
       // Peringkat angka resmi (1, 2, 3) selalu lebih atas dari SO yang skornya sama/kurang
       if (numA >= numB) return -1;
      } else if (validRankA === 999999 && validRankB !== 999999) {
       if (numB >= numA) return 1;
      }

      if (numA !== numB) {
       return effectiveSortConfig.direction === "asc" ? numA - numB : numB - numA;
      }
     } else {
      // Jika yang di-sort adalah Rank
      // 1. Peserta yang belum punya skor/rank (-) selalu di paling bawah
      if (isNaN(numA) && !isNaN(numB)) return 1;
      if (!isNaN(numA) && isNaN(numB)) return -1;

      const validRankA = isNaN(rankNumA) ? 999999 : rankNumA;
      const validRankB = isNaN(rankNumB) ? 999999 : rankNumB;

      if (validRankA !== validRankB) {
       return effectiveSortConfig.direction === "asc" ? validRankA - validRankB : validRankB - validRankA;
      }
      // Jika rank sama (misal SO), bandingkan skor terbesar
      if (!isNaN(numA) && !isNaN(numB) && numA !== numB) {
       return numB - numA;
      }
     }

     // Tie breaker: urutkan berdasarkan Bantalan
     const strBantalanA = (a.bantalan || "").toString().toLowerCase();
     const strBantalanB = (b.bantalan || "").toString().toLowerCase();
     return strBantalanA.localeCompare(strBantalanB, undefined, { numeric: true, sensitivity: 'base' });
    }

    // Komparasi natural untuk teks dan angka (membantu sorting Gelombang & Bantalan seperti Gel 1-1A vs Gel 1-10A)
    const strA = (aValue || "").toString().toLowerCase();
    const strB = (bValue || "").toString().toLowerCase();
    const cmp = strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });
    return effectiveSortConfig.direction === "asc" ? cmp : -cmp;
   });
  }
  return sortableItems;
 }, [data, effectiveSortConfig]);

 // Fungsi penanda arah sorting saat klik header
 const requestSort = (key: keyof PesertaData | "originalIndex") => {
  setUserHasSortedManually(true);
  let direction: "asc" | "desc" = "asc";
  if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
   direction = "desc";
  }
  setSortConfig({key, direction});
 };

 // Icon pembantu agar user tahu kolom sedang disortir ke arah mana
 const getSortIcon = (key: keyof PesertaData | "originalIndex") => {
  if (!effectiveSortConfig || effectiveSortConfig.key !== key) return " ↕ ";
  return effectiveSortConfig.direction === "asc" ? " ↑ " : " ↓";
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
           <div className="flex flex-col items-center justify-center gap-1">
            <span>{peserta.rank || "-"}</span>
            {peserta.isShootoffDone && peserta.shootoffScore && (
             <span
              title={`Nilai Panah Shoot-Off: ${peserta.shootoffScore}${peserta.shootoffClosest ? ' (Closest to Center)' : ''}`}
              className="text-[10px] font-black px-1.5 py-0.5 rounded bg-amber-100 text-amber-950 border border-amber-400 shadow-2xs inline-flex items-center gap-0.5 tracking-tight"
             >
              SO: {peserta.shootoffScore}{peserta.shootoffClosest ? "*" : ""}
             </span>
            )}
           </div>
          </td>
          {/* No Urut (Desktop) */}
          <td className="p-3 border border-gray-300 whitespace-nowrap text-center hidden md:table-cell">
           {peserta.originalIndex}
          </td>
          {/* Nama */}
          <td className="p-3 border border-gray-300 whitespace-nowrap">
           <div className="font-semibold">{peserta.nama || "-"}</div>
           {peserta.evaluationTag && peserta.evaluationTag !== "-" && (
             <div className="mt-0.5">
               <span className="inline-block bg-blue-900/10 text-blue-700 border border-blue-500/30 text-[10px] px-1.5 py-0.5 rounded font-bold">
                 🏷️ {peserta.evaluationTag}
               </span>
             </div>
           )}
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
               {(() => {
                const countPlus = peserta.jmlPlus ?? peserta.rambahanData.reduce((acc, r) => acc + (r.arrows || []).filter(a => String(a).trim() === "+" || String(a).trim().toUpperCase() === "X").length, 0);
                const count6 = peserta.jml6 ?? peserta.rambahanData.reduce((acc, r) => acc + (r.arrows || []).filter(a => String(a).trim() === "6").length, 0);
                const count5 = peserta.jml5 ?? peserta.rambahanData.reduce((acc, r) => acc + (r.arrows || []).filter(a => String(a).trim() === "5").length, 0);

                return (
                 <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b pb-2">
                  <h3 className="font-bold text-red-600 text-base">
                   Detail {title || "Kualifikasi"} - {peserta.nama}
                  </h3>
                   {/* Tie-breaker badges: Total, Jml +, Jml 6, Jml 5, Shoot-Off */}
                   <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="bg-red-50 text-red-700 font-bold px-2 py-1 rounded border border-red-200 shadow-xs">
                     Total: {peserta.totalSkor || "0"}
                    </span>
                    <span className="bg-amber-100 text-amber-900 font-bold px-2 py-1 rounded border border-amber-300 shadow-xs flex items-center gap-1">
                     <span>🎯 Jml (+):</span> <span>{countPlus}</span>
                    </span>
                    <span className="bg-blue-50 text-blue-800 font-semibold px-2 py-1 rounded border border-blue-200">
                     Jml (6): {count6}
                    </span>
                    <span className="bg-emerald-50 text-emerald-800 font-semibold px-2 py-1 rounded border border-emerald-200">
                     Jml (5): {count5}
                    </span>
                    {peserta.isShootoffDone && peserta.shootoffScore && (
                     <span className="bg-amber-100 text-amber-950 font-bold px-2 py-1 rounded border border-amber-400 shadow-xs flex items-center gap-1.5">
                      <span>🎯 Nilai SO:</span>
                      <span className="font-extrabold bg-amber-200 px-1.5 py-0.5 rounded text-amber-950">{peserta.shootoffScore}</span>
                      {peserta.shootoffClosest && (
                       <span className="text-[10px] bg-amber-400 text-amber-950 px-1 py-0.2 rounded font-black uppercase tracking-tight">
                        Closest 🎯
                       </span>
                      )}
                      {peserta.shootoffNotes && (
                       <span className="text-[11px] text-amber-800 italic font-normal">({peserta.shootoffNotes})</span>
                      )}
                     </span>
                    )}
                   </div>
                 </div>
                );
               })()}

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
                       const strScore = score !== undefined && score !== null && score !== "" ? String(score).trim() : "-";
                       const isPlus = strScore === "+" || strScore.toUpperCase() === "X";
                       const is6 = strScore === "6";
                       const is5 = strScore === "5";
                       const isMiss = strScore.toUpperCase() === "M";

                       return (
                        <td
                         key={aIdx}
                         className={`p-2 border border-gray-300 text-center whitespace-nowrap ${
                          isPlus
                           ? "bg-amber-50"
                           : is6
                           ? "text-blue-700 font-bold"
                           : is5
                           ? "text-emerald-700 font-bold"
                           : isMiss
                           ? "text-gray-400 italic"
                           : ""
                         }`}>
                         {isPlus ? (
                          <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 font-extrabold text-xs sm:text-sm border border-amber-300 shadow-xs">
                           6 (+)
                          </span>
                         ) : (
                          strScore
                         )}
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
