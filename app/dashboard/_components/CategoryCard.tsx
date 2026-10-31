"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import CertificateTab from "./CertificateTab";
import { CategoryScore } from "./types";

export function CategoryCard({
 card,
 participant,
 isSertifikatReady = false,
 certificateConfig = null,
}: {
 card: CategoryScore;
 participant?: any;
 isSertifikatReady?: boolean;
 certificateConfig?: any;
}) {
 const [expanded, setExpanded] = useState(false);
 const [activeTab, setActiveTab] = useState<
  "kualifikasi" | "eliminasi" | "aduan" | "e-sertifikat"
 >("kualifikasi");

 useEffect(() => {
  if ((!card.showEliminasi || !card.eliminasi) && activeTab === "eliminasi") {
   setActiveTab("kualifikasi");
  }
  if (
   (!card.showAduan || !card.aduanMatches || card.aduanMatches.length === 0) &&
   activeTab === "aduan"
  ) {
   setActiveTab("kualifikasi");
  }
  if (!isSertifikatReady && activeTab === "e-sertifikat") {
   setActiveTab("kualifikasi");
  }
 }, [
  isSertifikatReady,
  activeTab,
  card.showEliminasi,
  card.eliminasi,
  card.showAduan,
  card.aduanMatches,
 ]);

 // Determine current stage data
 let currentGBT = card.gbt || "-";
 let currentRank = card.kualifikasi?.rank || "-";
 let currentTotal = card.kualifikasi?.totalSkor || "0";
 let currentRambahanData = card.kualifikasi?.rambahanData;
 if (!currentRambahanData || currentRambahanData.length === 0) {
  const defaultArrows = card.arrowKualifikasi || card.arrowCount || 9;
  const defaultRambahan = card.rambahanKualifikasi || 6;
  currentRambahanData = Array.from({length: defaultRambahan}, (_, i) => ({
   nomor: i + 1,
   arrows: Array(defaultArrows).fill(""),
   totalRambahan: "0",
  }));
 }
 let stageTitle = "Kualifikasi";

 if (activeTab === "eliminasi" && card.eliminasi) {
  const rawBan = card.eliminasi.bantalan || "-";
  const cleanBan = rawBan.includes("-")
   ? rawBan.split("-").slice(1).join("-")
   : rawBan;
  currentGBT = rawBan.includes("-")
   ? rawBan
   : card.eliminasi.gelombang &&
       cleanBan &&
       card.eliminasi.gelombang !== "-" &&
       cleanBan !== "-"
     ? `${card.eliminasi.gelombang}-${cleanBan}`
     : cleanBan !== "-"
       ? cleanBan
       : card.eliminasi.gelombang || "-";
  if (currentGBT === "--" || currentGBT === "-") currentGBT = "-";
  currentRank = card.eliminasi.rank;
  currentTotal = card.eliminasi.totalSkor;
  currentRambahanData = card.eliminasi.rambahanData;
  if (!currentRambahanData || currentRambahanData.length === 0) {
   const defaultArrows = card.arrowEliminasi || 6;
   const defaultRambahan = card.rambahanEliminasi || 6;
   currentRambahanData = Array.from({length: defaultRambahan}, (_, i) => ({
    nomor: i + 1,
    arrows: Array(defaultArrows).fill(""),
    totalRambahan: "0",
   }));
  }
  stageTitle = "Eliminasi";
 } else if (activeTab === "aduan") {
  currentGBT = "-";
  currentRank = "-";
  currentTotal = "-";
  currentRambahanData = [];
  stageTitle = "Aduan (Bagan)";
 }

 const rankNum = parseInt(currentRank);
 const isGold = rankNum === 1;
 const isSilver = rankNum === 2;
 const isBronze = rankNum === 3;

 // Rank metallic colors
 let rankClass = "text-white";
 if (isGold)
  rankClass =
   "bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 text-yellow-600 bg-clip-text";
 else if (isSilver)
  rankClass =
   "bg-gradient-to-br from-slate-300 via-slate-400 to-slate-500 text-slate-400 bg-clip-text";
 else if (isBronze)
  rankClass =
   "bg-gradient-to-br from-amber-600 via-orange-600 to-amber-800 text-amber-800 bg-clip-text";

 return (
  <motion.div
   initial={{opacity: 0, y: 20}}
   animate={{opacity: 1, y: 0}}
   className="bg-white dark:bg-[#121820] clip-chamfer shadow-xl dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-slate-200 dark:border-white/5 overflow-hidden transition-colors">
   {/* Header Solid Dark */}
   <div className="relative bg-slate-50 dark:bg-[#0f141f] p-6 sm:px-8 sm:py-6 flex justify-between items-center border-b border-slate-200 dark:border-white/10">
    <div className="relative z-10">
     <div className="flex items-center gap-2 mb-3">
      <span className="text-[#FF4655] text-xl">🏹</span>
      <h4 className="text-slate-900 dark:text-white font-display font-black text-lg sm:text-xl tracking-[0.1em] uppercase">
       {card.kategoriNama}
      </h4>
     </div>
     {/* TABS */}
     <div className="flex flex-wrap gap-2">
      <button
       onClick={() => setActiveTab("kualifikasi")}
       className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
        ${activeTab === "kualifikasi" ? "bg-[#FF4655] text-white shadow-[0_0_10px_rgba(255,70,85,0.3)]" : "bg-slate-200/80 hover:bg-slate-300 dark:bg-[#1a2130] text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-white/5 hover:text-slate-900 dark:hover:text-white dark:hover:bg-white/10"}`}>
       Kualifikasi
      </button>
      {card.showEliminasi && card.eliminasi && (
       <button
        onClick={() => setActiveTab("eliminasi")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
         ${activeTab === "eliminasi" ? "bg-[#FF4655] text-white shadow-md shadow-red-950/30" : "bg-slate-200/80 hover:bg-slate-300 dark:bg-[#1a2130] text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-white/5 hover:text-slate-900 dark:hover:text-white dark:hover:bg-white/10"}`}>
        Eliminasi
       </button>
      )}
      {card.showAduan && (
       <button
        onClick={() => setActiveTab("aduan")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
          ${activeTab === "aduan" ? "bg-[#FF4655] text-white shadow-md shadow-red-950/30" : "bg-slate-200/80 hover:bg-slate-300 dark:bg-[#1a2130] text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-white/5 hover:text-slate-900 dark:hover:text-white dark:hover:bg-white/10"}`}>
        Aduan
       </button>
      )}
      {isSertifikatReady && (
       <button
        onClick={() => setActiveTab("e-sertifikat")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
          ${activeTab === "e-sertifikat" ? "bg-emerald-600 text-white shadow-md shadow-emerald-950/30" : "bg-slate-200/80 hover:bg-slate-300 dark:bg-[#1a2130] text-slate-700 dark:text-slate-400 border border-slate-300 dark:border-white/5 hover:text-slate-900 dark:hover:text-white dark:hover:bg-white/10"}`}>
        E-Sertifikat
       </button>
      )}
     </div>
    </div>
    {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
     <div className="relative z-10 text-right pl-4">
      <div className="text-3xl sm:text-4xl font-display font-black text-slate-900 dark:text-white leading-none tracking-widest">
       {currentGBT}
      </div>
      <div className="text-[#FF4655] text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-[0.2em] mt-2">
       G-BT {stageTitle}
      </div>
     </div>
    )}
    {activeTab === "e-sertifikat" && (
     <div className="relative z-10 text-right pl-4">
      <div className="text-2xl sm:text-3xl font-display font-black text-emerald-400 leading-none tracking-wider">
       2 LEMBAR
      </div>
      <div className="text-emerald-400/80 text-[10px] sm:text-[11px] font-display font-bold uppercase tracking-[0.2em] mt-2">
       A4 LANDSCAPE
      </div>
     </div>
    )}
   </div>

   {/* Scores Summary Grid (Only for Kualifikasi & Eliminasi) */}
   {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
    <div className="p-6 sm:p-8 grid grid-cols-2 gap-4 sm:gap-6 bg-slate-50 dark:bg-[#121820]">
     {/* Rank */}
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-white dark:bg-[#1a2130] clip-chamfer border-b-2 border-slate-200 dark:border-white/10 hover:border-[#FF4655]/50 shadow-sm transition-colors text-center relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-t from-[#FF4655]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <span
       className={`relative z-10 font-display text-5xl sm:text-6xl font-black drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] ${card.isPending ? "text-slate-400 text-3xl sm:text-4xl" : "text-slate-900 dark:text-white"}`}>
       {card.isPending
        ? "WAIT"
        : parseInt(currentTotal) > 0
          ? isNaN(rankNum)
            ? currentRank
            : `#${rankNum}`
          : "WAIT"}
      </span>
      <span className="relative z-10 font-display text-[10px] sm:text-xs text-[#FF4655] font-bold mt-3 uppercase tracking-[0.2em] text-center">
       Rank {stageTitle}
      </span>
     </div>
     {/* Total */}
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-white dark:bg-[#1a2130] clip-chamfer border-b-2 border-slate-200 dark:border-white/10 hover:border-[#FF4655]/50 shadow-sm transition-colors text-center relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-t from-[#FF4655]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <span
       className={`relative z-10 font-display text-5xl sm:text-6xl font-black drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] ${card.isPending ? "text-slate-400 text-lg sm:text-xl" : "text-slate-900 dark:text-white"}`}>
       {card.isPending ? "PENDING" : currentTotal}
      </span>
      <span className="relative z-10 font-display text-[10px] sm:text-xs text-[#FF4655] font-bold mt-3 uppercase tracking-[0.2em] text-center">
       Skor {stageTitle}
      </span>
     </div>
    </div>
   )}

   {/* E-Sertifikat Direct Content (Banner + Auto-Fit Preview) */}
   {isSertifikatReady && activeTab === "e-sertifikat" && (
    <div className="bg-white dark:bg-[#121820]">
     <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-b border-slate-200 dark:border-white/5">
      <div className="flex items-center gap-4">
       <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 clip-chamfer border border-emerald-500/30 flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(16,185,129,0.15)] shrink-0">
        📜
       </div>
       <div>
        <h4 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-white uppercase tracking-wider mb-1">
         E-Sertifikat Resmi & Riwayat Skor
        </h4>
        <p className="text-slate-600 dark:text-slate-400 text-xs sm:text-sm max-w-md leading-relaxed">
         Dokumen digital resmi 2 lembar A4 Landscape (Sertifikat Kejuaraan &
         Riwayat Skor Peserta FESPATI).
        </p>
       </div>
      </div>
      {/* <button
       type="button"
       onClick={() => window.print()}
       className="w-full sm:w-auto px-6 py-3.5 bg-red-600 hover:bg-red-500 text-white font-display text-xs font-bold uppercase tracking-widest clip-chamfer-btn shadow-[0_0_20px_rgba(239,68,68,0.3)] transition-all flex items-center justify-center gap-2.5 shrink-0 cursor-pointer"
      >
       <Printer className="w-4 h-4" />
       <span>Download / Cetak PDF</span>
      </button> */}
     </div>

     {/* Direct Auto-Fit Preview */}
     <div className="p-4 sm:p-6 bg-slate-50 dark:bg-[#0f141f]">
      <CertificateTab
       card={card}
       participant={participant}
       certificateConfig={certificateConfig}
      />
     </div>
    </div>
   )}

   {/* Headless Print Portal Provider (Always ready in DOM so print never prints raw webpage) */}
   {isSertifikatReady && activeTab !== "e-sertifikat" && (
    <CertificateTab
     card={card}
     participant={participant}
     certificateConfig={certificateConfig}
     portalOnly
    />
   )}

   {/* Expand Toggle (Only for Kualifikasi & Eliminasi) */}
   {(activeTab === "kualifikasi" || activeTab === "eliminasi") && (
    <button
     onClick={() => setExpanded(!expanded)}
     className="w-full bg-slate-50 hover:bg-slate-100 dark:bg-[#0f141f] dark:hover:bg-white/5 p-4 border-t border-slate-200 dark:border-white/5 flex items-center justify-center gap-2 transition-colors outline-none cursor-pointer">
     <span className="font-display text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-widest">
      {expanded ? "Tutup Detail" : "Lihat Detail"}
     </span>
     <svg
      className={`w-4 h-4 text-slate-500 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor">
      <path
       strokeLinecap="round"
       strokeLinejoin="round"
       strokeWidth={2}
       d="M19 9l-7 7-7-7"
      />
     </svg>
    </button>
   )}

   <AnimatePresence mode="wait">
    {expanded && (activeTab === "kualifikasi" || activeTab === "eliminasi") && (
     <motion.div
      key="rambahan-detail"
      initial={{height: 0, opacity: 0}}
      animate={{height: "auto", opacity: 1}}
      exit={{height: 0, opacity: 0}}
      className="overflow-hidden bg-white dark:bg-[#121820]">
      <div className="p-4 sm:p-6 space-y-8 border-t border-white/5">
       {/* Detail Table */}
       <div>
        <h3 className="font-display font-bold text-slate-900 dark:text-white tracking-[0.1em] uppercase mb-4 border-l-4 border-[#FF4655] pl-3 flex items-center gap-2">
         Data Rambahan
        </h3>
        {currentRambahanData.length > 0 ? (
         <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-slate-50 dark:bg-[#1a2130]">
           <thead className="bg-slate-100 dark:bg-[#0f141f] text-slate-700 dark:text-slate-400 font-display tracking-wider uppercase text-[10px]">
            <tr>
             <th className="p-3 border border-white/5 text-center w-32">
              Rambahan
             </th>
             {currentRambahanData[0].arrows.map((_, i) => (
              <th
               key={i}
               className="p-3 border border-white/5 text-center">
               A{i + 1}
              </th>
             ))}
             <th className="p-3 border border-slate-200 dark:border-white/5 text-center font-bold text-slate-900 dark:text-white w-24">
              Total
             </th>
            </tr>
           </thead>
           <tbody>
            {currentRambahanData.map((r) => (
             <tr
              key={r.nomor}
              className="hover:bg-white/5 transition-colors">
              <td className="p-3 border border-white/5 text-center font-display font-bold text-slate-900 dark:text-white">
               {r.nomor}
              </td>
              {r.arrows.map((score, aIdx) => {
               const s =
                score === "" || score === null || score === undefined
                 ? "-"
                 : String(score).trim();
               const isPlus = s === "+" || s.toUpperCase() === "X";
               return (
                <td
                 key={aIdx}
                 className={`p-3 border border-white/5 text-center font-bold ${isPlus ? "text-[#FF4655]" : "text-slate-800 dark:text-slate-300"}`}>
                 {isPlus ? "6+" : s}
                </td>
               );
              })}
              <td className="p-3 border border-white/5 text-center font-display font-black text-[#FF4655] bg-slate-100 dark:bg-[#0f141f]">
               {r.totalRambahan === "" ? "0" : r.totalRambahan}
              </td>
             </tr>
            ))}
           </tbody>
          </table>
         </div>
        ) : (
         <p className="text-slate-500 italic text-sm">
          Belum ada data rambahan untuk tahap ini.
         </p>
        )}
       </div>
      </div>
     </motion.div>
    )}

    {activeTab === "aduan" && (
     <motion.div
      key="aduan-detail"
      initial={{height: 0, opacity: 0}}
      animate={{height: "auto", opacity: 1}}
      exit={{height: 0, opacity: 0}}
      className="overflow-hidden bg-white dark:bg-[#121820]">
      <div className="p-4 sm:p-6 space-y-6 border-t border-slate-200 dark:border-white/5">
       <h3 className="font-display font-bold text-slate-900 dark:text-white tracking-[0.1em] uppercase mb-4 border-l-4 border-[#FF4655] pl-3 flex items-center gap-2">
        Perjalanan Aduan
       </h3>

       {!card.aduanMatches || card.aduanMatches.length === 0 ? (
        <div className="text-center p-8 bg-[#0f141f] border border-white/5 clip-chamfer shadow-inner relative overflow-hidden">
         <div className="absolute inset-0 bg-[url('/tactical-grid.png')] opacity-20 mix-blend-overlay pointer-events-none"></div>
         <div className="text-5xl mb-4 opacity-20 grayscale drop-shadow-[0_0_10px_rgba(255,255,255,0.2)]">
          ⚔️
         </div>
         <h3 className="font-display text-lg font-bold text-white uppercase tracking-widest mb-2 relative z-10">
          BAGAN ADUAN KOSONG
         </h3>
         <p className="text-slate-500 font-medium text-sm max-w-sm mx-auto relative z-10">
          Belum ada data aduan yang melibatkan peserta ini.
         </p>
        </div>
       ) : (
        <div className="space-y-4">
         {card.aduanMatches.map((match: any, idx: number) => (
          <div
           key={idx}
           className={`p-5 clip-chamfer border ${match.status === "WIN" ? "bg-slate-50 dark:bg-[#0f141f] border-slate-200 dark:border-white/10 border-l-4 border-l-emerald-500 shadow-sm" : match.status === "LOSE" ? "bg-slate-50 dark:bg-[#0f141f] border-slate-200 dark:border-white/10 border-l-4 border-l-[#FF4655] shadow-sm" : "bg-slate-50 dark:bg-[#0f141f] border-slate-200 dark:border-white/10 border-l-4 border-l-slate-400"}`}>
           <div className="flex justify-between items-center mb-4">
            <span className="font-display text-xs font-bold uppercase tracking-[0.2em] text-slate-400">
             {match.round}
            </span>
            <span
             className={`font-display text-[9px] font-bold px-3 py-1 clip-chamfer-btn uppercase tracking-widest ${match.status === "WIN" ? "bg-[#10B981] text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]" : match.status === "LOSE" ? "bg-[#FF4655] text-white shadow-[0_0_10px_rgba(255,70,85,0.3)]" : "bg-white/10 text-slate-300"}`}>
             {match.status === "WIN"
              ? "MENANG"
              : match.status === "LOSE"
                ? "KALAH"
                : "PENDING"}
            </span>
           </div>

           <div className="flex items-center justify-between gap-4">
            <div className="flex-1 text-right">
             <p className="font-display font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              {match.me.name}
             </p>
             <p className="text-xs text-slate-600 dark:text-slate-400">{match.me.kontingen}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
             <div
              className={`w-10 h-10 flex items-center justify-center font-display font-black text-lg clip-chamfer shadow-inner ${match.status === "WIN" ? "bg-emerald-50 dark:bg-[#10B981]/20 text-emerald-700 dark:text-[#10B981] border border-emerald-300 dark:border-[#10B981]/50" : "bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"}`}>
              {match.me.totalScore}
             </div>
             <span className="font-display text-slate-500 font-black text-[10px] uppercase tracking-widest">
              VS
             </span>
             <div
              className={`w-10 h-10 flex items-center justify-center font-display font-black text-lg clip-chamfer shadow-inner ${match.status === "LOSE" ? "bg-red-50 dark:bg-[#FF4655]/20 text-red-700 dark:text-[#FF4655] border border-red-200 dark:border-[#FF4655]/50" : "bg-white dark:bg-[#1a2130] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"}`}>
              {match.opponent.totalScore}
             </div>
            </div>
            <div className="flex-1 text-left">
             <p className="font-display font-bold text-sm text-slate-900 dark:text-white uppercase tracking-wider">
              {match.opponent.name || "-"}
             </p>
             <p className="text-xs text-slate-600 dark:text-slate-400">
              {match.opponent.kontingen || "Bye"}
             </p>
            </div>
           </div>
           {/* RAMBAHAN DETAILS FOR ADUAN */}
           {(match.me.rambahanData?.length > 0 ||
            match.opponent.rambahanData?.length > 0) && (
            <div className="mt-5 pt-5 border-t border-slate-200 dark:border-white/5 overflow-x-auto">
             <table className="w-full text-xs text-center border-collapse">
              <thead>
               <tr className="font-display text-[9px] uppercase tracking-[0.2em] text-slate-500">
                <th className="py-2 border-b border-r border-slate-200 dark:border-white/5">
                 Rambahan
                </th>
                <th className="py-2 px-2 border-b border-slate-200 dark:border-white/5 w-2/5 text-slate-900 dark:text-white">
                 {match.me.name?.split(" ")[0] || "SAYA"}
                </th>
                <th className="py-2 px-2 border-b border-l border-slate-200 dark:border-white/5 w-2/5 text-slate-900 dark:text-white">
                 {match.opponent.name?.split(" ")[0] || "BYE"}
                </th>
               </tr>
              </thead>
              <tbody>
               {Array.from({
                length: Math.max(
                 match.me.rambahanData?.length || 0,
                 match.opponent.rambahanData?.length || 0,
                ),
               }).map((_, rIdx) => {
                const meR = match.me.rambahanData?.[rIdx];
                const oppR = match.opponent.rambahanData?.[rIdx];
                if (!meR && !oppR) return null;
                return (
                 <tr
                  key={rIdx}
                  className="border-b border-slate-200 dark:border-white/5 last:border-0 hover:bg-slate-100/50 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2 font-display font-bold text-slate-500 dark:text-slate-400 border-r border-slate-200 dark:border-white/5">
                   {rIdx + 1}
                  </td>
                  <td className="py-2 px-2">
                   <div className="flex items-center justify-center gap-1">
                    {meR?.arrows?.map((a: any, i: number) => {
                     const isPlus = a === "+" || a === "X" || a === "x";
                     return (
                      <span
                       key={i}
                       className={`w-5 h-5 bg-slate-200/90 dark:bg-[#1a2130] border border-slate-300 dark:border-white/5 clip-chamfer-btn text-[10px] flex items-center justify-center font-bold ${isPlus ? "text-rose-600 dark:text-[#FF4655]" : "text-slate-800 dark:text-slate-300"}`}>
                       {a === "" || a === null ? "-" : isPlus ? "6+" : a}
                      </span>
                     );
                    })}
                    <span className="ml-2 w-6 h-6 flex items-center justify-center font-display font-bold text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-500/10 border border-blue-300 dark:border-blue-500/30 clip-chamfer-btn shadow-inner">
                     {meR?.totalRambahan || 0}
                    </span>
                   </div>
                  </td>
                  <td className="py-2 px-2 border-l border-slate-200 dark:border-white/5">
                   <div className="flex items-center justify-center gap-1">
                    <span className="mr-2 w-6 h-6 flex items-center justify-center font-display font-bold text-rose-600 dark:text-[#FF4655] bg-rose-100 dark:bg-[#FF4655]/10 border border-rose-300 dark:border-[#FF4655]/30 clip-chamfer-btn shadow-inner">
                     {oppR?.totalRambahan || 0}
                    </span>
                    {oppR?.arrows?.map((a: any, i: number) => {
                     const isPlus = a === "+" || a === "X" || a === "x";
                     return (
                      <span
                       key={i}
                       className={`w-5 h-5 bg-slate-200/90 dark:bg-[#1a2130] border border-slate-300 dark:border-white/5 clip-chamfer-btn text-[10px] flex items-center justify-center font-bold ${isPlus ? "text-rose-600 dark:text-[#FF4655]" : "text-slate-800 dark:text-slate-300"}`}>
                       {a === "" || a === null ? "-" : isPlus ? "6+" : a}
                      </span>
                     );
                    })}
                   </div>
                  </td>
                 </tr>
                );
               })}
              </tbody>
             </table>
            </div>
           )}
          </div>
         ))}
        </div>
       )}
      </div>
     </motion.div>
    )}
   </AnimatePresence>
  </motion.div>
 );
}