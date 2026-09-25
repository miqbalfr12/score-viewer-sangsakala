"use client";

import React, {useEffect, useState} from "react";
import {io} from "socket.io-client";
import {motion, AnimatePresence} from "framer-motion";
import CertificateTab from "./CertificateTab";

// --- TYPES ---
interface RambahanData {
 nomor: number;
 arrows: string[];
 totalRambahan: string;
}
interface StageData {
 gelombang?: string;
 bantalan?: string;
 totalSkor: string;
 rank: string;
 rambahanData: RambahanData[];
}
interface CategoryScore {
 kategoriKey: string;
 kategoriNama: string;
 gbt: string;
 kualifikasi: StageData;
 eliminasi: StageData | null;
 aduanMatches?: any[];
 showEliminasi: boolean;
 showAduan: boolean;
 isPending?: boolean;
 isOfficial?: boolean;
 arrowCount?: number;
 arrowKualifikasi?: number;
 rambahanKualifikasi?: number;
 arrowEliminasi?: number;
 rambahanEliminasi?: number;
}
export type StepStatus = "done" | "loading" | "pending";
export interface TimelineStep {
 label: string;
 status: StepStatus;
}

// --- COMPONENTS ---
function StatusPill({
 icon,
 label,
 color,
}: {
 icon: string;
 label: string;
 color: "green" | "red" | "yellow" | "gray";
}) {
 const colors = {
  green: "bg-green-500/10 text-green-400 border-green-500/20",
  red: "bg-red-500/10 text-red-400 border-red-500/20",
  yellow: "bg-yellow-500/10 text-yellow-400 border-yellow-500/20",
  gray: "bg-gray-500/20 text-gray-400 border-gray-500/30",
 };
 return (
  <div
   className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border backdrop-blur-md shadow-lg ${colors[color]}`}>
   <span className="text-xs font-black">{icon}</span>
   <span className="text-xs font-bold tracking-wide">{label}</span>
  </div>
 );
}

export function AthleteTimeline({steps}: {steps: TimelineStep[]}) {
 const timelineIcons = [
  // 1. Pendaftaran Online
  <svg
   key="1"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
   />
  </svg>,
  // 2. Pembayaran
  <svg
   key="2"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
   />
  </svg>,
  // 3. Validasi
  <svg
   key="3"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
   />
  </svg>,
  // 4. Absen
  <svg
   key="4"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 013.75 9.375v-4.5zM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 01-1.125-1.125v-4.5zM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0113.5 9.375v-4.5z"
   />
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M6.75 6.75h.75v.75h-.75v-.75zM6.75 16.5h.75v.75h-.75v-.75zM16.5 6.75h.75v.75h-.75v-.75zM13.5 13.5h3v3h-3v-3zM16.5 19.5h3v-3h-3v3zM19.5 13.5h.75v.75h-.75v-.75zM13.5 19.5h.75v.75h-.75v-.75z"
   />
  </svg>,
  // 5. Pertandingan (Busur & Panah)
  <svg
   key="5"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   {/* Lengkungan Busur */}
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M5 4c8 2 13 7 15 15"
   />
   {/* Tali Busur */}
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeDasharray="2 1"
    d="M5 4l15 15"
   />
   {/* Anak Panah & Mata Panah */}
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M6 18L18 6m0 0h-4.5m4.5 0v4.5"
   />
  </svg>,
  // 6. Pengumuman
  <svg
   key="6"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
   />
  </svg>,
  // 7. Sertifikat
  <svg
   key="7"
   className="w-8 h-8 sm:w-10 sm:h-10"
   fill="none"
   viewBox="0 0 24 24"
   stroke="currentColor"
   strokeWidth={1.5}>
   <path
    strokeLinecap="round"
    strokeLinejoin="round"
    d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
   />
  </svg>,
 ];

 return (
  <div className="bg-gray-900 rounded-[2rem] shadow-sm border border-blue-100 p-6 sm:p-10">
   <div className="flex flex-wrap justify-center items-start gap-y-12">
    {steps.map((step, i) => {
     const isLast = i === steps.length - 1;
     const isDone = step.status === "done";
     const isLoading = step.status === "loading";

     return (
      <React.Fragment key={i}>
       <div className="flex flex-col items-center w-32 sm:w-44 relative group">
        {/* Icon Box */}
        <div
         className={`relative w-[4.5rem] h-[4.5rem] sm:w-[5.5rem] sm:h-[5.5rem] border-[2px] rounded-[1.25rem] shadow-lg flex items-center justify-center transition-colors
                  ${
                   isDone
                    ? "bg-gray-800 border-green-500/30 text-green-400"
                    : isLoading
                      ? "bg-gray-800 border-red-500/50 text-red-500 ring-2 ring-red-500/20 shadow-red-900/50"
                      : "bg-gray-800/50 border-gray-700 text-gray-500"
                  }`}>
         {timelineIcons[i]}

         {/* Status Badge Overlap */}
         <div
          className={`absolute -top-3 -right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full border-[3px] border-gray-900 flex items-center justify-center shadow-md
                    ${
                     isDone
                      ? "bg-green-500 text-gray-900"
                      : isLoading
                        ? "bg-red-600 text-white animate-pulse"
                        : "bg-gray-700 text-gray-400"
                    }`}>
          {isDone ? (
           <svg
            className="w-3.5 h-3.5 sm:w-4 sm:h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={4}>
            <path
             strokeLinecap="round"
             strokeLinejoin="round"
             d="M5 13l4 4L19 7"
            />
           </svg>
          ) : isLoading ? (
           <svg
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 animate-spin"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}>
            <path
             strokeLinecap="round"
             strokeLinejoin="round"
             d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
            />
           </svg>
          ) : (
           <svg
            className="w-3.5 h-3.5 sm:w-4 sm:h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}>
            <path
             strokeLinecap="round"
             strokeLinejoin="round"
             d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
            />
           </svg>
          )}
         </div>
        </div>

        {/* Text */}
        <h4
         className={`text-[11px] sm:text-[13px] font-bold text-center mt-4 px-2 leading-tight 
                  ${isDone || isLoading ? "text-gray-100" : "text-gray-500"}`}>
         {step.label}
        </h4>
        <p
         className={`text-[10px] sm:text-[11px] text-center font-bold mt-1 uppercase tracking-widest
                  ${isDone ? "text-green-500" : isLoading ? "text-red-500" : "text-gray-600"}`}>
         {isDone ? "Selesai" : isLoading ? "Diproses..." : "Menunggu"}
        </p>
       </div>

       {/* Arrow Connector */}
       {!isLast && (
        <div
         className={`mt-8 hidden md:block -mx-3 shrink-0 ${isDone ? "text-green-500/50" : "text-gray-700"}`}>
         <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={3}>
          <path
           strokeLinecap="round"
           strokeLinejoin="round"
           d="M9 5l7 7-7 7"
          />
         </svg>
        </div>
       )}
      </React.Fragment>
     );
    })}
   </div>
  </div>
 );
}

function OfficialCard({card}: {card: CategoryScore}) {
 return (
  <div className="bg-white rounded-3xl border-2 border-indigo-100 shadow-sm overflow-hidden flex flex-col items-center justify-center py-12 px-6">
   <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-full flex items-center justify-center text-3xl mb-4">
    🎫
   </div>
   <h3 className="text-xl sm:text-2xl font-black text-gray-800 uppercase tracking-tight text-center mb-2">
    {card.kategoriNama}
   </h3>
   <p className="text-gray-500 font-medium text-center text-sm sm:text-base max-w-sm">
    Portal / Dashboard ini merupakan E-Tiket pendamping/official, sehingga tidak
    memiliki jadwal pertandingan (G-BT) ataupun pencatatan skor kualifikasi.
   </p>
  </div>
 );
}

function CategoryCard({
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
  if (!isSertifikatReady && activeTab === "e-sertifikat") {
   setActiveTab("kualifikasi");
  }
 }, [isSertifikatReady, activeTab]);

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
   const cleanBan = rawBan.includes("-") ? rawBan.split("-").slice(1).join("-") : rawBan;
   currentGBT =
    rawBan.includes("-")
     ? rawBan
     : (card.eliminasi.gelombang && cleanBan && card.eliminasi.gelombang !== "-" && cleanBan !== "-"
       ? `${card.eliminasi.gelombang}-${cleanBan}`
       : (cleanBan !== "-" ? cleanBan : (card.eliminasi.gelombang || "-")));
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
 let rankClass = "text-gray-800";
 if (isGold)
  rankClass =
   "bg-gradient-to-br from-yellow-400 via-yellow-500 to-yellow-600 text-yellow-600 bg-clip-text";
 else if (isSilver)
  rankClass =
   "bg-gradient-to-br from-gray-400 via-gray-500 to-gray-600 text-gray-600 bg-clip-text";
 else if (isBronze)
  rankClass =
   "bg-gradient-to-br from-amber-600 via-orange-600 to-amber-800 text-amber-800 bg-clip-text";

 return (
  <motion.div
   initial={{opacity: 0, y: 20}}
   animate={{opacity: 1, y: 0}}
   className="bg-white rounded-[2rem] shadow-xl shadow-gray-200/40 border border-gray-200 overflow-hidden">
   {/* Header Solid Dark */}
   <div className="relative bg-gray-900 p-6 sm:px-8 sm:py-6 flex justify-between items-center border-b-4 border-red-600">
    <div className="relative z-10">
     <div className="flex items-center gap-2 mb-3">
      <span className="text-red-500 text-xl">🏹</span>
      <h4 className="text-white font-black text-lg sm:text-xl tracking-wide">
       {card.kategoriNama}
      </h4>
     </div>
     {/* TABS */}
     <div className="flex flex-wrap gap-2">
      <button
       onClick={() => setActiveTab("kualifikasi")}
       className={`text-[10px] sm:text-xs px-3 py-1.5 rounded-full font-bold uppercase tracking-wider transition-colors outline-none
        ${activeTab === "kualifikasi" ? "bg-red-600 text-white shadow-md shadow-red-900/50" : "bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white"}`}>
       ✓ Kualifikasi
      </button>
      {card.showEliminasi && card.eliminasi && (
       <button
        onClick={() => setActiveTab("eliminasi")}
        className={`text-[10px] sm:text-xs px-3 py-1.5 rounded-full font-bold uppercase tracking-wider transition-colors outline-none
         ${activeTab === "eliminasi" ? "bg-red-600 text-white shadow-md shadow-red-900/50" : "bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white"}`}>
        ✓ Eliminasi
       </button>
      )}
      {card.showAduan && (
         <button
          onClick={() => setActiveTab("aduan")}
          className={`text-[10px] sm:text-xs px-3 py-1.5 rounded-full font-bold uppercase tracking-wider transition-colors outline-none
          ${activeTab === "aduan" ? "bg-red-600 text-white shadow-md shadow-red-900/50" : "bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white"}`}>
          ⚔️ Aduan
         </button>
        )}
        {isSertifikatReady && (
         <button
          onClick={() => setActiveTab("e-sertifikat")}
          className={`text-[10px] sm:text-xs px-3 py-1.5 rounded-full font-bold uppercase tracking-wider transition-colors outline-none
          ${activeTab === "e-sertifikat" ? "bg-blue-600 text-white shadow-md shadow-blue-900/50" : "bg-gray-800 text-gray-400 border border-gray-700 hover:bg-gray-700 hover:text-white"}`}>
          🎓 E-Sertifikat
         </button>
        )}
     </div>
    </div>
    {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
     <div className="relative z-10 text-right pl-4">
      <div className="text-3xl sm:text-4xl font-black text-white font-mono leading-none">
       {currentGBT}
      </div>
      <div className="text-red-400 text-[10px] sm:text-xs font-bold uppercase tracking-widest mt-1">
       G-BT {stageTitle}
      </div>
     </div>
    )}
   </div>

   {/* Scores Summary Grid */}
   {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
    <div className="p-6 sm:p-8 grid grid-cols-2 gap-4 sm:gap-6 bg-white">
     {/* Rank */}
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gray-50 rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors text-center">
      <span
       className={`text-4xl sm:text-5xl font-black drop-shadow-sm ${card.isPending ? "text-gray-400 text-3xl sm:text-4xl" : rankClass}`}>
       {card.isPending
        ? "⏳"
        : parseInt(currentTotal) > 0
          ? isNaN(rankNum)
            ? currentRank
            : `#${rankNum}`
          : "⏳"}
      </span>
      <span className="text-[10px] sm:text-xs text-gray-500 font-bold mt-3 uppercase tracking-widest text-center">
       Rank {stageTitle}
      </span>
     </div>
     {/* Total */}
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-gray-50 rounded-2xl border border-gray-200 hover:border-gray-300 transition-colors text-center">
      <span
       className={`text-4xl sm:text-5xl font-black ${card.isPending ? "text-gray-400 text-lg sm:text-xl" : "text-gray-800"}`}>
       {card.isPending ? "Belum Dimulai" : currentTotal}
      </span>
      <span className="text-[10px] sm:text-xs text-gray-500 font-bold mt-3 uppercase tracking-widest text-center">
       Skor {stageTitle}
      </span>
     </div>
    </div>
   )}

   {/* Expand Toggle */}
   {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
    <button
     onClick={() => setExpanded(!expanded)}
     className="w-full bg-gray-50 hover:bg-gray-100 p-4 border-t border-gray-200 flex items-center justify-center gap-2 transition-colors outline-none">
     <span className="text-sm font-bold text-gray-600">
      {expanded ? `Tutup Detail ${stageTitle}` : `Lihat Detail ${stageTitle}`}
     </span>
     <svg
      className={`w-4 h-4 text-gray-500 transition-transform duration-300 ${expanded ? "rotate-180" : ""}`}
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

   <AnimatePresence>
    {expanded && activeTab !== "aduan" && (
     <motion.div
      initial={{height: 0, opacity: 0}}
      animate={{height: "auto", opacity: 1}}
      exit={{height: 0, opacity: 0}}
      className="overflow-hidden bg-white">
      <div className="p-4 sm:p-6 space-y-8 border-t border-gray-100">
       {/* Detail Table */}
       <div>
        <h3 className="font-bold text-red-600 mb-3 border-b border-red-600 pb-2 flex items-center gap-2">
         Detail {stageTitle}
        </h3>
        {currentRambahanData.length > 0 ? (
         <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-white">
           <thead className="bg-[#e9ecef] text-gray-700">
            <tr>
             <th className="p-2 border border-gray-300 text-center w-32">
              Rambahan Ke-
             </th>
             {currentRambahanData[0].arrows.map((_, i) => (
              <th
               key={i}
               className="p-2 border border-gray-300 text-center">
               A{i + 1}
              </th>
             ))}
             <th className="p-2 border border-gray-300 text-center font-bold w-24">
              Total
             </th>
            </tr>
           </thead>
           <tbody>
            {currentRambahanData.map((r) => (
             <tr
              key={r.nomor}
              className="hover:bg-gray-50 transition-colors">
              <td className="p-2 border border-gray-300 text-center font-semibold text-gray-700">
               {r.nomor}
              </td>
               {r.arrows.map((score, aIdx) => {
                const s = score === "" || score === null || score === undefined ? "-" : String(score).trim();
                const isPlus = s === "+" || s.toUpperCase() === "X";
                return (
                 <td
                  key={aIdx}
                  className={`p-2 border border-gray-300 text-center ${isPlus ? "bg-amber-50 font-bold" : "text-gray-600"}`}>
                  {isPlus ? (
                   <span className="inline-flex items-center justify-center px-1.5 py-0.5 rounded bg-amber-200/80 text-amber-950 font-extrabold text-xs border border-amber-300">
                    6 (+)
                   </span>
                  ) : (
                   s
                  )}
                 </td>
                );
               })}
              <td className="p-2 border border-gray-300 text-center font-bold text-red-600 bg-red-50/50">
               {r.totalRambahan === "" ? "0" : r.totalRambahan}
              </td>
             </tr>
            ))}
           </tbody>
          </table>
         </div>
        ) : (
         <p className="text-gray-500 italic text-sm">
          Belum ada data rambahan untuk tahap ini.
         </p>
        )}
       </div>
      </div>
     </motion.div>
    )}

    {isSertifikatReady && activeTab === "e-sertifikat" && (
       <motion.div
        initial={{height: 0, opacity: 0}}
        animate={{height: "auto", opacity: 1}}
        exit={{height: 0, opacity: 0}}
        className="overflow-hidden bg-slate-50 border-t border-gray-200 p-4"
       >
         <CertificateTab
           card={card}
           participant={participant}
           certificateConfig={certificateConfig}
         />
       </motion.div>
     )}

     {activeTab === "aduan" && (
       <motion.div
      initial={{height: 0, opacity: 0}}
      animate={{height: "auto", opacity: 1}}
      exit={{height: 0, opacity: 0}}
      className="overflow-hidden bg-white">
      <div className="p-4 sm:p-6 space-y-6 border-t border-gray-100">
       <h3 className="font-bold text-red-600 mb-3 border-b border-red-600 pb-2 flex items-center gap-2">
        Perjalanan Aduan
       </h3>

       {!card.aduanMatches || card.aduanMatches.length === 0 ? (
        <div className="text-center p-8">
         <div className="text-5xl mb-4 opacity-50 grayscale">⚔️</div>
         <h3 className="text-lg font-bold text-gray-800 mb-2">Bagan Aduan</h3>
         <p className="text-gray-500 font-medium text-sm max-w-sm mx-auto">
          Belum ada data aduan yang melibatkan peserta ini.
         </p>
        </div>
       ) : (
        <div className="space-y-4">
         {card.aduanMatches.map((match: any, idx: number) => (
          <div
           key={idx}
           className={`p-4 rounded-xl border ${match.status === "WIN" ? "bg-green-50 border-green-200" : match.status === "LOSE" ? "bg-red-50 border-red-200" : "bg-gray-50 border-gray-200"}`}>
           <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">
             {match.round}
            </span>
            <span
             className={`text-[10px] font-bold px-2 py-1 rounded-full ${match.status === "WIN" ? "bg-green-600 text-white" : match.status === "LOSE" ? "bg-red-600 text-white" : "bg-gray-300 text-gray-700"}`}>
             {match.status === "WIN"
              ? "MENANG"
              : match.status === "LOSE"
                ? "KALAH"
                : "PENDING"}
            </span>
           </div>

           <div className="flex items-center justify-between gap-4">
            <div className="flex-1 text-right">
             <p className="font-bold text-sm text-gray-900">{match.me.name}</p>
             <p className="text-xs text-gray-500">{match.me.kontingen}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
             <div
              className={`w-8 h-8 flex items-center justify-center rounded-lg font-black text-lg ${match.status === "WIN" ? "bg-green-100 text-green-700" : "bg-white border text-gray-700"}`}>
              {match.me.totalScore}
             </div>
             <span className="text-gray-300 font-black text-sm">VS</span>
             <div
              className={`w-8 h-8 flex items-center justify-center rounded-lg font-black text-lg ${match.status === "LOSE" ? "bg-red-100 text-red-700" : "bg-white border text-gray-700"}`}>
              {match.opponent.totalScore}
             </div>
            </div>
            <div className="flex-1 text-left">
             <p className="font-bold text-sm text-gray-900">
              {match.opponent.name || "-"}
             </p>
             <p className="text-xs text-gray-500">
              {match.opponent.kontingen || "Bye"}
             </p>
            </div>
           </div>
           {/* RAMBAHAN DETAILS FOR ADUAN */}
           {(match.me.rambahanData?.length > 0 || match.opponent.rambahanData?.length > 0) && (
           <div className="mt-4 pt-4 border-t border-gray-200 overflow-x-auto">
            <table className="w-full text-xs text-center border-collapse">
             <thead>
              <tr>
               <th className="py-2 text-gray-500 border-b border-r">Rambahan</th>
               <th className="py-2 px-1 text-gray-500 border-b w-2/5">{match.me.name?.split(' ')[0] || "Saya"}</th>
               <th className="py-2 px-1 text-gray-500 border-b border-l w-2/5">{match.opponent.name?.split(' ')[0] || "Bye"}</th>
              </tr>
             </thead>
             <tbody>
              {Array.from({ length: Math.max(match.me.rambahanData?.length || 0, match.opponent.rambahanData?.length || 0) }).map((_, rIdx) => {
                const meR = match.me.rambahanData?.[rIdx];
                const oppR = match.opponent.rambahanData?.[rIdx];
                if (!meR && !oppR) return null;
                return (
                 <tr key={rIdx} className="border-b border-gray-50 last:border-0">
                  <td className="py-2 font-bold text-gray-400 border-r">{rIdx + 1}</td>
                  <td className="py-2 px-1">
                   <div className="flex items-center justify-center gap-1">
                    {meR?.arrows?.map((a: any, i: number) => (
                     <span key={i} className="w-4 h-4 bg-gray-100 rounded text-[10px] flex items-center justify-center font-medium text-gray-700">
                      {a === "" || a === null ? "-" : a}
                     </span>
                    ))}
                    <span className="ml-1 w-5 h-5 flex items-center justify-center font-bold text-blue-600 bg-blue-50 rounded">{meR?.totalRambahan || 0}</span>
                   </div>
                  </td>
                  <td className="py-2 px-1 border-l">
                   <div className="flex items-center justify-center gap-1">
                    <span className="mr-1 w-5 h-5 flex items-center justify-center font-bold text-red-600 bg-red-50 rounded">{oppR?.totalRambahan || 0}</span>
                    {oppR?.arrows?.map((a: any, i: number) => (
                     <span key={i} className="w-4 h-4 bg-gray-100 rounded text-[10px] flex items-center justify-center font-medium text-gray-700">
                      {a === "" || a === null ? "-" : a}
                     </span>
                    ))}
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

// --- MAIN ---
export default function ParticipantDashboard({
 id,
 isNested = false,
 prefetchedScores,
}: {
 id: string;
 isNested?: boolean;
 prefetchedScores?: CategoryScore[];
}) {
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 
  const [uploading, setUploading] = useState(false);
  const [formProvinsi, setFormProvinsi] = useState("");
  const [formKabupaten, setFormKabupaten] = useState("");
  const [isSubmittingWilayah, setIsSubmittingWilayah] = useState(false);

  const [formNisn, setFormNisn] = useState("");
  const [isSubmittingNisn, setIsSubmittingNisn] = useState(false);
  const [uploadingOfficialPhoto, setUploadingOfficialPhoto] = useState(false);

  const handleUploadOfficialPhoto = async (e: React.ChangeEvent<HTMLInputElement>, targetPartId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingOfficialPhoto(true);
    try {
      const base64Data = await compressImage(file);
      const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
      const res = await fetch(`${API_URL}/register/upload-foto-official`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          uniqueId: targetPartId,
          fileBase64: base64Data,
          mimeType: "image/jpeg",
        }),
      });
      const resJson = await res.json().catch(() => null);
      if (res.ok && resJson?.success) {
        showModal("Foto ID Card Official berhasil diunggah dan disimpan!");
        setData((prev: any) => {
          if (!prev || !prev.participants) return prev;
          return {
            ...prev,
            participants: prev.participants.map((item: any) => {
              if (item["ID Peserta"] === targetPartId || item["uniqueId"] === targetPartId) {
                return {
                  ...item,
                  Foto: resJson.fotoUrl,
                  fotoUrl: resJson.fotoUrl,
                };
              }
              return item;
            }),
          };
        });
        await fetchDashboard();
      } else {
        showModal(resJson?.message || "Gagal mengunggah foto official.");
      }
    } catch (err: any) {
      showModal("Terjadi kesalahan: " + err.message);
    } finally {
      setUploadingOfficialPhoto(false);
    }
  };

  const handleUpdateWilayah = async () => {
    if (!formProvinsi || !formKabupaten) {
       showModal("Mohon isi Provinsi dan Kabupaten/Kota terlebih dahulu.");
       return;
    }
    setIsSubmittingWilayah(true);
    try {
      const res = await fetch("/api/update-wilayah", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: id, provinsi: formProvinsi, kabupatenKota: formKabupaten })
      });
       const result = await res.json();
       if (result.success) {
          showModal("Data wilayah berhasil diperbarui!");
          // Optimistically update state so the warning banner immediately disappears
          setData((prev: any) => {
            if (!prev || !prev.participants) return prev;
            return {
              ...prev,
              participants: prev.participants.map((item: any) => {
                const oid = item["Order ID"];
                const pid = item["ID Peserta"];
                if (oid === id || pid === id) {
                  return {
                    ...item,
                    Provinsi: formProvinsi,
                    "Kabupaten/Kota": formKabupaten,
                  };
                }
                return item;
              }),
            };
          });
          await fetchDashboard();
       } else {
         showModal(result.message || "Gagal memperbarui data.");
      }
    } catch (e: any) {
      showModal("Terjadi kesalahan sistem: " + e.message);
    } finally {
      setIsSubmittingWilayah(false);
    }
  };

  const handleUpdateNisn = async (targetPartId?: string) => {
    const nisnVal = formNisn.trim();
    if (!nisnVal) {
      showModal("Mohon isi NISN atau tanda strip (-) jika bukan pelajar.");
      return;
    }
    setIsSubmittingNisn(true);
    const targetId = targetPartId || id;
    try {
      const res = await fetch("/api/update-nisn", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: targetId, nisn: nisnVal })
      });
      const result = await res.json();
      if (result.success) {
        showModal("Data NISN berhasil diperbarui!");
        // Optimistically update state so the warning banner immediately disappears
        setData((prev: any) => {
          if (!prev || !prev.participants) return prev;
          return {
            ...prev,
            participants: prev.participants.map((item: any) => {
              const oid = item["Order ID"];
              const pid = item["ID Peserta"];
              if (oid === id || pid === id || pid === targetId || oid === targetId) {
                return {
                  ...item,
                  NISN: nisnVal,
                  nisn: nisnVal,
                };
              }
              return item;
            }),
          };
        });
        await fetchDashboard();
      } else {
        showModal(result.message || "Gagal memperbarui data NISN.");
      }
    } catch (e: any) {
      showModal("Terjadi kesalahan sistem: " + e.message);
    } finally {
      setIsSubmittingNisn(false);
    }
  };
     
 const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
 const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
 const [error, setError] = useState("");
 const [qrCode, setQrCode] = useState("");
 // Gunakan prefetchedScores dari parent jika ada, fallback ke fetch sendiri
 const [scores, setScores] = useState<CategoryScore[]>(prefetchedScores || []);
 const [scoresLoading, setScoresLoading] = useState(false);
 const [isRefreshing, setIsRefreshing] = useState(false);
 const [globalState, setGlobalState] = useState<{
  tanding: boolean | string;
  upp: boolean | string;
  sertifikat: boolean | string;
  [key: string]: any;
 }>({
  tanding: false,
  upp: false,
  sertifikat: false,
 });
 const [modalMsg, setModalMsg] = useState("");
 const showModal = (msg: string) => setModalMsg(msg);

 // Sync jika prefetchedScores berubah dari parent (saat live refresh)
 useEffect(() => {
  if (prefetchedScores) setScores(prefetchedScores);
 }, [prefetchedScores]);

 const fetchDashboard = async () => {
  try {
   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id}),
    cache: "no-store",
   });
   const result = await res.json();
   if (result.success) {
    setData(result.data);
    const currentParticipant =
     result.data.participants?.find(
      (item: any) =>
       item["ID Peserta"] === id || item["uniqueId"] === id,
     ) ||
      result.data.participants?.find(
       (item: any) => item["Order ID"] === id,
      ) ||
      result.data.participants?.[0];
     if (currentParticipant) {
     generateQR(currentParticipant);
    }
    // Hanya fetch scores sendiri jika tidak ada prefetchedScores dari parent
    if (!prefetchedScores) fetchScores();
   } else {
    setError(result.message);
   }
  } catch (err: any) {
   setError(err.message);
  } finally {
   setLoading(false);
  }
 };

 const fetchScores = async (silentRefresh = false) => {
  // Kalau parent sudah provide scores (isNested), skip fetch sendiri
  if (prefetchedScores !== undefined) return;
  if (!silentRefresh) setScoresLoading(true);
  try {
   const res = await fetch("/api/athlete-scores", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id}),
    cache: "no-store",
   });
   const result = await res.json();
   if (result.success) setScores(result.data || []);
  } catch (_) {
  } finally {
   if (!silentRefresh) setScoresLoading(false);
  }
 };

 const generateQR = async (p: any) => {
  try {
   const payloadObj = {
    id: p["ID Peserta"],
    nama: p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "-",
    klub: p["Klub"] || p["Kontingen"] || "-",
    kategori: p["Kategori"] || "-",
    ssId: "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8",
   };
   const res = await fetch("/api/generate-qr-string", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify(payloadObj),
   });
   const result = await res.json();
   if (result.success && result.encryptedStr) {
    const QRCode = (await import("qrcode")).default;
    // Clean dark gray QR code
    const qr = await QRCode.toDataURL(result.encryptedStr, {
     width: 340,
     margin: 1,
     color: {dark: "#111827", light: "#ffffff"},
    });
    setQrCode(qr);
   }
  } catch (_) {}
 };

  const compressImage = (file: File): Promise<string> => {
   return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
     const reader = new FileReader();
     reader.onload = () => resolve(reader.result as string);
     reader.onerror = (err) => reject(err);
     reader.readAsDataURL(file);
     return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
     const img = new Image();
     img.src = event.target?.result as string;
     img.onload = () => {
      const canvas = document.createElement("canvas");
      const MAX_DIM = 1200;
      let width = img.width;
      let height = img.height;
      if (width > height) {
       if (width > MAX_DIM) {
        height = Math.round((height * MAX_DIM) / width);
        width = MAX_DIM;
       }
      } else {
       if (height > MAX_DIM) {
        width = Math.round((width * MAX_DIM) / height);
        height = MAX_DIM;
       }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0, width, height);
      const dataUrl = canvas.toDataURL("image/jpeg", 0.75);
      resolve(dataUrl);
     };
     img.onerror = () => resolve(event.target?.result as string);
    };
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
   });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
   const fileList = e.target.files;
   if (!fileList || fileList.length === 0) return;
   setUploading(true);
   try {
    const filesPayload: {
     fileBase64: string;
     mimeType: string;
     fileName: string;
    }[] = [];

    for (let i = 0; i < fileList.length; i++) {
     const file = fileList[i];
     const fileBase64 = await compressImage(file);

     filesPayload.push({
      fileBase64,
      mimeType: "image/jpeg",
      fileName: file.name || `Bukti_${data?.orderId || id}_${i + 1}.jpg`,
     });
    }

    const activePart =
     data?.participants?.find(
      (item: any) =>
       item["ID Peserta"] === id || item["uniqueId"] === id,
     ) ||
     data?.participants?.find(
      (item: any) => item["Order ID"] === id,
     ) ||
     data?.participants?.[0];

    const partTagihan = Number(
      activePart?.["Total Belum Bayar"] !== undefined && Number(activePart?.["Total Belum Bayar"]) > 0
        ? activePart?.["Total Belum Bayar"]
        : (data?.totalBelumBayar || activePart?.["Total Tagihan"] || data?.total || 0)
    );

    const res = await fetch("/api/upload-bukti", {
     method: "POST",
     headers: {"Content-Type": "application/json"},
     body: JSON.stringify({ 
       orderId: data?.orderId || id, 
       participantId: activePart?.["ID Peserta"] || activePart?.["uniqueId"] || id,
       koordinator: data?.koordinator || "-", 
       klub: activePart?.["Klub"] || activePart?.["Kontingen"] || data?.participants?.[0]?.["Klub"] || data?.participants?.[0]?.["Kontingen"] || "-", 
       provinsi: activePart?.["Provinsi"] || data?.participants?.[0]?.["Provinsi"] || "-", 
       kabupatenKota: activePart?.["Kabupaten/Kota"] || data?.participants?.[0]?.["Kabupaten/Kota"] || "-", 
       totalTagihan: partTagihan, 
       files: filesPayload 
     }),
    });
    const result = await res.json().catch(() => null);
    if (res.ok && result?.success) {
     await fetchDashboard();
     showModal("Bukti pembayaran berhasil diunggah! Mohon menunggu verifikasi panitia.");
    } else {
     showModal(result?.message || `Gagal mengunggah bukti pembayaran (Status: ${res.status}).`);
    }
   } catch (err: any) {
    console.error("[ParticipantDashboard] ❌ Gagal upload bukti pembayaran:", err);
    showModal("Terjadi kesalahan saat mengunggah bukti pembayaran: " + (err?.message || "Koneksi terputus"));
   } finally {
    setUploading(false);
   }
  };

 // Socket connection
 useEffect(() => {
  fetchDashboard();
   const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
 const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
 const eventSlug = isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026";
 const SOCKET_URL =
  process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
 const socket = io(SOCKET_URL, { query: { event: eventSlug } });
  socket.on("sync_global_state", (state: any) => {
   if (state) setGlobalState((prev) => ({...prev, ...state}));
  });
  socket.on("global_state_changed", (state: any) => {
   if (state) setGlobalState((prev) => ({...prev, ...state}));
  });
  socket.on("livescore_updated", async () => {
   setIsRefreshing(true);
   await fetchScores(true);
   setIsRefreshing(false);
  });
  socket.on(
   "push_notification",
   ({title, body}: {title: string; body: string}) => {
    if ("Notification" in window && Notification.permission === "granted") {
     new Notification(title, {body, icon: "/fespatigarut.png"});
    }
   },
  );
  return () => {
   socket.disconnect();
  };
 }, [id]);

 useEffect(() => {
  if ("Notification" in window && Notification.permission === "default") {
   Notification.requestPermission();
  }
 }, []);

 if (loading)
  return (
   <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
    <div className="w-12 h-12 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
    <p className="text-gray-500 font-bold tracking-widest text-sm animate-pulse">
     MEMUAT DATA...
    </p>
   </div>
  );

 if (error)
  return (
   <div className="min-h-[60vh] flex items-center justify-center p-6">
    <div className="bg-red-50 border border-red-200 rounded-3xl p-8 max-w-md w-full text-center shadow-xl">
     <div className="text-5xl mb-4">⚠️</div>
     <h3 className="text-xl font-bold text-red-800 mb-2">Terjadi Kesalahan</h3>
     <p className="text-red-600/80 font-medium">{error}</p>
    </div>
   </div>
  );
 if (!data) return null;

  const p =
   data.participants?.find(
    (item: any) =>
     item["ID Peserta"] === id || item["uniqueId"] === id,
   ) ||
   data.participants?.find(
    (item: any) => item["Order ID"] === id,
   ) ||
   data.participants?.[0] ||
   {};

  // Prioritaskan status & bukti pembayaran perorangan peserta yang sedang dilihat
  const participantStatus = (p["Status Tagihan"] || "").toLowerCase();
  const currentStatus = participantStatus || data.statusTagihan?.toLowerCase() || "";
  const isLunas = currentStatus === "lunas";
  const participantBukti = p["Bukti Pembayaran"] || "";
  const rawBukti = participantBukti || data.buktiUrl || "";
  const hasBukti = Boolean(rawBukti && rawBukti.trim() !== "");
  const isDitolak = currentStatus === "ditolak";
  const isMenungguValidasi =
   !isLunas &&
   !isDitolak &&
   (hasBukti ||
    currentStatus === "menunggu validasi" ||
    currentStatus === "menunggu divalidasi" ||
    currentStatus === "revisi bukti");
  const isBelumBayar = !isLunas && !isDitolak && !isMenungguValidasi;
 const isHadir = p["Kehadiran"] === "Hadir";

 const getDirectImageUrl = (url: string) => {
  if (!url) return "";
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match?.[1])
   return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w500`;
  return url;
 };

  const getStatus = (done: boolean | string, loading?: boolean): StepStatus => {
   if (done === "done" || done === true) return "done";
   if (done === "loading" || loading) return "loading";
   return "pending";
  };

  const timelineSteps: TimelineStep[] = [
   {label: "Pendaftaran Online", status: "done"},
   {label: "Pembayaran & Bukti", status: getStatus(hasBukti || isLunas)},
   {label: "Validasi Panitia", status: getStatus(isLunas, isMenungguValidasi)},
   {label: "Daftar Ulang (Absen)", status: getStatus(isHadir)},
   {label: "Pertandingan", status: getStatus(globalState.tanding)},
   {label: "Pengumuman / UPP", status: getStatus(globalState.upp)},
   {label: "Sertifikat Elektronik", status: getStatus(globalState.sertifikat)},
  ];

  const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "-";
  const kontingen = p["Klub"] || p["Kontingen"] || data.koordinator || "-";
  const asalSekolah = p["Asal Sekolah"] && p["Asal Sekolah"] !== "-" ? p["Asal Sekolah"] : (p["asalSekolah"] && p["asalSekolah"] !== "-" ? p["asalSekolah"] : "");
  const provVal = p["Provinsi"] && p["Provinsi"] !== "-" ? p["Provinsi"] : "";
  const kabVal = p["Kabupaten/Kota"] && p["Kabupaten/Kota"] !== "-" ? p["Kabupaten/Kota"] : "";
  const wilayahStr = [kabVal, provVal].filter(Boolean).join(", ");
  const rawNoKta = p["No KTA"] || p["noKta"] || p.noKta || p["No. KTA"] || "";

  const isOfficial =
    Boolean(p.isOfficial) ||
    (p["Kategori"] || "").toString().toLowerCase().includes("official") ||
    (p["Kategori"] || "").toString().toLowerCase().includes("pendamping") ||
    (p.kategoriSlugs || []).some((s: string) => s.includes("official"));

  const fotoUploaded = p["Foto"] || p["fotoUrl"] || "";

  const isProvinsiMissing = !p["Provinsi"] || p["Provinsi"] === "-" || p["Provinsi"].trim() === "";
  const isKabupatenMissing = !p["Kabupaten/Kota"] || p["Kabupaten/Kota"] === "-" || p["Kabupaten/Kota"].trim() === "";
  const isProfileIncomplete = isProvinsiMissing || isKabupatenMissing;

  const rawNisn = p["NISN"] !== undefined ? p["NISN"] : (p["nisn"] !== undefined ? p["nisn"] : "");
  const isNisnMissing = rawNisn === null || rawNisn === undefined || rawNisn.toString().trim() === "";

  return (
   <div
    className={
     isNested
      ? "space-y-6"
      : "max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6 mt-6"
    }>
    {isProfileIncomplete && (
     <div className="bg-gradient-to-r from-yellow-50 to-orange-50 border-2 border-yellow-400 p-5 sm:p-6 mb-6 rounded-2xl shadow-sm">
      <h3 className="text-lg font-bold text-yellow-900 mb-2 flex items-center gap-2">
       <svg
        className="w-6 h-6 text-yellow-500"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth={2}
         d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
        />
       </svg>
       Lengkapi Data Wilayah Anda
      </h3>
      <p className="text-sm text-yellow-800 mb-4 font-medium">
       Kebijakan baru: Anda wajib mengisi <strong>Provinsi</strong> dan{" "}
       <strong>Kabupaten/Kota</strong> agar E-Sertifikat dan pencatatan ranking
       berjalan lancar. Silakan isi form di bawah ini sekarang:
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
       <div>
        <label className="block text-xs font-bold text-yellow-900 mb-1">
         PROVINSI
        </label>
        <input
         type="text"
         value={formProvinsi}
         onChange={(e) => setFormProvinsi(e.target.value)}
         placeholder="Contoh: Jawa Barat"
         className="w-full px-4 py-2.5 rounded-xl border border-yellow-300 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 outline-none text-black transition-all"
        />
       </div>
       <div>
        <label className="block text-xs font-bold text-yellow-900 mb-1">
         KABUPATEN / KOTA
        </label>
        <input
         type="text"
         value={formKabupaten}
         onChange={(e) => setFormKabupaten(e.target.value)}
         placeholder="Contoh: Kota Bandung"
         className="w-full px-4 py-2.5 rounded-xl border border-yellow-300 focus:border-yellow-500 focus:ring-2 focus:ring-yellow-200 outline-none text-black transition-all"
        />
       </div>
      </div>

      <button
       onClick={handleUpdateWilayah}
       disabled={isSubmittingWilayah || !formProvinsi || !formKabupaten}
       className="mt-4 bg-yellow-500 hover:bg-yellow-600 disabled:opacity-50 text-white font-bold py-2.5 px-6 rounded-xl shadow-sm transition-all w-full sm:w-auto flex items-center justify-center gap-2">
       {isSubmittingWilayah ? "Menyimpan..." : "Simpan Data Wilayah"}
      </button>
     </div>
    )}

    {isNisnMissing && (
     <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-400 p-5 sm:p-6 mb-6 rounded-2xl shadow-sm">
      <h3 className="text-lg font-bold text-blue-900 mb-2 flex items-center gap-2">
       <svg
        className="w-6 h-6 text-blue-500"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor">
        <path
         strokeLinecap="round"
         strokeLinejoin="round"
         strokeWidth={2}
         d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
        />
       </svg>
       Lengkapi Data NISN
      </h3>
      <p className="text-sm text-blue-800 mb-4 font-medium">
       Untuk keperluan kurasi prestasi atlet, silakan lengkapi <strong>Nomor Induk Siswa Nasional (NISN)</strong> Anda di bawah ini:
      </p>

      <div className="max-w-md">
       <label className="block text-xs font-bold text-blue-900 mb-1 uppercase">
        NISN (Nomor Induk Siswa Nasional)
       </label>
       <input
        type="text"
        value={formNisn}
        onChange={(e) => setFormNisn(e.target.value)}
        placeholder="Contoh: 0081234567 atau -"
        className="w-full px-4 py-2.5 rounded-xl border border-blue-300 focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none text-black transition-all font-mono"
       />
       <p className="text-xs text-blue-700 mt-1.5 font-medium">
        *Jika bukan pelajar, silakan isi dengan strip saja (-)
       </p>
      </div>

      <button
       onClick={() => handleUpdateNisn(p["ID Peserta"] || id)}
       disabled={isSubmittingNisn || !formNisn.trim()}
       className="mt-4 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 px-6 rounded-xl shadow-sm transition-all w-full sm:w-auto flex items-center justify-center gap-2">
       {isSubmittingNisn ? "Menyimpan..." : "Simpan NISN"}
      </button>
     </div>
    )}

   {/* ── 1. PREMIUM HERO HEADER ── */}
   <motion.div
    initial={{opacity: 0, y: 20}}
    animate={{opacity: 1, y: 0}}
    className="relative rounded-[2rem] overflow-hidden shadow-2xl bg-gray-900 border border-gray-800">
    <div className="absolute -top-32 -right-32 w-96 h-96 bg-red-600 rounded-full blur-[100px] opacity-20 pointer-events-none" />

    <div
     className={`relative flex flex-col items-center text-center ${isNested ? "p-6 sm:p-8" : "p-8 sm:p-12"}`}>
     <div className="relative mb-6">
      {fotoUploaded ? (
       <img
        src={getDirectImageUrl(fotoUploaded)}
        alt="Foto"
        className="w-32 h-32 sm:w-40 sm:h-40 rounded-full object-cover ring-4 ring-gray-800 shadow-2xl bg-gray-800"
       />
      ) : (
       <div className="w-32 h-32 sm:w-40 sm:h-40 rounded-full bg-gray-800 ring-4 ring-gray-700 flex items-center justify-center text-gray-500 shadow-2xl">
        <svg
         className="w-14 h-14 p-4 opacity-80"
         fill="currentColor"
         viewBox="0 0 20 20">
         <path
          fillRule="evenodd"
          d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
          clipRule="evenodd"
         />
        </svg>
       </div>
      )}
      {isHadir && (
       <div className="absolute bottom-0 right-1 sm:right-2 w-10 h-10 bg-green-500 rounded-full border-4 border-gray-900 flex items-center justify-center shadow-lg transform transition-transform hover:scale-110">
        <svg
         className="w-5 h-5 text-white"
         fill="currentColor"
         viewBox="0 0 20 20">
         <path
          fillRule="evenodd"
          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
          clipRule="evenodd"
         />
        </svg>
       </div>
      )}
     </div>

     <h2 className="text-3xl sm:text-4xl font-black text-white mb-2 tracking-tight">
      {nama}
     </h2>
     <p className="text-red-500 font-bold text-sm sm:text-base tracking-widest uppercase">
      {kontingen}
     </p>

     {/* Badges Info: ID, NISN, Asal Sekolah, Wilayah */}
     <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
      {p.evaluationTag && p.evaluationTag !== "-" && (
        <div className="px-4 py-1.5 rounded-full bg-blue-900/60 border border-blue-500/50 text-blue-300 text-sm font-bold tracking-wider shadow-inner flex items-center gap-1.5">
          <span>🏷️</span>
          <span>{p.evaluationTag}</span>
        </div>
      )}
      <div className="px-4 py-1.5 rounded-full bg-gray-800 border border-gray-700 text-gray-400 text-sm font-mono tracking-widest shadow-inner">
       ID: {p["ID Peserta"]}
      </div>
      {!isNisnMissing && rawNisn && (
       <div className="px-4 py-1.5 rounded-full bg-blue-950/60 border border-blue-800 text-blue-300 text-sm font-mono tracking-wider shadow-inner">
        NISN: {rawNisn}
       </div>
      )}
      {rawNoKta && rawNoKta !== "-" && (
       <div className="px-4 py-1.5 rounded-full bg-amber-950/60 border border-amber-800 text-amber-300 text-sm font-mono tracking-wider shadow-inner">
        No. KTA: {rawNoKta}
       </div>
      )}
      {asalSekolah && (
       <div className="px-4 py-1.5 rounded-full bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-semibold tracking-wide shadow-inner flex items-center gap-1.5">
        <span>🏫</span>
        <span>{asalSekolah}</span>
       </div>
      )}
      {wilayahStr && (
       <div className="px-4 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-slate-300 text-xs font-semibold tracking-wide shadow-inner flex items-center gap-1.5">
        <span>📍</span>
        <span>{wilayahStr}</span>
       </div>
      )}
     </div>

     <div className="flex flex-wrap justify-center gap-3 mt-8">
      <StatusPill
       icon={isLunas ? "✓" : isDitolak ? "✗" : isMenungguValidasi ? "⟳" : "⏳"}
       label={
        isLunas
         ? "PEMBAYARAN LUNAS"
         : isDitolak
           ? "BUKTI DITOLAK"
           : isMenungguValidasi
             ? "MENUNGGU VALIDASI"
             : "MENUNGGU PEMBAYARAN"
       }
       color={
        isLunas
         ? "green"
         : isDitolak
           ? "red"
           : isMenungguValidasi
             ? "yellow"
             : "gray"
       }
      />
      <StatusPill
       icon={isHadir ? "✓" : "○"}
       label={isHadir ? "TELAH DAFTAR ULANG" : "BELUM DAFTAR ULANG"}
       color={isHadir ? "green" : "gray"}
      />
     </div>
    </div>
   </motion.div>

   {/* ── 2. E-TICKET / VALIDATION CARD ── */}
   {(!isNested || isLunas) && (
    <motion.div
     initial={{opacity: 0, y: 20}}
     animate={{opacity: 1, y: 0}}
     transition={{delay: 0.1}}>
     {!isLunas ? (
      <div
       className={`rounded-[2rem] p-6 sm:p-8 border shadow-xl relative overflow-hidden bg-white ${
        isDitolak
         ? "border-red-200"
         : isMenungguValidasi
           ? "border-yellow-200"
           : "border-gray-200"
       }`}>
       <div className="relative z-10 space-y-6">
        {/* Header Card: Status & Total */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
         <div>
          <h3
           className={`text-lg sm:text-xl font-black flex items-center gap-2 ${
            isDitolak
             ? "text-red-700"
             : isMenungguValidasi
               ? "text-yellow-700"
               : "text-gray-800"
           }`}>
           {isDitolak
            ? "❌ Bukti Pembayaran Ditolak"
            : isMenungguValidasi
              ? "⟳ Sedang Diverifikasi Panitia..."
              : "⏳ Menunggu Pembayaran"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 font-medium mt-0.5">
           {isMenungguValidasi && !isDitolak
            ? "Panitia sedang mengecek mutasi transfer. Halaman akan update otomatis."
            : "Silakan selesaikan pembayaran untuk mendapatkan E-Ticket & QR Code Registrasi."}
          </p>
         </div>

          <div className="sm:text-right bg-gray-50 sm:bg-transparent p-3 sm:p-0 rounded-xl border sm:border-0 border-gray-200">
           <span className="text-xs text-gray-500 font-semibold block">
            {Number(p["Total Belum Bayar"] ?? data?.totalBelumBayar ?? 0) > 0 && Number(p["Total Lunas"] ?? data?.totalLunas ?? 0) > 0
             ? "Sisa Tagihan Belum Bayar:"
             : "Total Tagihan:"}
           </span>
           <span className="text-2xl font-black text-gray-900">
            Rp {Number(
              p["Total Belum Bayar"] !== undefined && Number(p["Total Belum Bayar"]) > 0
                ? p["Total Belum Bayar"]
                : (data?.totalBelumBayar && Number(data.totalBelumBayar) > 0
                  ? data.totalBelumBayar
                  : (p["Total Tagihan"] || data?.total || 0))
            ).toLocaleString("id-ID")}
           </span>
           {Number(p["Total Lunas"] ?? data?.totalLunas ?? 0) > 0 && Number(p["Total Belum Bayar"] ?? data?.totalBelumBayar ?? 0) > 0 && (
             <span className="text-[11px] text-emerald-600 font-semibold block mt-0.5">
               (Sudah Lunas: Rp {Number(p["Total Lunas"] ?? data?.totalLunas ?? 0).toLocaleString("id-ID")})
             </span>
           )}
          </div>
         </div>

        {/* Body: Rekening & Instruksi (jika belum bayar) */}
        {isBelumBayar && (
         <div className="space-y-4">
          <div className="p-5 sm:p-6 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 border border-blue-200/80 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm">
           <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-100/70 px-2.5 py-0.5 rounded-md">
             <span>🏦</span> Rekening Resmi Panitia
            </span>
            <div className="text-lg font-bold text-gray-800">
             {isSelekcab ? "Bank Mandiri" : "Bank Central Asia (BCA)"}
            </div>
            <div className="text-2xl sm:text-3xl font-mono font-black text-gray-900 tracking-wider">
             {isSelekcab ? "1770026066255" : "4460447688"}
            </div>
            <div className="text-sm font-semibold text-gray-600">
             Atas Nama: <strong className="text-gray-800">{isSelekcab ? "ALIF FIRMANSYAH" : "Ratih"}</strong>
            </div>
           </div>

           <button
            onClick={() => {
             const rek = isSelekcab ? "1770026066255" : "4460447688";
             const bankName = isSelekcab ? "Mandiri" : "BCA";
             navigator.clipboard.writeText(rek);
             showModal(`Nomor rekening ${bankName} ${rek} berhasil disalin!`);
            }}
            className="self-start sm:self-center px-4 py-2.5 bg-white hover:bg-blue-50 text-blue-700 text-xs font-bold rounded-xl border border-blue-200 shadow-sm transition-all flex items-center gap-2 active:scale-95">
            <svg
             className="w-4 h-4"
             fill="none"
             viewBox="0 0 24 24"
             stroke="currentColor">
             <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z"
             />
            </svg>
            Salin No. Rekening
           </button>
          </div>

          <p className="text-xs sm:text-sm text-gray-500 text-center">
           Setelah transfer berhasil, foto / screenshot bukti transfer lalu klik
           tombol di bawah ini:
          </p>
         </div>
        )}

        {/* Footer Action Button */}
        <div>
         {uploading ? (
          <div className="w-full flex items-center justify-center gap-3 text-center px-6 py-4 rounded-2xl font-bold text-gray-700 bg-gray-100 border border-gray-200 shadow-inner">
           <div className="w-5 h-5 border-3 border-blue-600 border-t-transparent rounded-full animate-spin" />
           <span>Sedang mengunggah bukti transfer ...</span>
          </div>
         ) : hasBukti && !isDitolak ? (
          <div className="space-y-2">
           {rawBukti.split(",").map((urlItem: string, idx: number) => {
            const cleanUrl = urlItem.trim();
            if (!cleanUrl) return null;
            const fullUrl = cleanUrl.startsWith("/") ? `https://api.sangsakala.com${cleanUrl}` : cleanUrl;
            return (
             <a
              key={idx}
              href={fullUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 text-center px-6 py-3.5 bg-white border-2 border-gray-200 hover:border-gray-300 text-gray-800 rounded-2xl font-bold shadow-sm hover:bg-gray-50 transition-all text-sm">
              <svg
               className="w-4 h-4 text-gray-600"
               fill="none"
               viewBox="0 0 24 24"
               stroke="currentColor">
               <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
               />
               <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
               />
              </svg>
              {rawBukti.split(",").length > 1
               ? `Lihat Foto Bukti #${idx + 1}`
               : "Lihat Bukti Transfer yang Telah Diunggah"}
             </a>
            );
           })}
          </div>
         ) : (
          <label
           className={`w-full flex items-center justify-center gap-2 text-center cursor-pointer px-6 py-4 rounded-2xl font-bold text-white shadow-lg transition-all hover:scale-[1.01] active:scale-98 ${
            isDitolak
             ? "bg-red-600 hover:bg-red-700 shadow-red-500/20"
             : "bg-gray-900 hover:bg-black shadow-gray-900/20"
           }`}>
           <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor">
            <path
             strokeLinecap="round"
             strokeLinejoin="round"
             strokeWidth={2}
             d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
            />
           </svg>
           {isDitolak
            ? "Unggah Ulang Bukti Transfer (Bisa >1 Foto)"
            : "Unggah Bukti Transfer (Bisa >1 Foto)"}
           <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
           />
          </label>
         )}
        </div>
       </div>
      </div>
     ) : (
      <div className="relative bg-white rounded-[2rem] shadow-xl shadow-gray-200/50 border border-gray-200 overflow-hidden">
       <div
        className={`px-6 py-4 text-center ${isHadir ? "bg-green-600" : isOfficial ? "bg-blue-600" : "bg-gray-900"}`}>
        <h3 className="text-white font-black tracking-[0.2em] uppercase text-sm drop-shadow-sm">
         {isHadir ? "✓ AKSES PERTANDINGAN DIBERIKAN" : isOfficial ? "PASS RESMI OFFICIAL / PENDAMPING" : "E-TICKET REGISTRASI"}
        </h3>
       </div>
       <div className="p-8 sm:p-12 flex flex-col items-center relative">
        {isHadir ? (
         <div className="text-center relative z-10">
          <div className="w-24 h-24 bg-green-50 text-green-600 rounded-full flex items-center justify-center mx-auto mb-6 ring-8 ring-green-50 shadow-inner border border-green-100">
           <svg
            className="w-12 h-12"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={3}>
            <path
             strokeLinecap="round"
             strokeLinejoin="round"
             d="M5 13l4 4L19 7"
            />
           </svg>
          </div>
          <h3 className="text-2xl font-black text-gray-900 mb-2">
           Daftar Ulang / Pengecekan Alat / Absen!
          </h3>
          <p className="text-gray-500 font-medium max-w-sm mx-auto">
           Akses masuk arena diberikan. Selamat mendampingi dan mendukung atlet Anda!
          </p>
         </div>
        ) : isOfficial ? (
         /* ========================================================================= */
         /* KARTU RESMI OFFICIAL / PENDAMPING DENGAN FOTO DAN QR UNTUK ABSEN */
         /* ========================================================================= */
         <div className="relative z-10 flex flex-col items-center w-full max-w-md text-center">
          <div className="mb-4">
           <span className="inline-block bg-blue-100 text-blue-800 text-[11px] font-extrabold uppercase px-3 py-1 rounded-full mb-2 tracking-wider">
            ID Card & Pass Official
           </span>
           <p className="text-xs text-gray-500 max-w-xs mx-auto">
            Foto ini akan dicetak di <strong className="text-gray-700">Pusat Cetak Dokumen</strong> panitia sebagai tanda pengenal resmi Anda di arena.
           </p>
          </div>

          {/* Preview Foto Official */}
          <div className="relative mb-4 group">
           {fotoUploaded ? (
            <div className="w-36 h-44 rounded-2xl overflow-hidden border-4 border-blue-500 shadow-xl bg-gray-100 flex items-center justify-center">
             <img
              src={getDirectImageUrl(fotoUploaded)}
              alt="Foto Official"
              className="w-full h-full object-cover"
             />
            </div>
           ) : (
            <div className="w-36 h-44 rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/50 flex flex-col items-center justify-center p-3 text-blue-400">
             <span className="text-4xl mb-2">📸</span>
             <span className="text-xs font-bold text-blue-700">Belum Ada Foto</span>
             <span className="text-[10px] text-blue-500 mt-1">Upload foto santai / sopan</span>
            </div>
           )}
          </div>

          {/* Tombol Upload Foto Official */}
          <div className="w-full max-w-xs mb-6">
           <label className="w-full flex items-center justify-center gap-2 cursor-pointer px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:scale-98 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-500/20 transition-all">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
             <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{uploadingOfficialPhoto ? "Menyimpan Foto..." : fotoUploaded ? "Ganti Foto Official" : "Upload Foto Official"}</span>
            <input
             type="file"
             accept="image/*"
             disabled={uploadingOfficialPhoto}
             onChange={(e) => handleUploadOfficialPhoto(e, p["ID Peserta"] || id)}
             className="hidden"
            />
           </label>
           <p className="text-[10px] text-gray-400 mt-1.5">
            Format formal / non-formal tapi sopan & nyantai (Maks. 5MB)
           </p>
          </div>

          {/* QR Code Kecil untuk Absen Registrasi Panitia */}
          <div className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-4 text-left">
           <div className="flex-1">
            <span className="text-xs font-bold text-gray-800 block">QR Absen Masuk Arena</span>
            <p className="text-[11px] text-gray-500 mt-0.5">
             Tunjukkan QR ini ke panitia di meja registrasi untuk absen kehadiran.
            </p>
            <span className="inline-block mt-2 font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
             {p["ID Peserta"]}
            </span>
           </div>
           <div className="w-20 h-20 bg-white border border-gray-200 rounded-xl p-1 shadow-sm shrink-0 flex items-center justify-center">
            {qrCode ? (
             <img src={qrCode} alt="QR Absen" className="w-full h-full object-contain" />
            ) : (
             <div className="text-[9px] text-gray-400 font-bold text-center">QR...</div>
            )}
           </div>
          </div>
         </div>
        ) : (
         <div className="relative z-10 flex flex-col items-center">
          <div className="bg-white p-4 rounded-3xl shadow-xl shadow-gray-200/50 border border-gray-100 mb-6 group transition-transform hover:scale-105">
           {qrCode ? (
            <img
             src={qrCode}
             alt="QR Code"
             className="w-48 h-48 sm:w-56 sm:h-56 rounded-xl"
            />
           ) : (
            <div className="w-48 h-48 sm:w-56 sm:h-56 bg-gray-50 animate-pulse rounded-xl flex items-center justify-center text-gray-400 font-bold text-sm">
             MEMBUAT QR...
            </div>
           )}
          </div>
          <p className="text-sm font-bold text-gray-600 bg-gray-50 px-6 py-2 rounded-full border border-gray-200">
           Scan di meja registrasi untuk absen
          </p>
         </div>
        )}
       </div>
       <div className="absolute top-[3.2rem] -left-4 w-8 h-8 bg-gray-50 rounded-full border-r border-gray-200 shadow-inner" />
       <div className="absolute top-[3.2rem] -right-4 w-8 h-8 bg-gray-50 rounded-full border-l border-gray-200 shadow-inner" />
       <div className="absolute top-[4.2rem] left-8 right-8 border-t-2 border-dashed border-gray-200" />
      </div>
     )}
    </motion.div>
   )}

   {/* ── 3. TIMELINE PERJALANAN ── */}
   {!isNested && (
    <motion.div
     initial={{opacity: 0, y: 20}}
     animate={{opacity: 1, y: 0}}
     transition={{delay: 0.2}}>
     <AthleteTimeline steps={timelineSteps} />
    </motion.div>
   )}

   {/* ── 4. SCORE CARDS PER KATEGORI ── */}
   {isLunas && (
    <motion.div
     initial={{opacity: 0, y: 20}}
     animate={{opacity: 1, y: 0}}
     transition={{delay: 0.3}}
     className=" space-y-6">
     {scoresLoading ? (
      <div className="flex flex-col items-center justify-center py-16 gap-4 bg-white rounded-3xl border border-gray-200 shadow-sm">
       <div className="w-10 h-10 border-4 border-red-600 border-t-transparent rounded-full animate-spin" />
       <span className="text-gray-400 font-bold tracking-widest text-sm">
        MENGAMBIL DATA SKOR...
       </span>
      </div>
     ) : scores.length === 0 ? (
      <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center shadow-sm">
       <div className="text-6xl mb-4 opacity-50 grayscale">🏹</div>
       <h3 className="text-xl font-bold text-gray-800 mb-2">
        Data Skor Belum Tersedia
       </h3>
       <p className="text-gray-500 font-medium">
        Skor akan muncul di sini secara real-time saat pertandingan Anda
        dimulai.
       </p>
      </div>
     ) : (
      scores.map((card) =>
       card.isOfficial ? (
        <OfficialCard
         key={card.kategoriKey}
         card={card}
        />
       ) : (
        <CategoryCard
         key={card.kategoriKey}
         card={card}
         participant={p}
         isSertifikatReady={globalState.sertifikat === "done" || globalState.sertifikat === true}
          certificateConfig={data?.certificateConfig}
        />
       ),
      )
     )}
    </motion.div>
   )}

   {isRefreshing && (
    <div className="fixed bottom-4 right-4 bg-red-600 text-white px-4 py-2 rounded-full shadow-lg font-bold text-sm animate-bounce z-50 flex items-center gap-2">
     Memperbarui Data...
    </div>
   )}

   {/* Custom Modal */}
   <AnimatePresence>
    {modalMsg && (
     <motion.div
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <motion.div
       initial={{scale: 0.9, y: 20}}
       animate={{scale: 1, y: 0}}
       exit={{scale: 0.9, y: 20}}
       className="bg-white rounded-2xl p-6 shadow-2xl max-w-sm w-full text-center">
       <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
        <svg
         className="w-8 h-8 text-blue-600"
         fill="none"
         viewBox="0 0 24 24"
         stroke="currentColor">
         <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
         />
        </svg>
       </div>
       <h3 className="text-xl font-bold text-gray-900 mb-2">Informasi</h3>
       <p className="text-gray-600 mb-6 font-medium leading-relaxed">
        {modalMsg}
       </p>
       <button
        onClick={() => setModalMsg("")}
        className="w-full bg-blue-600 text-white font-bold py-3 px-4 rounded-xl hover:bg-blue-700 active:scale-95 transition-all shadow-md shadow-blue-500/30">
        Tutup
       </button>
      </motion.div>
     </motion.div>
    )}
   </AnimatePresence>
  </div>
 );
}

