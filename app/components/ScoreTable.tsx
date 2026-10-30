"use client";

import React, {useState, useMemo} from "react";
import { motion } from "framer-motion";
import { TacticalOutline } from "./TacticalOutline";
import { normalizeTargetFace, calculateLocalScoresDynamic } from "@/lib/targetFace";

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
 jml10?: number;
 jml9?: number;
 jml8?: number;
 jml7?: number;
 jml6?: number;
 jml5?: number;
 jml4?: number;
 jml3?: number;
 jml2?: number;
 jml1?: number;
 rank: string | number;
 rambahanData: RambahanData[];
 shootoffScore?: string | null;
 shootoffClosest?: boolean;
 isShootoffDone?: boolean;
 isShootoffWinner?: boolean;
 needsShootoff?: boolean;
 shootoffNotes?: string | null;
 fotoCutoutUrl?: string | null;
 fotoUrl?: string | null;
 juaraLabel?: string | null;
};

type Props = {
 data: PesertaData[];
 title?: string;
 targetFaceType?: string;
};

// Tipe data untuk menyimpan konfigurasi sorting
type SortConfig = {
 key: keyof PesertaData | "originalIndex";
 direction: "asc" | "desc";
} | null;

export default function ScoreTable({data, title, targetFaceType}: Props) {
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
   <div className="relative p-8 text-center text-slate-600 dark:text-white/60 font-mono text-sm bg-white dark:bg-[#0E131B] clip-chamfer-card shadow-xl border border-slate-200 dark:border-transparent">
    <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />
    <span className="relative z-10">Data tidak ditemukan atau belum tersedia.</span>
   </div>
  );
 }

 // CSS Class yang sama untuk semua header agar mudah diklik
 const headerClass =
  "p-3.5 text-center border-b border-slate-200 dark:border-white/15 font-mono font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-white/80 whitespace-nowrap cursor-pointer hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-[#FF4655] transition-colors select-none";

 return (
  <div className="relative bg-white dark:bg-[#0E131B] clip-chamfer-card shadow-2xl select-none border border-slate-200 dark:border-transparent">
   <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />
   <div className="overflow-x-auto overflow-y-hidden w-full [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
    <table className="w-full border-collapse relative z-10">
    <thead className="bg-slate-100 dark:bg-[#121820] text-slate-900 dark:text-white">
     <tr>
      <th className={headerClass} onClick={() => requestSort("rank")}>
       Rank <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("rank")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("originalIndex")}>
       No. Urut <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("originalIndex")}</span>
      </th>
      <th className={headerClass} onClick={() => requestSort("nama")}>
       Nama Peserta <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("nama")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("kontingen")}>
       Asal Kontingen <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("kontingen")}</span>
      </th>
      <th className={`${headerClass} md:hidden`} onClick={() => requestSort("bantalan")}>
       G-BT <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("bantalan")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("gelombang")}>
       Gel <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("gelombang")}</span>
      </th>
      <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("bantalan")}>
       Bantalan <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("bantalan")}</span>
      </th>
      <th className={headerClass} onClick={() => requestSort("totalSkor")}>
       Skor <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("totalSkor")}</span>
      </th>
      <th className="p-3 text-center border-b border-slate-200 dark:border-white/15 w-8">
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
       className="text-slate-800 dark:text-white text-sm md:text-base border-b border-slate-200 dark:border-white/5">
         <tr
          onClick={() => toggleRow(peserta.originalIndex)}
          className={`cursor-pointer transition-colors ${
           indexBarisTerurut % 2 === 0 ? "bg-white dark:bg-[#0B0E14]" : "bg-slate-50 dark:bg-[#0F141D]"
          } hover:bg-slate-100 dark:hover:bg-[#161D27] group`}>
          {/* Rank */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center font-bold">
           <div className="flex flex-col items-center justify-center gap-1 font-mono">
            {(() => {
             const rStr = String(peserta.rank || "").trim();
             const isR1 = rStr === "1";
             const isR2 = rStr === "2";
             const isR3 = rStr === "3";

             return (
              <span
               className={`px-2 py-0.5 rounded text-xs md:text-sm font-black ${
                isR1
                 ? "bg-amber-500/20 text-amber-500 dark:text-amber-300 border border-amber-500/40 shadow-[0_0_10px_rgba(245,158,11,0.2)]"
                 : isR2
                 ? "bg-slate-300/30 text-slate-700 dark:bg-slate-400/20 dark:text-slate-200 border border-slate-400/30"
                 : isR3
                 ? "bg-amber-700/20 text-amber-600 dark:text-amber-400 border border-amber-700/30"
                 : "text-slate-600 dark:text-white/70"
               }`}
              >
               {peserta.rank || "-"}
              </span>
             );
            })()}
            {peserta.isShootoffDone && peserta.shootoffScore && (
             <span
              title={`Nilai Panah Shoot-Off: ${peserta.shootoffScore}${peserta.shootoffClosest ? ' (Closest to Center)' : ''}`}
              className="text-[9px] font-black px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 border border-amber-500/40 inline-flex items-center gap-0.5 tracking-tight"
             >
              SO: {peserta.shootoffScore}{peserta.shootoffClosest ? "*" : ""}
             </span>
            )}
           </div>
          </td>
          {/* No Urut (Desktop) */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center font-mono text-xs text-slate-400 dark:text-white/40 hidden md:table-cell">
           {peserta.originalIndex}
          </td>
          {/* Nama */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap">
           <div className="font-semibold text-slate-900 dark:text-white group-hover:text-[#FF4655] transition-colors">{peserta.nama || "-"}</div>
           {peserta.evaluationTag && peserta.evaluationTag !== "-" && (
             <div className="mt-0.5">
               <span className="inline-block bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold">
                 🏷️ {peserta.evaluationTag}
               </span>
             </div>
           )}
          </td>
          {/* Kontingen (Desktop) */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-slate-600 dark:text-white/60 text-xs hidden md:table-cell">
           {peserta.kontingen || "-"}
          </td>
          {/* G-BT (Mobile) */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center text-xs md:hidden font-mono text-slate-700 dark:text-white/70">
           {peserta.gbt && peserta.gbt !== "-"
             ? peserta.gbt
             : (peserta.bantalan && peserta.bantalan.includes("-")
               ? peserta.bantalan
               : (peserta.gelombang && peserta.bantalan && peserta.gelombang !== "-" && peserta.bantalan !== "-"
                 ? `${peserta.gelombang}-${peserta.bantalan}`
                 : (peserta.bantalan && peserta.bantalan !== "-" ? peserta.bantalan : (peserta.gelombang || "-"))))}
          </td>
          {/* Gelombang (Desktop) */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center text-slate-500 dark:text-white/50 font-mono text-xs hidden md:table-cell">
           {peserta.gelombang || "-"}
          </td>
          {/* Bantalan (Desktop) */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center font-mono font-bold text-slate-800 dark:text-white/80 hidden md:table-cell">
           {peserta.bantalan && peserta.bantalan.includes("-")
             ? peserta.bantalan.split("-").slice(1).join("-")
             : (peserta.bantalan || "-")}
          </td>
          {/* Skor */}
          <td className="p-3 border-r border-slate-200 dark:border-white/5 whitespace-nowrap text-center font-mono font-black text-[#FF4655] text-base md:text-lg">
           {peserta.totalSkor || "0"}
          </td>
          {/* Icon Expand */}
          <td className="p-3 text-center text-slate-400 dark:text-white/40 group-hover:text-[#FF4655] transition-colors w-8">
           <svg className={`w-4 h-4 mx-auto transform transition-transform ${isExpanded ? 'rotate-180 text-[#FF4655]' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
           </svg>
          </td>
         </tr>

        {/* EXPANDED ROW (Sub-Table) DENGAN ANIMASI */}
        <tr className="bg-slate-100 dark:bg-[#070A0F]">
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
            {/* Konten Asli Telemetry */}
            <div className="p-4 sm:p-5 border-t border-b border-slate-200 dark:border-white/10">
             {/* --- EXTRA MOBILE DETAILS --- */}
             <div className="md:hidden flex flex-col gap-1.5 mb-4 p-3 bg-white dark:bg-black/40 border border-slate-200 dark:border-white/10 text-xs font-mono text-slate-700 dark:text-white/70">
               <div><span className="text-slate-400 dark:text-white/40">KONTINGEN:</span> {peserta.kontingen || "-"}</div>
               <div><span className="text-slate-400 dark:text-white/40">GELOMBANG:</span> {peserta.gelombang || "-"}</div>
               <div><span className="text-slate-400 dark:text-white/40">BANTALAN:</span> {peserta.bantalan && peserta.bantalan.includes("-") ? peserta.bantalan.split("-").slice(1).join("-") : (peserta.bantalan || "-")}</div>
               <div><span className="text-slate-400 dark:text-white/40">G-BT:</span> {peserta.gbt && peserta.gbt !== "-" ? peserta.gbt : (peserta.bantalan && peserta.bantalan.includes("-") ? peserta.bantalan : (peserta.gelombang && peserta.bantalan ? `${peserta.gelombang}-${peserta.bantalan}` : "-"))}</div>
             </div>
             
              <div className="relative bg-white dark:bg-[#0B0E14] p-4 clip-chamfer-btn shadow-inner border border-slate-200 dark:border-transparent">
               <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/10" />
               {(() => {
                 const tf = normalizeTargetFace(targetFaceType);
                 const allArrows = (peserta.rambahanData || []).flatMap((r) => r.arrows || []).map(String);
                 const dynamicCalc = calculateLocalScoresDynamic(allArrows, tf);
                 const countPlus = peserta.jmlPlus ?? dynamicCalc.jmlPlus;
                 const count10 = peserta.jml10 ?? dynamicCalc.jml10;
                 const count9 = peserta.jml9 ?? dynamicCalc.jml9;
                 const count8 = peserta.jml8 ?? dynamicCalc.jml8;
                 const count6 = peserta.jml6 ?? dynamicCalc.jml6;
                 const count5 = peserta.jml5 ?? dynamicCalc.jml5;
                 const count4 = peserta.jml4 ?? dynamicCalc.jml4;
                 const count2 = peserta.jml2 ?? dynamicCalc.jml2;
                 const count1 = peserta.jml1 ?? dynamicCalc.jml1;

                 return (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 border-b border-slate-200 dark:border-white/10 pb-3">
                   <div>
                    <div className="text-[10px] font-mono text-[#FF4655] tracking-widest uppercase">// TELEMETRY_BREAKDOWN</div>
                    <h3 className="font-display font-bold uppercase text-slate-900 dark:text-white text-base">
                     {title || "Kualifikasi"} — {peserta.nama}
                    </h3>
                   </div>

                   {/* Tie-breaker badges dinamis adaptif 5 target face */}
                   <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                    <span className="relative bg-[#FF4655]/15 text-[#FF4655] font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs">
                     <TacticalOutline variant="btn" className="text-[#FF4655]/40" />
                     <span className="relative z-10">TOTAL: {peserta.totalSkor || "0"}</span>
                    </span>

                    {tf === "MEGA_MENDUNG" ? (
                     <>
                      <span className="relative bg-amber-500/15 text-amber-300 font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs flex items-center gap-1">
                       <TacticalOutline variant="btn" className="text-amber-500/40" />
                       <span className="relative z-10 flex items-center gap-1"><span>🎯 (10):</span> <span>{count10}</span></span>
                      </span>
                      <span className="relative bg-yellow-500/15 text-yellow-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-yellow-500/40" />
                       <span className="relative z-10">(9): {count9}</span>
                      </span>
                      <span className="relative bg-red-500/15 text-red-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-red-500/40" />
                       <span className="relative z-10">(8): {count8}</span>
                      </span>
                     </>
                    ) : tf === "RING_PUTA" ? (
                     <>
                      <span className="relative bg-emerald-500/15 text-emerald-300 font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs flex items-center gap-1">
                       <TacticalOutline variant="btn" className="text-emerald-500/40" />
                       <span className="relative z-10 flex items-center gap-1"><span>🎯 (2):</span> <span>{count2}</span></span>
                      </span>
                      <span className="relative bg-blue-500/15 text-blue-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-blue-500/40" />
                       <span className="relative z-10">(1): {count1}</span>
                      </span>
                     </>
                    ) : tf === "PUTA" ? (
                     <span className="relative bg-emerald-500/15 text-emerald-300 font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs flex items-center gap-1">
                      <TacticalOutline variant="btn" className="text-emerald-500/40" />
                      <span className="relative z-10 flex items-center gap-1"><span>🎯 Kena (1):</span> <span>{count1}</span></span>
                     </span>
                    ) : tf === "RING_5" ? (
                     <>
                      <span className="relative bg-amber-500/15 text-amber-300 font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs flex items-center gap-1">
                       <TacticalOutline variant="btn" className="text-amber-500/40" />
                       <span className="relative z-10 flex items-center gap-1"><span>🎯 (+):</span> <span>{countPlus}</span></span>
                      </span>
                      <span className="relative bg-emerald-500/15 text-emerald-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-emerald-500/40" />
                       <span className="relative z-10">(5): {count5}</span>
                      </span>
                      <span className="relative bg-blue-500/15 text-blue-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-blue-500/40" />
                       <span className="relative z-10">(4): {count4}</span>
                      </span>
                     </>
                    ) : (
                     <>
                      <span className="relative bg-amber-500/15 text-amber-300 font-bold px-2.5 py-1 clip-chamfer-btn shadow-xs flex items-center gap-1">
                       <TacticalOutline variant="btn" className="text-amber-500/40" />
                       <span className="relative z-10 flex items-center gap-1"><span>🎯 (+):</span> <span>{countPlus}</span></span>
                      </span>
                      <span className="relative bg-blue-500/15 text-blue-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-blue-500/40" />
                       <span className="relative z-10">(6): {count6}</span>
                      </span>
                      <span className="relative bg-emerald-500/15 text-emerald-300 font-bold px-2.5 py-1 clip-chamfer-btn">
                       <TacticalOutline variant="btn" className="text-emerald-500/40" />
                       <span className="relative z-10">(5): {count5}</span>
                      </span>
                     </>
                    )}

                    {peserta.isShootoffDone && peserta.shootoffScore && (
                     <span className="relative bg-amber-500/20 text-amber-200 font-bold px-2.5 py-1 clip-chamfer-btn flex items-center gap-1.5">
                      <TacticalOutline variant="btn" className="text-amber-500/50" />
                      <span className="relative z-10 flex items-center gap-1.5">
                       <span>🎯 SO:</span>
                       <span className="font-extrabold text-amber-300">{peserta.shootoffScore}</span>
                       {peserta.shootoffClosest && (
                        <span className="text-[9px] bg-amber-400 text-black px-1 rounded font-black uppercase">
                         Closest
                        </span>
                       )}
                       {peserta.shootoffNotes && (
                        <span className="text-[10px] text-amber-400/80 italic font-normal">({peserta.shootoffNotes})</span>
                       )}
                      </span>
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
                  <table className="w-full text-xs font-mono border-collapse">
                   <thead className="bg-slate-100 dark:bg-[#121820] text-slate-700 dark:text-white/60">
                    <tr>
                     <th className="p-2 border border-white/10 text-center w-32 uppercase">
                      Rambahan
                     </th>
                     {arrowHeaders.map((hdr, i) => (
                      <th
                       key={i}
                       className="p-2 border border-white/10 text-center uppercase">
                       {hdr}
                      </th>
                     ))}
                     <th className="p-2 border border-slate-200 dark:border-white/10 text-center font-bold text-slate-900 dark:text-white uppercase w-24">
                      Total
                     </th>
                    </tr>
                   </thead>
                   <tbody>
                    {peserta.rambahanData.map((rambahan, rIdx) => (
                     <tr
                      key={rIdx}
                      className="hover:bg-slate-50 dark:hover:bg-white/5 transition-colors">
                      <td className="p-2 border border-slate-200 dark:border-white/10 text-center font-bold text-slate-700 dark:text-white/70">
                       R-{rambahan.nomor}
                      </td>
                      {arrowHeaders.map((_, aIdx) => {
                       const score = rambahan.arrows?.[aIdx];
                       const strScore = score !== undefined && score !== null && score !== "" ? String(score).trim() : "-";
                        const tf = normalizeTargetFace(targetFaceType);
                        const isPlus = strScore === "+" || strScore.toUpperCase() === "X";
                        const is10 = strScore === "10";
                        const is6 = strScore === "6";
                        const is5 = strScore === "5";
                        const is2 = strScore === "2";
                        const is1 = strScore === "1";
                        const isMiss = strScore.toUpperCase() === "M";

                        return (
                         <td
                          key={aIdx}
                          className={`p-2 border border-slate-200 dark:border-white/10 text-center whitespace-nowrap ${
                           isPlus || (is10 && tf === "MEGA_MENDUNG")
                            ? "bg-amber-500/20 text-amber-600 dark:text-amber-300 font-extrabold"
                            : is6
                            ? "text-blue-600 dark:text-blue-400 font-bold bg-blue-500/10"
                            : is5
                            ? "text-emerald-600 dark:text-emerald-400 font-bold bg-emerald-500/10"
                            : is2 && tf === "RING_PUTA"
                            ? "text-emerald-400 font-bold bg-emerald-500/10"
                            : is1 && (tf === "PUTA" || tf === "RING_PUTA")
                            ? "text-blue-400 font-bold bg-blue-500/10"
                            : isMiss
                            ? "text-slate-400 dark:text-white/30 italic"
                            : "text-slate-800 dark:text-white/80"
                          }`}>
                          {isPlus ? (
                           <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-amber-400 text-black font-extrabold text-[11px]">
                            + ({tf === "RING_5" ? "5" : "6"})
                           </span>
                          ) : is10 && tf === "MEGA_MENDUNG" ? (
                           <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-amber-400 text-black font-extrabold text-[11px]">
                            10
                           </span>
                          ) : (
                           strScore
                          )}
                         </td>
                       );
                      })}
                      <td className="p-2 border border-slate-200 dark:border-white/10 text-center font-bold text-[#FF4655] bg-[#FF4655]/10">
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
                <p className="text-slate-500 dark:text-white/40 italic text-center py-2 font-mono text-xs">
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
  </div>
 );
}
