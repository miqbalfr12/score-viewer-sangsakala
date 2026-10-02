"use client";

import {TacticalOutline} from "./TacticalOutline";
import React, {useEffect, useState} from "react";
import {io} from "socket.io-client";
import {motion, AnimatePresence} from "framer-motion";
import CertificateTab from "./CertificateTab";
import {CheckCircle, Printer} from "lucide-react";
import Script from "next/script";
import { openDokuCheckout, DOKU_JOKUL_SCRIPT_URL } from "@/lib/doku-popup";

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

const getDirectImageUrl = (url: string) => {
 if (!url) return "";
 const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
 if (match?.[1])
  return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w500`;
 return url;
};

function AthleteAvatar({
 src,
 nama,
 isHadir,
 size = "md",
}: {
 src?: string;
 nama: string;
 isHadir?: boolean;
 size?: "md" | "lg";
}) {
 const [imgError, setImgError] = useState(false);
 const containerClass =
  size === "lg" ? "w-28 h-28 sm:w-36 sm:h-36" : "w-16 h-16 sm:w-20 sm:h-20";

 return (
  <div className="relative shrink-0">
   <div
    className={`${containerClass} clip-chamfer border border-white/20 bg-[#0B0E14] overflow-hidden shadow-md relative flex items-center justify-center`}>
    {src && !imgError ? (
     <img
      src={getDirectImageUrl(src)}
      alt={nama}
      onError={() => setImgError(true)}
      className="w-full h-full object-cover"
     />
    ) : (
     <div className="w-full h-full flex items-center justify-center text-slate-500 bg-[#0B0E14]">
      <svg
       className={`${size === "lg" ? "w-12 h-12" : "w-8 h-8"} opacity-50 text-slate-400`}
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
   </div>
   {isHadir && (
    <div
     className={`absolute ${size === "lg" ? "-bottom-1 -right-1 w-8 h-8 text-sm" : "bottom-0 right-0 w-5 h-5 text-[10px]"} bg-emerald-500 clip-chamfer flex items-center justify-center shadow-lg text-white font-black z-10`}>
     ✓
    </div>
   )}
  </div>
 );
}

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
  green: "bg-emerald-500/10 text-emerald-400 border-emerald-500/30",
  red: "bg-[#FF4655]/10 text-[#FF4655] border-[#FF4655]/30",
  yellow: "bg-amber-500/10 text-amber-400 border-amber-500/30",
  gray: "bg-slate-700/30 text-slate-400 border-slate-600/40",
 };
 return (
  <div
   className={`flex items-center gap-1.5 px-3 py-1.5 clip-chamfer-btn border shadow-lg ${colors[color]}`}>
   <span className="text-[10px] font-black">{icon}</span>
   <span className="font-display text-[9px] font-bold uppercase tracking-[0.15em]">
    {label}
   </span>
  </div>
 );
}

export function AthleteTimeline({steps}: {steps: TimelineStep[]}) {
 const completedCount = steps.filter((s) => s.status === "done").length;
 return (
  <div className="relative bg-[#0F141E]/95 clip-chamfer-card p-5 sm:p-6 mb-8 shadow-2xl border border-white/10 backdrop-blur-md overflow-hidden">
   {/* Corner Crosshairs */}
   <div className="absolute top-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
    +
   </div>
   <div className="absolute top-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
    +
   </div>
   <div className="absolute bottom-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
    +
   </div>
   <div className="absolute bottom-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
    +
   </div>

   {/* Top HUD Strip */}
   <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3 mb-4">
    <div className="flex items-center gap-2 text-[11px] font-mono text-[#FF4655] tracking-widest uppercase">
     <span className="inline-block w-2 h-2 bg-[#FF4655] animate-ping" />
     // PROTOKOL TAHAPAN // SYS.TIMELINE-2026
    </div>
    <div className="flex items-center gap-2 text-[10px] font-mono text-white/60 bg-white/5 px-2.5 py-0.5 border border-white/10">
     <span>PROGRESS:</span>
     <span className="text-white font-bold">
      {completedCount} / {steps.length} TAHAPAN SELESAI
     </span>
    </div>
   </div>

   {/* Grid of Steps */}
   <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 sm:gap-2.5">
    {steps.map((step, i) => {
     const isDone = step.status === "done";
     const isLoading = step.status === "loading";
     return (
      <div
       key={i}
       className={`relative p-2.5 sm:p-3 border transition-all text-left clip-chamfer-btn flex flex-col justify-between min-h-[82px] sm:min-h-[92px] ${
        isLoading
         ? "border-[#FF4655] bg-[#FF4655]/10 shadow-[0_0_15px_rgba(255,70,85,0.2)] ring-1 ring-[#FF4655]"
         : isDone
           ? "border-emerald-500/40 bg-emerald-500/5 text-white/90"
           : "border-white/10 bg-[#0B0E14] text-white/40"
       }`}>
       <div className="flex items-center justify-between mb-1">
        <span
         className={`text-[10px] font-mono font-bold tracking-wider ${
          isLoading
           ? "text-[#FF4655]"
           : isDone
             ? "text-emerald-400"
             : "text-white/40"
         }`}>
         // STEP 0${i + 1}
        </span>
        {isDone ? (
         <span className="text-emerald-400 text-xs font-black">✓</span>
        ) : isLoading ? (
         <span className="w-1.5 h-1.5 bg-[#FF4655] rounded-full animate-ping" />
        ) : (
         <span className="text-white/20 text-[10px] font-mono">⏳</span>
        )}
       </div>
       <div
        className={`font-display text-xs sm:text-[13px] font-bold uppercase tracking-wider leading-snug ${
         isLoading ? "text-white" : isDone ? "text-white" : "text-white/50"
        }`}>
        {step.label}
       </div>
       <div
        className={`text-[9px] font-mono uppercase tracking-widest mt-1.5 ${
         isDone
          ? "text-emerald-400 font-bold"
          : isLoading
            ? "text-[#FF4655] font-bold"
            : "text-white/30"
        }`}>
        {isDone ? "SELESAI" : isLoading ? "DIPROSES" : "MENUNGGU"}
       </div>
       {/* Bottom active line */}
       <div
        className={`absolute bottom-0 left-0 right-0 h-0.5 ${
         isLoading
          ? "bg-[#FF4655]"
          : isDone
            ? "bg-emerald-500"
            : "bg-transparent"
        }`}
       />
      </div>
     );
    })}
   </div>
  </div>
 );
}

function OfficialCard({card}: {card: CategoryScore}) {
 return (
  <div className="bg-[#121820] clip-chamfer shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-blue-500/20 overflow-hidden flex flex-col items-center justify-center py-12 px-6 relative">
   <div className="absolute inset-0 bg-blue-500/5 mix-blend-overlay"></div>
   <div className="w-16 h-16 bg-blue-500/10 text-blue-500 clip-chamfer border border-blue-500/30 flex items-center justify-center text-3xl mb-5 shadow-[0_0_15px_rgba(59,130,246,0.2)] relative z-10">
    🎫
   </div>
   <h3 className="font-display text-xl sm:text-2xl font-black text-white uppercase tracking-[0.1em] text-center mb-3 relative z-10">
    {card.kategoriNama}
   </h3>
   <p className="text-slate-400 font-medium text-center text-xs sm:text-sm max-w-md leading-relaxed relative z-10">
    Portal / Dashboard ini merupakan E-Tiket pendamping / official, sehingga
    tidak memiliki jadwal pertandingan (G-BT) ataupun pencatatan skor
    kualifikasi.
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
   className="bg-[#121820] clip-chamfer shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-white/5 overflow-hidden">
   {/* Header Solid Dark */}
   <div className="relative bg-[#0f141f] p-6 sm:px-8 sm:py-6 flex justify-between items-center border-b border-white/10">
    <div className="relative z-10">
     <div className="flex items-center gap-2 mb-3">
      <span className="text-[#FF4655] text-xl">🏹</span>
      <h4 className="text-white font-display font-black text-lg sm:text-xl tracking-[0.1em] uppercase">
       {card.kategoriNama}
      </h4>
     </div>
     {/* TABS */}
     <div className="flex flex-wrap gap-2">
      <button
       onClick={() => setActiveTab("kualifikasi")}
       className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
        ${activeTab === "kualifikasi" ? "bg-[#FF4655] text-white shadow-[0_0_10px_rgba(255,70,85,0.3)]" : "bg-[#1a2130] text-slate-400 border border-white/5 hover:text-white hover:bg-white/10"}`}>
       Kualifikasi
      </button>
      {card.showEliminasi && card.eliminasi && (
       <button
        onClick={() => setActiveTab("eliminasi")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
         ${activeTab === "eliminasi" ? "bg-[#FF4655] text-white shadow-[0_0_10px_rgba(255,70,85,0.3)]" : "bg-[#1a2130] text-slate-400 border border-white/5 hover:text-white hover:bg-white/10"}`}>
        Eliminasi
       </button>
      )}
      {card.showAduan && (
       <button
        onClick={() => setActiveTab("aduan")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
          ${activeTab === "aduan" ? "bg-[#FF4655] text-white shadow-[0_0_10px_rgba(255,70,85,0.3)]" : "bg-[#1a2130] text-slate-400 border border-white/5 hover:text-white hover:bg-white/10"}`}>
        Aduan
       </button>
      )}
      {isSertifikatReady && (
       <button
        onClick={() => setActiveTab("e-sertifikat")}
        className={`font-display text-[10px] sm:text-xs px-4 py-2 clip-chamfer-btn font-bold uppercase tracking-widest transition-all outline-none
          ${activeTab === "e-sertifikat" ? "bg-emerald-600 text-white shadow-[0_0_10px_rgba(16,185,129,0.3)]" : "bg-[#1a2130] text-slate-400 border border-white/5 hover:text-white hover:bg-white/10"}`}>
        E-Sertifikat
       </button>
      )}
     </div>
    </div>
    {activeTab !== "aduan" && activeTab !== "e-sertifikat" && (
     <div className="relative z-10 text-right pl-4">
      <div className="text-3xl sm:text-4xl font-display font-black text-white leading-none tracking-widest">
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
    <div className="p-6 sm:p-8 grid grid-cols-2 gap-4 sm:gap-6 bg-[#121820]">
     {/* Rank */}
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-[#1a2130] clip-chamfer border-b-2 border-white/10 hover:border-[#FF4655]/50 transition-colors text-center relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-t from-[#FF4655]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <span
       className={`relative z-10 font-display text-5xl sm:text-6xl font-black drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] ${card.isPending ? "text-slate-500 text-3xl sm:text-4xl" : "text-white"}`}>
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
     <div className="flex flex-col items-center justify-center p-4 sm:p-6 bg-[#1a2130] clip-chamfer border-b-2 border-white/10 hover:border-[#FF4655]/50 transition-colors text-center relative overflow-hidden group">
      <div className="absolute inset-0 bg-gradient-to-t from-[#FF4655]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <span
       className={`relative z-10 font-display text-5xl sm:text-6xl font-black drop-shadow-[0_0_10px_rgba(255,255,255,0.1)] ${card.isPending ? "text-slate-500 text-lg sm:text-xl" : "text-white"}`}>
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
    <div className="bg-[#121820]">
     <div className="p-6 sm:p-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-b border-white/5">
      <div className="flex items-center gap-4">
       <div className="w-14 h-14 bg-emerald-500/10 text-emerald-400 clip-chamfer border border-emerald-500/30 flex items-center justify-center text-2xl shadow-[0_0_15px_rgba(16,185,129,0.15)] shrink-0">
        📜
       </div>
       <div>
        <h4 className="font-display text-base sm:text-lg font-bold text-white uppercase tracking-wider mb-1">
         E-Sertifikat Resmi & Riwayat Skor
        </h4>
        <p className="text-slate-400 text-xs sm:text-sm max-w-md leading-relaxed">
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
     <div className="p-4 sm:p-6 bg-[#0f141f]">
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
     className="w-full bg-[#0f141f] hover:bg-white/5 p-4 border-t border-white/5 flex items-center justify-center gap-2 transition-colors outline-none cursor-pointer">
     <span className="font-display text-xs font-bold text-slate-400 uppercase tracking-widest">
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
      className="overflow-hidden bg-[#121820]">
      <div className="p-4 sm:p-6 space-y-8 border-t border-white/5">
       {/* Detail Table */}
       <div>
        <h3 className="font-display font-bold text-white tracking-[0.1em] uppercase mb-4 border-l-4 border-[#FF4655] pl-3 flex items-center gap-2">
         Data Rambahan
        </h3>
        {currentRambahanData.length > 0 ? (
         <div className="overflow-x-auto">
          <table className="w-full text-sm border-collapse bg-[#1a2130]">
           <thead className="bg-[#0f141f] text-slate-400 font-display tracking-wider uppercase text-[10px]">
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
             <th className="p-3 border border-white/5 text-center font-bold text-white w-24">
              Total
             </th>
            </tr>
           </thead>
           <tbody>
            {currentRambahanData.map((r) => (
             <tr
              key={r.nomor}
              className="hover:bg-white/5 transition-colors">
              <td className="p-3 border border-white/5 text-center font-display font-bold text-white">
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
                 className={`p-3 border border-white/5 text-center font-bold ${isPlus ? "text-[#FF4655]" : "text-slate-300"}`}>
                 {isPlus ? "6+" : s}
                </td>
               );
              })}
              <td className="p-3 border border-white/5 text-center font-display font-black text-[#FF4655] bg-[#0f141f]">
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
      className="overflow-hidden bg-[#121820]">
      <div className="p-4 sm:p-6 space-y-6 border-t border-white/5">
       <h3 className="font-display font-bold text-white tracking-[0.1em] uppercase mb-4 border-l-4 border-[#FF4655] pl-3 flex items-center gap-2">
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
           className={`p-5 clip-chamfer border ${match.status === "WIN" ? "bg-[#10B981]/10 border-[#10B981]/30 shadow-[0_0_15px_rgba(16,185,129,0.1)]" : match.status === "LOSE" ? "bg-[#FF4655]/10 border-[#FF4655]/30 shadow-[0_0_15px_rgba(255,70,85,0.1)]" : "bg-[#0f141f] border-white/10"}`}>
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
             <p className="font-display font-bold text-sm text-white uppercase tracking-wider">
              {match.me.name}
             </p>
             <p className="text-xs text-slate-500">{match.me.kontingen}</p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
             <div
              className={`w-10 h-10 flex items-center justify-center font-display font-black text-lg clip-chamfer shadow-inner ${match.status === "WIN" ? "bg-[#10B981]/20 text-[#10B981] border border-[#10B981]/50" : "bg-[#1a2130] border border-white/10 text-white"}`}>
              {match.me.totalScore}
             </div>
             <span className="font-display text-slate-500 font-black text-[10px] uppercase tracking-widest">
              VS
             </span>
             <div
              className={`w-10 h-10 flex items-center justify-center font-display font-black text-lg clip-chamfer shadow-inner ${match.status === "LOSE" ? "bg-[#FF4655]/20 text-[#FF4655] border border-[#FF4655]/50" : "bg-[#1a2130] border border-white/10 text-white"}`}>
              {match.opponent.totalScore}
             </div>
            </div>
            <div className="flex-1 text-left">
             <p className="font-display font-bold text-sm text-white uppercase tracking-wider">
              {match.opponent.name || "-"}
             </p>
             <p className="text-xs text-slate-500">
              {match.opponent.kontingen || "Bye"}
             </p>
            </div>
           </div>
           {/* RAMBAHAN DETAILS FOR ADUAN */}
           {(match.me.rambahanData?.length > 0 ||
            match.opponent.rambahanData?.length > 0) && (
            <div className="mt-5 pt-5 border-t border-white/5 overflow-x-auto">
             <table className="w-full text-xs text-center border-collapse">
              <thead>
               <tr className="font-display text-[9px] uppercase tracking-[0.2em] text-slate-500">
                <th className="py-2 border-b border-r border-white/5">
                 Rambahan
                </th>
                <th className="py-2 px-2 border-b border-white/5 w-2/5 text-white">
                 {match.me.name?.split(" ")[0] || "SAYA"}
                </th>
                <th className="py-2 px-2 border-b border-l border-white/5 w-2/5 text-white">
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
                  className="border-b border-white/5 last:border-0 hover:bg-white/5 transition-colors">
                  <td className="py-2 font-display font-bold text-slate-400 border-r border-white/5">
                   {rIdx + 1}
                  </td>
                  <td className="py-2 px-2">
                   <div className="flex items-center justify-center gap-1">
                    {meR?.arrows?.map((a: any, i: number) => {
                     const isPlus = a === "+" || a === "X" || a === "x";
                     return (
                      <span
                       key={i}
                       className={`w-5 h-5 bg-[#1a2130] border border-white/5 clip-chamfer-btn text-[10px] flex items-center justify-center font-bold ${isPlus ? "text-[#FF4655]" : "text-slate-300"}`}>
                       {a === "" || a === null ? "-" : isPlus ? "6+" : a}
                      </span>
                     );
                    })}
                    <span className="ml-2 w-6 h-6 flex items-center justify-center font-display font-bold text-blue-400 bg-blue-500/10 border border-blue-500/30 clip-chamfer-btn shadow-inner">
                     {meR?.totalRambahan || 0}
                    </span>
                   </div>
                  </td>
                  <td className="py-2 px-2 border-l border-white/5">
                   <div className="flex items-center justify-center gap-1">
                    <span className="mr-2 w-6 h-6 flex items-center justify-center font-display font-bold text-[#FF4655] bg-[#FF4655]/10 border border-[#FF4655]/30 clip-chamfer-btn shadow-inner">
                     {oppR?.totalRambahan || 0}
                    </span>
                    {oppR?.arrows?.map((a: any, i: number) => {
                     const isPlus = a === "+" || a === "X" || a === "x";
                     return (
                      <span
                       key={i}
                       className={`w-5 h-5 bg-[#1a2130] border border-white/5 clip-chamfer-btn text-[10px] flex items-center justify-center font-bold ${isPlus ? "text-[#FF4655]" : "text-slate-300"}`}>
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

// --- MAIN ---
export default function ParticipantDashboard({
 id,
 isNested = false,
 participantIndex,
 prefetchedScores,
 eventSlug,
}: {
 id: string;
 isNested?: boolean;
 participantIndex?: number;
 prefetchedScores?: CategoryScore[];
 eventSlug?: string;
}) {
 const [data, setData] = useState<any>(null);
 const [loading, setLoading] = useState(true);
 const [nestedExpanded, setNestedExpanded] = useState(false);
 const [nestedShowQr, setNestedShowQr] = useState(false);

 const [uploading, setUploading] = useState(false);
 const [formProvinsi, setFormProvinsi] = useState("");
 const [formKabupaten, setFormKabupaten] = useState("");
 const [isSubmittingWilayah, setIsSubmittingWilayah] = useState(false);

 const [formNisn, setFormNisn] = useState("");
 const [isSubmittingNisn, setIsSubmittingNisn] = useState(false);
 const [uploadingOfficialPhoto, setUploadingOfficialPhoto] = useState(false);

 const handleUploadOfficialPhoto = async (
  e: React.ChangeEvent<HTMLInputElement>,
  targetPartId: string,
 ) => {
  const file = e.target.files?.[0];
  if (!file) return;
  setUploadingOfficialPhoto(true);
  try {
   const base64Data = await compressImage(file);
   const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
   const res = await fetch(`${API_URL}/register/upload-foto-official`, {
    method: "POST",
    headers: {"Content-Type": "application/json"},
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
       if (
        item["ID Peserta"] === targetPartId ||
        item["uniqueId"] === targetPartId
       ) {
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
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
     id: id,
     provinsi: formProvinsi,
     kabupatenKota: formKabupaten,
    }),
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
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id: targetId, nisn: nisnVal}),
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
 const [checkingDoku, setCheckingDoku] = useState(false);

 const handleCheckDokuStatus = async (silent = false) => {
  if (!silent) setCheckingDoku(true);
  try {
   const lookup = data?.dokuInvoiceNumber || data?.orderId || id;
   const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
   const res = await fetch(`${API_URL}/payments/check-doku/${lookup}`);
   const json = await res.json();
   if (json.success && json.status === "SUCCESS") {
    showModal("Pembayaran telah diverifikasi LUNAS!");
    fetchDashboard();
   } else if (!silent) {
    showModal(json.message || `Status saat ini: ${json.status || "WAITING_PAYMENT"}. Silakan selesaikan pembayaran di DOKU.`);
   }
  } catch (e: any) {
   if (!silent) showModal("Gagal memeriksa status pembayaran: " + e.message);
  } finally {
   if (!silent) setCheckingDoku(false);
  }
 };

 const [openingCheckout, setOpeningCheckout] = useState(false);

 const handleOpenDokuPopup = async () => {
  const activeUrl = data?.dokuPaymentUrl || p?.dokuPaymentUrl;
  if (activeUrl && !data?.isDokuExpired) {
   openDokuCheckout(activeUrl);
   return;
  }

  setOpeningCheckout(true);
  try {
   const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
   const payableAmount = (data?.totalBelumBayar !== undefined && Number(data?.totalBelumBayar) > 0)
     ? Number(data.totalBelumBayar)
     : Number(data?.totalTagihan || data?.totalPrice || data?.total || 0);

   const unpaidKtaBundles = (data?.ktaBundles || []).filter(
     (kb: any) => !kb.isPaid && kb.ktaStatus !== "DALAM_PENGAJUAN" && (kb.ktaStatus !== "ACTIVE" || (!kb.ktaNumber && Number(kb.fee) > 0))
   );
   const isBundle = unpaidKtaBundles.length > 0;
   const endpoint = isBundle ? `${API_URL}/payments/bundle-checkout` : `${API_URL}/payments/checkout`;

   const totalKtaFee = unpaidKtaBundles.reduce((acc: number, k: any) => acc + (k.fee || 0), 0);
   const calculatedEventAmount = Math.max(0, payableAmount - totalKtaFee);

   const body: any = {
    orderId: data?.orderId || p?.["Order ID"] || id,
    amount: payableAmount,
   };
   if (isBundle) {
    body.bundleItems = unpaidKtaBundles.map((kb: any) => ({
      ...kb,
      noKta: kb.ktaNumber || kb.noKta,
      bundleFee: kb.fee,
    }));
    body.eventAmount = calculatedEventAmount;
   }

   const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
   });
   const json = await res.json();

   if (json.success && json.paymentUrl) {
    setData((prev: any) => ({
     ...prev,
     dokuPaymentUrl: json.paymentUrl,
     dokuInvoiceNumber: json.invoiceNumber,
     isDokuExpired: false,
    }));
    openDokuCheckout(json.paymentUrl);
   } else {
    if (activeUrl) openDokuCheckout(activeUrl);
    else showModal(json.message || "Gagal memperbarui sesi pembayaran.");
   }
  } catch (err: any) {
   if (activeUrl) openDokuCheckout(activeUrl);
   else showModal("Gagal memuat sesi pembayaran: " + err.message);
  } finally {
   setOpeningCheckout(false);
  }
 };

 // Sync jika prefetchedScores berubah dari parent (saat live refresh)
 useEffect(() => {
  if (prefetchedScores) setScores(prefetchedScores);
 }, [prefetchedScores]);

 const fetchDashboard = async () => {
  try {
   const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
   const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
   const isIhc = host.includes("indonesia-horsebow-competition") || host.includes("ihc");
   const activeSlug = eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

   const res = await fetch("/api/dashboard-data", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id, eventSlug: activeSlug}),
    cache: "no-store",
   });
   const result = await res.json();
   if (result.success) {
    setData(result.data);
    if (
     result.data.paymentMethod === "PAYMENT_GATEWAY" &&
     result.data.statusTagihan?.toLowerCase() !== "lunas"
    ) {
     const lookup = result.data.dokuInvoiceNumber || result.data.orderId || id;
     const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://api.sangsakala.com";
     fetch(`${API_URL}/payments/check-doku/${lookup}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((chk) => {
       const st = chk.status || chk.data?.status;
       if (chk.success && (st === "SUCCESS" || st === "LUNAS")) {
        fetchDashboard();
       }
      })
      .catch(() => {});
    }
    const currentParticipant =
     result.data.participants?.find(
      (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
     ) ||
     result.data.participants?.find((item: any) => item["Order ID"] === id) ||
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
   const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
   const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
   const isIhc = host.includes("indonesia-horsebow-competition") || host.includes("ihc");
   const activeSlug = eventSlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

   const res = await fetch("/api/athlete-scores", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({id, eventSlug: activeSlug}),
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
     (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
    ) ||
    data?.participants?.find((item: any) => item["Order ID"] === id) ||
    data?.participants?.[0];

   const partTagihan = Number(
    activePart?.["Total Belum Bayar"] !== undefined &&
     Number(activePart?.["Total Belum Bayar"]) > 0
     ? activePart?.["Total Belum Bayar"]
     : data?.totalBelumBayar ||
        activePart?.["Total Tagihan"] ||
        data?.total ||
        0,
   );

   const res = await fetch("/api/upload-bukti", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({
     orderId: data?.orderId || id,
     participantId:
      activePart?.["ID Peserta"] || activePart?.["uniqueId"] || id,
     koordinator: data?.koordinator || "-",
     klub:
      activePart?.["Klub"] ||
      activePart?.["Kontingen"] ||
      data?.participants?.[0]?.["Klub"] ||
      data?.participants?.[0]?.["Kontingen"] ||
      "-",
     provinsi:
      activePart?.["Provinsi"] || data?.participants?.[0]?.["Provinsi"] || "-",
     kabupatenKota:
      activePart?.["Kabupaten/Kota"] ||
      data?.participants?.[0]?.["Kabupaten/Kota"] ||
      "-",
     totalTagihan: partTagihan,
     files: filesPayload,
    }),
   });
   const result = await res.json().catch(() => null);
   if (res.ok && result?.success) {
    await fetchDashboard();
    showModal(
     "Bukti pembayaran berhasil diunggah! Mohon menunggu verifikasi panitia.",
    );
   } else {
    showModal(
     result?.message ||
      `Gagal mengunggah bukti pembayaran (Status: ${res.status}).`,
    );
   }
  } catch (err: any) {
   console.error(
    "[ParticipantDashboard] ❌ Gagal upload bukti pembayaran:",
    err,
   );
   showModal(
    "Terjadi kesalahan saat mengunggah bukti pembayaran: " +
     (err?.message || "Koneksi terputus"),
   );
  } finally {
   setUploading(false);
  }
 };

 // Socket connection
 useEffect(() => {
  fetchDashboard();
  const host =
   typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
  const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
  const eventSlug = isSelekcab
   ? "scoring-day-selekcab-garut-2026"
   : "indonesia-horsebow-competition-2026";
  const SOCKET_URL =
   process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
  const socket = io(SOCKET_URL, {query: {event: eventSlug}});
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
   <div className="flex flex-col items-center justify-center min-h-[60vh] gap-5">
    <div className="relative w-16 h-16 flex items-center justify-center">
     <div className="absolute inset-0 border-2 border-[#FF4655]/20 clip-chamfer animate-pulse" />
     <div className="w-10 h-10 border-3 border-[#FF4655] border-t-transparent rounded-full animate-spin" />
    </div>
    <p className="font-display text-slate-500 font-bold uppercase tracking-[0.25em] text-xs animate-pulse">
     MEMUAT DATA...
    </p>
   </div>
  );

 if (error)
  return (
   <div className="min-h-[60vh] flex items-center justify-center p-6">
    <div className="bg-[#121820] clip-chamfer border border-[#FF4655]/30 p-8 max-w-md w-full text-center shadow-[0_0_30px_rgba(255,70,85,0.1)] relative overflow-hidden">
     <div className="absolute top-0 right-0 w-48 h-48 bg-[#FF4655] opacity-[0.05] blur-[60px] pointer-events-none" />
     <div className="w-16 h-16 bg-[#FF4655]/10 clip-chamfer border border-[#FF4655]/30 flex items-center justify-center mx-auto mb-5 relative z-10">
      <span className="text-3xl">⚠️</span>
     </div>
     <h3 className="font-display text-xl font-bold text-white uppercase tracking-widest mb-3 relative z-10">
      TERJADI KESALAHAN
     </h3>
     <p className="text-[#FF4655]/80 font-medium text-sm relative z-10">
      {error}
     </p>
    </div>
   </div>
  );
 if (!data) return null;

 const p =
  data.participants?.find(
   (item: any) => item["ID Peserta"] === id || item["uniqueId"] === id,
  ) ||
  data.participants?.find((item: any) => item["Order ID"] === id) ||
  data.participants?.[0] ||
  {};

 // Event Sensing untuk Rekening Panitia & Konfigurasi Event
 const host = typeof window !== "undefined" ? window.location.hostname.toLowerCase() : "";
 const queryEvent = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("event") || "").toLowerCase() : "";
 const isSelekcab =
  host.includes("selekcab") ||
  host.includes("scoring-day") ||
  queryEvent.includes("selekcab") ||
  queryEvent.includes("scoring-day") ||
  Boolean(
   data?.eventSlug?.includes("selekcab") ||
   data?.eventSlug?.includes("scoring-day") ||
   data?.eventName?.toLowerCase().includes("selekcab") ||
   p?.["Event Slug"]?.toLowerCase().includes("selekcab") ||
   p?.["Event Name"]?.toLowerCase().includes("selekcab") ||
   p?.["eventSlug"]?.toLowerCase().includes("selekcab") ||
   p?.["eventName"]?.toLowerCase().includes("selekcab") ||
   p?.["Kategori Lomba"]?.toLowerCase().includes("selekcab") ||
   (p?.["Kategori"] || "").toLowerCase().includes("selekcab")
  );

 const bankName = isSelekcab ? "Bank Mandiri" : "Bank BCA";
 const bankRekening = isSelekcab ? "1770026066255" : "4460447688";
 const bankAtasNama = isSelekcab ? "Alif Firmansyah" : "Ratih";

 // Prioritaskan status & bukti pembayaran perorangan peserta yang sedang dilihat
 const participantStatus = (p["Status Tagihan"] || "").toLowerCase();
 const currentStatus =
  participantStatus || data.statusTagihan?.toLowerCase() || "";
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
 const isPaymentGateway = (data?.paymentMethod || p?.paymentMethod) === "PAYMENT_GATEWAY";
 const isBelumBayar = !isLunas && !isDitolak && !isMenungguValidasi;
 const isHadir = p["Kehadiran"] === "Hadir";
 const partPaid = Number(p["Total Lunas"] || p.totalLunas) || 0;
 const partUnpaid = Number(p["Total Belum Bayar"] || p.totalBelumBayar) || 0;
 const isPartPartial = partPaid > 0 && partUnpaid > 0;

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
  {
   label: isPaymentGateway ? "Pembayaran Online" : "Pembayaran & Bukti",
   status: getStatus(isPaymentGateway ? isLunas : (hasBukti || isLunas)),
  },
  {label: "Validasi Panitia", status: getStatus(isLunas, isMenungguValidasi)},
  {label: "Daftar Ulang (Absen)", status: getStatus(isHadir)},
  {label: "Pertandingan", status: getStatus(globalState.tanding)},
  {label: "Pengumuman / UPP", status: getStatus(globalState.upp)},
  {label: "Sertifikat Elektronik", status: getStatus(globalState.sertifikat)},
 ];

 const nama = p["Nama Atlet"] || p["Name"] || p["Nama Peserta"] || "-";
 const kontingen = p["Klub"] || p["Kontingen"] || data.koordinator || "-";
 const asalSekolah =
  p["Asal Sekolah"] && p["Asal Sekolah"] !== "-"
   ? p["Asal Sekolah"]
   : p["asalSekolah"] && p["asalSekolah"] !== "-"
     ? p["asalSekolah"]
     : "";
 const provVal = p["Provinsi"] && p["Provinsi"] !== "-" ? p["Provinsi"] : "";
 const kabVal =
  p["Kabupaten/Kota"] && p["Kabupaten/Kota"] !== "-" ? p["Kabupaten/Kota"] : "";
 const wilayahStr = [kabVal, provVal].filter(Boolean).join(", ");
 const rawNoKta = p["No KTA"] || p["noKta"] || p.noKta || p["No. KTA"] || "";

 const isOfficial =
  Boolean(p.isOfficial) ||
  (p["Kategori"] || "").toString().toLowerCase().includes("official") ||
  (p["Kategori"] || "").toString().toLowerCase().includes("pendamping") ||
  (p.kategoriSlugs || []).some((s: string) => s.includes("official"));

 const fotoUploaded = p["Foto"] || p["fotoUrl"] || "";

 const isProvinsiMissing =
  !p["Provinsi"] || p["Provinsi"] === "-" || p["Provinsi"].trim() === "";
 const isKabupatenMissing =
  !p["Kabupaten/Kota"] ||
  p["Kabupaten/Kota"] === "-" ||
  p["Kabupaten/Kota"].trim() === "";
 const isProfileIncomplete = isProvinsiMissing || isKabupatenMissing;

 const rawNisn =
  p["NISN"] !== undefined
   ? p["NISN"]
   : p["nisn"] !== undefined
     ? p["nisn"]
     : "";
 const isNisnMissing =
  rawNisn === null || rawNisn === undefined || rawNisn.toString().trim() === "";

 return (
  <div
   className={
    isNested
     ? "space-y-6"
     : "max-w-5xl mx-auto space-y-8 pb-16 px-4 sm:px-6 mt-6"
   }>
   {!isNested && <Script src={DOKU_JOKUL_SCRIPT_URL} strategy="afterInteractive" />}
   {isProfileIncomplete && (
    <div className="bg-[#121820] border-l-4 border-amber-500 p-5 sm:p-6 mb-6 clip-chamfer shadow-[0_0_20px_rgba(245,158,11,0.1)] relative overflow-hidden">
     <div className="absolute -right-10 -top-10 w-32 h-32 bg-amber-500 opacity-10 rounded-full blur-[40px] pointer-events-none" />
     <h3 className="font-display text-lg font-bold text-amber-500 uppercase tracking-widest mb-3 flex items-center gap-2">
      <svg
       className="w-5 h-5"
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
      {isNested || participantIndex
       ? `Lengkapi Data Wilayah Peserta #${participantIndex || 1}${nama && nama !== "-" ? ` — ${nama}` : ""}`
       : "Lengkapi Data Wilayah Anda"}
     </h3>
     <p className="text-sm text-slate-400 mb-5 font-medium leading-relaxed">
      Kebijakan baru: Anda wajib mengisi{" "}
      <strong className="text-white">Provinsi</strong> dan{" "}
      <strong className="text-white">Kabupaten/Kota</strong>{" "}
      {isNested && nama && nama !== "-" ? (
       <span>
        untuk atlet <strong className="text-white">{nama}</strong>{" "}
       </span>
      ) : null}
      agar E-Sertifikat dan pencatatan ranking berjalan lancar.
     </p>

     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div>
       <label className="font-display block text-[10px] font-bold text-amber-500 mb-1.5 uppercase tracking-widest">
        PROVINSI
       </label>
       <input
        type="text"
        value={formProvinsi}
        onChange={(e) => setFormProvinsi(e.target.value)}
        placeholder="Contoh: Jawa Barat"
        className="w-full px-4 py-3 bg-[#0f141f] border border-white/10 text-white focus:border-amber-500 focus:bg-amber-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
       />
      </div>
      <div>
       <label className="font-display block text-[10px] font-bold text-amber-500 mb-1.5 uppercase tracking-widest">
        KABUPATEN / KOTA
       </label>
       <input
        type="text"
        value={formKabupaten}
        onChange={(e) => setFormKabupaten(e.target.value)}
        placeholder="Contoh: Kabupaten Garut"
        className="w-full px-4 py-3 bg-[#0f141f] border border-white/10 text-white focus:border-amber-500 focus:bg-amber-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
       />
      </div>
     </div>

     <button
      onClick={handleUpdateWilayah}
      disabled={isSubmittingWilayah || !formProvinsi || !formKabupaten}
      className="mt-5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-display text-[11px] font-bold py-3 px-6 clip-chamfer-btn uppercase tracking-widest transition-all w-full sm:w-auto flex items-center justify-center shadow-[0_0_15px_rgba(217,119,6,0.3)]">
      {isSubmittingWilayah ? "MENSINKRONISASI..." : "SIMPAN WILAYAH"}
     </button>
    </div>
   )}

   {isNisnMissing && (
    <div className="bg-[#121820] border-l-4 border-blue-500 p-5 sm:p-6 mb-6 clip-chamfer shadow-[0_0_20px_rgba(59,130,246,0.1)] relative overflow-hidden">
     <div className="absolute -right-10 -top-10 w-32 h-32 bg-blue-500 opacity-10 rounded-full blur-[40px] pointer-events-none" />
     <h3 className="font-display text-lg font-bold text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-2">
      <svg
       className="w-5 h-5"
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
      {isNested || participantIndex
       ? `Lengkapi Data NISN Peserta #${participantIndex || 1}${nama && nama !== "-" ? ` — ${nama}` : ""}`
       : "Lengkapi Data NISN"}
     </h3>
     <p className="text-sm text-slate-400 mb-5 font-medium leading-relaxed">
      Untuk keperluan kurasi prestasi atlet, silakan lengkapi{" "}
      <strong className="text-white">Nomor Induk Siswa Nasional (NISN)</strong>{" "}
      {isNested && nama && nama !== "-" ? (
       <span>
        untuk atlet <strong className="text-white">{nama}</strong> di bawah ini:
       </span>
      ) : (
       <span>Anda di bawah ini:</span>
      )}
     </p>

     <div className="max-w-md">
      <label className="font-display block text-[10px] font-bold text-blue-400 mb-1.5 uppercase tracking-widest">
       NISN (NOMOR INDUK SISWA NASIONAL)
      </label>
      <input
       type="text"
       value={formNisn}
       onChange={(e) => setFormNisn(e.target.value)}
       placeholder="Contoh: 0081234567 atau -"
       className="w-full px-4 py-3 bg-[#0f141f] border border-white/10 text-white focus:border-blue-500 focus:bg-blue-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
      />
      <p className="text-xs text-slate-500 mt-2 font-medium">
       *Jika bukan pelajar, silakan isi dengan strip saja (-)
      </p>
     </div>

     <button
      onClick={() => handleUpdateNisn(p["ID Peserta"] || id)}
      disabled={isSubmittingNisn || !formNisn.trim()}
      className="mt-5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-display text-[11px] font-bold py-3 px-6 clip-chamfer-btn uppercase tracking-widest transition-all w-full sm:w-auto flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.3)]">
      {isSubmittingNisn ? "MENSINKRONISASI..." : "SIMPAN NISN"}
     </button>
    </div>
   )}

   {isNested ? (
    /* ═══════════════════════════════════════════════════════════════════ */
    /* ── NESTED TACTICAL ROSTER CARD (COLLECTIVE DASHBOARD VIEW) ── */
    /* ═══════════════════════════════════════════════════════════════════ */
    <div className="relative bg-[#0F141E]/95 clip-chamfer-card shadow-xl overflow-hidden backdrop-blur-md transition-all mb-4 group">
     <TacticalOutline
      variant="card"
      className="text-white/15 group-hover:text-[#FF4655]/40 transition-colors"
      zIndex="z-20"
     />
     {/* Corner Crosshairs */}
     <div className="absolute top-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
      +
     </div>
     <div className="absolute top-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
      +
     </div>

     {/* Top Header Bar */}
     <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-[#0B0E14] border-b border-white/10">
      <div className="flex items-center gap-2.5 font-mono text-xs text-[#FF4655] font-bold tracking-widest uppercase">
       <span className="inline-block w-2 h-2 bg-[#FF4655]" />
       <span>PESERTA #{participantIndex || 1}</span>
       <span className="text-white/30">•</span>
       <span className="text-white/60">ID: {p["ID Peserta"]}</span>
      </div>
      <div className="flex items-center gap-2">
       <StatusPill
        icon={isHadir ? "✓" : "○"}
        label={isHadir ? "HADIR" : "BELUM ABSEN"}
        color={isHadir ? "green" : "gray"}
       />
       <StatusPill
        icon={isLunas ? "✓" : "⏳"}
        label={isLunas ? "LUNAS" : isPartPartial ? "SEBAGIAN LUNAS" : "PENDING"}
        color={isLunas ? "green" : isPartPartial ? "yellow" : "yellow"}
       />
      </div>
     </div>

     {/* Compact Athlete Summary Row */}
     <div className="p-4 sm:p-6 flex flex-col md:flex-row items-center justify-between gap-5">
      <div className="flex items-center gap-4 flex-1 w-full min-w-0">
       <AthleteAvatar
        src={fotoUploaded}
        nama={nama}
        isHadir={isHadir}
        size="md"
       />

       {/* Athlete Details */}
       <div className="text-left flex-1 min-w-0">
        <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-white tracking-wide truncate leading-tight">
         {nama}
        </h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-mono text-white/60">
         {asalSekolah && <span>🏫 {asalSekolah}</span>}
         {rawNisn && <span>• NISN: {rawNisn}</span>}
         {rawNoKta && rawNoKta !== "-" && <span>• KTA: {rawNoKta}</span>}
        </div>
        {p.bundleKta && (p.ktaFee > 0 || (p.bundleType && p.ktaNumber)) && (() => {
         const isKtaPaid = p.isKtaPaid ?? (p.ktaStatus === "ACTIVE" || p.ktaStatus === "DALAM_PENGAJUAN");
         return (
          <div className="flex flex-wrap items-center gap-2 mt-1.5 text-[11px] font-mono">
           <span className={`px-2 py-0.5 border clip-chamfer-btn font-bold ${
            isKtaPaid ? "bg-blue-500/10 text-blue-400 border-blue-500/20" : "bg-amber-500/10 text-amber-300 border-amber-500/20"
           }`}>
            🪪 {p.bundleType === "RENEWAL" ? "Perpanjangan KTA" : "Pembuatan KTA Baru"} (+Rp {Number(p.ktaFee > 0 ? p.ktaFee : (p.bundleType === "RENEWAL" ? 80000 : 125000)).toLocaleString("id-ID")})
           </span>
           <span className={`px-1.5 py-0.5 text-[9px] font-display font-bold uppercase clip-chamfer-btn ${
            p.ktaStatus === "ACTIVE"
             ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
             : isKtaPaid
               ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
               : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
           }`}>
            {p.ktaStatus === "ACTIVE" ? "✓ KTA AKTIF" : isKtaPaid ? "KTA DIAJUKAN" : "⏳ PENDING"}
           </span>
          </div>
         );
        })()}
        {/* Category Chips */}
        <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
         {scores.length > 0 ? (
          scores.map((sc: any, scIdx: number) => {
           const isCatLunas = sc.isFreePass || (sc.paymentStatus || "").toUpperCase() === "LUNAS";
           return (
            <span
             key={scIdx}
             className={`px-2.5 py-1 clip-chamfer-btn border font-display text-[10px] uppercase font-bold tracking-wider flex items-center gap-1.5 ${
              isCatLunas
               ? "bg-white/5 border-white/10 text-white"
               : "bg-amber-500/10 border-amber-500/30 text-amber-300"
             }`}>
             <span>🏹 {sc.kategoriNama}</span>
             <span className={`text-[8px] px-1 py-0.5 clip-chamfer-btn font-mono ${
              isCatLunas ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "bg-amber-500/20 text-amber-400 border border-amber-500/40"
             }`}>
              {isCatLunas ? "LUNAS" : "PENDING"}
             </span>
            </span>
           );
          })
         ) : (
          <span className="px-2 py-0.5 clip-chamfer-btn bg-white/5 border border-white/10 text-white/50 font-display text-[10px] uppercase font-bold">
           {p["Kategori"] || p["Kategori Lomba"] || "Kategori Terdaftar"}
          </span>
         )}
        </div>
       </div>
      </div>

      {/* Right: Score Quick View & Actions (Stacked Column with Equal Width) */}
      {isLunas && (
       <div className="flex flex-col gap-2 w-full sm:w-[220px] justify-center shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-white/5">
       {/* Quick Score Preview: Kualifikasi & Eliminasi */}
       {(() => {
        if (scores.length === 0 || scores[0].isOfficial) return null;
        const primaryScore = scores[0];
        const kualRank = primaryScore.kualifikasi?.rank;
        const kualTotal = primaryScore.kualifikasi?.totalSkor;
        const elimRank = primaryScore.eliminasi?.rank;
        const elimTotal = primaryScore.eliminasi?.totalSkor;
        const hasKual = kualTotal && Number(kualTotal) > 0;
        const hasElim = Boolean(
         primaryScore.showEliminasi &&
         primaryScore.eliminasi &&
         elimTotal &&
         Number(elimTotal) > 0,
        );

        if (!hasKual && !hasElim) return null;

        return (
         <div className="flex flex-col gap-1.5 w-full">
          {/* Kualifikasi Box */}
          <div className="w-full grid grid-cols-2 divide-x divide-white/10 bg-[#0B0E14] border border-white/10 py-1.5 px-2 clip-chamfer-btn text-center shadow-inner">
           <div className="px-1 flex flex-col justify-center">
            <span className="text-[7.5px] font-mono text-white/40 uppercase block leading-tight">
             // RANK KUAL
            </span>
            <span className="text-sm font-display font-black text-white leading-tight mt-0.5">
             #{kualRank || "-"}
            </span>
           </div>
           <div className="px-1 flex flex-col justify-center">
            <span className="text-[7.5px] font-mono text-white/40 uppercase block leading-tight">
             // TOTAL KUAL
            </span>
            <span className="text-sm font-display font-black text-[#FF4655] leading-tight mt-0.5">
             {kualTotal || 0}
            </span>
           </div>
          </div>

          {/* Eliminasi Box */}
          {hasElim && (
           <div className="w-full grid grid-cols-2 divide-x divide-white/10 bg-[#0B0E14] border border-white/10 py-1.5 px-2 clip-chamfer-btn text-center shadow-inner">
            <div className="px-1 flex flex-col justify-center">
             <span className="text-[7.5px] font-mono text-white/40 uppercase block leading-tight">
              // RANK ELIM
             </span>
             <span className="text-sm font-display font-black text-white leading-tight mt-0.5">
              #{elimRank || "-"}
             </span>
            </div>
            <div className="px-1 flex flex-col justify-center">
             <span className="text-[7.5px] font-mono text-white/40 uppercase block leading-tight">
              // TOTAL ELIM
             </span>
             <span className="text-sm font-display font-black text-[#FF4655] leading-tight mt-0.5">
              {elimTotal || 0}
             </span>
            </div>
           </div>
          )}
         </div>
        );
       })()}

       {/* QR Toggle Button if not checked in */}
       {isLunas && !isHadir && (
        <button
         type="button"
         onClick={() => setNestedShowQr(!nestedShowQr)}
         className="w-full py-1.5 px-3 clip-chamfer-btn bg-white/5 hover:bg-white/10 border border-white/10 text-white font-display text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer text-center"
         title="Tampilkan QR E-Ticket">
         {nestedShowQr ? "TUTUP QR TIKET" : "QR TIKET MASUK"}
        </button>
       )}

       {/* Toggle Scorecard Button */}
       <button
        type="button"
        onClick={() => setNestedExpanded(!nestedExpanded)}
        className="w-full py-2 px-3 clip-chamfer-btn bg-[#FF4655]/10 hover:bg-[#FF4655]/20 border border-[#FF4655]/30 text-white font-display text-xs font-bold uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_10px_rgba(255,70,85,0.15)]">
        <span>{nestedExpanded ? "TUTUP SCORECARD" : "LIHAT SCORECARD"}</span>
        <span
         className={`transform transition-transform text-xs ${nestedExpanded ? "rotate-180" : ""}`}>
         ▼
        </span>
       </button>
      </div>
      )}
     </div>

     {/* QR Access Panel for this participant */}
     {nestedShowQr && isLunas && (
      <div className="p-6 border-t border-white/10 bg-[#0B0E14] flex flex-col items-center text-center animate-in fade-in duration-200">
       <div className="bg-white p-3 clip-chamfer border-2 border-white/20 mb-3 shadow-[0_0_25px_rgba(255,255,255,0.15)]">
        {qrCode ? (
         <img
          src={qrCode}
          alt="QR Code"
          className="w-40 h-40"
         />
        ) : (
         <div className="w-40 h-40 bg-slate-200 animate-pulse flex items-center justify-center text-slate-500 font-mono text-xs">
          MEMBUAT_QR...
         </div>
        )}
       </div>
       <span className="text-[10px] font-mono text-white/60 tracking-widest uppercase">
        // SCAN DI PINTU MASUK / MEJA REGISTRASI ULANG WASIT
       </span>
      </div>
     )}

     {/* Expandable Scorecards */}
     {nestedExpanded && isLunas && (
      <div className="p-4 sm:p-6 border-t border-white/10 bg-[#0B0E14]/80 space-y-4 animate-in fade-in duration-300">
       <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase mb-2">
        <span className="inline-block w-2 h-2 bg-[#FF4655]" />
        // SCORECARD & LEMBAR PERTANDINGAN
       </div>
       {scores.length === 0 ? (
        <div className="text-center py-8 text-white/40 font-mono text-xs border border-white/5 p-6 bg-[#121820] clip-chamfer">
         // DATA SKOR BELUM TERSEDIA UNTUK ATLET INI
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
           isSertifikatReady={Boolean(
            globalState.sertifikat === "done" ||
            globalState.sertifikat === true,
           )}
           certificateConfig={data?.certificateConfig}
          />
         ),
        )
       )}
      </div>
     )}
    </div>
   ) : (
    /* ═══════════════════════════════════════════════════════════════════ */
    /* ── STANDALONE PARTICIPANT DASHBOARD (DIRECT LINK VIEW) ── */
    /* ═══════════════════════════════════════════════════════════════════ */
    <>
     {/* ── 1. TACTICAL HERO PROFILE DOSSIER ── */}
     <motion.div
      initial={{opacity: 0, y: 20}}
      animate={{opacity: 1, y: 0}}
      className="relative bg-[#0F141E]/95 clip-chamfer-card p-6 sm:p-8 mb-6 shadow-2xl backdrop-blur-md overflow-hidden">
      <TacticalOutline
       variant="card"
       className="text-white/15"
       zIndex="z-20"
      />
      {/* Corner Crosshairs */}
      <div className="absolute top-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
       +
      </div>
      <div className="absolute top-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
       +
      </div>
      <div className="absolute bottom-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
       +
      </div>
      <div className="absolute bottom-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
       +
      </div>

      {/* Top HUD Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4 mb-6">
       <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase">
        <span className="inline-block w-2 h-2 bg-[#FF4655] animate-ping" />
        // OPERATIONAL DOSSIER // SYS.ATHLETE-2026
       </div>
       <div className="flex items-center gap-2 text-[11px] font-mono text-white/60 bg-white/5 px-2.5 py-1 border border-white/10">
        <span className={isLunas ? "text-emerald-400" : "text-amber-400"}>
         ●
        </span>
        <span>
         {isLunas ? "VERIFIED ACCESS CLEARED" : "AUTHENTICATION REQUIRED"}
        </span>
       </div>
      </div>

      {/* Athlete Identity Row */}
      <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 pb-6 border-b border-white/10">
       <AthleteAvatar
        src={fotoUploaded}
        nama={nama}
        isHadir={isHadir}
        size="lg"
       />

       {/* Athlete Names & Kontingen */}
       <div className="flex-1 text-center sm:text-left">
        <div className="font-mono text-[#FF4655] font-bold text-xs tracking-[0.2em] uppercase mb-1.5 flex items-center justify-center sm:justify-start gap-2">
         <span>// KONTINGEN</span>
         <span>•</span>
         <span>{kontingen}</span>
        </div>
        <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight uppercase leading-none mb-3">
         {nama}
        </h1>

        {/* Status Chips */}
        <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
         <StatusPill
          icon={
           isLunas ? "✓" : isDitolak ? "✗" : isMenungguValidasi ? "⟳" : "⏳"
          }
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
         {p.evaluationTag && p.evaluationTag !== "-" && (
          <div className="px-3 py-1.5 clip-chamfer-btn bg-blue-500/10 border border-blue-500/30 text-blue-300 text-[10px] font-display font-bold uppercase tracking-[0.15em] shadow-inner flex items-center gap-1.5">
           <span>🏷️</span>
           <span>{p.evaluationTag}</span>
          </div>
         )}
        </div>
       </div>
      </div>

      {/* HUD Specs Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mt-5">
       <div className="bg-[#0B0E14] border border-white/10 p-3 clip-chamfer-btn text-left">
        <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block mb-0.5">
         // ID PESERTA
        </span>
        <span className="text-xs font-mono font-bold text-white tracking-wider">
         {p["ID Peserta"]}
        </span>
       </div>
       <div className="bg-[#0B0E14] border border-white/10 p-3 clip-chamfer-btn text-left">
        <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block mb-0.5">
         // NISN
        </span>
        <span className="text-xs font-mono font-bold text-white tracking-wider">
         {rawNisn || "-"}
        </span>
       </div>
       <div className="bg-[#0B0E14] border border-white/10 p-3 clip-chamfer-btn text-left">
        <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block mb-0.5">
         // ASAL SEKOLAH
        </span>
        <span className="text-xs font-sans font-bold text-white truncate block">
         {asalSekolah || "-"}
        </span>
       </div>
       <div className="bg-[#0B0E14] border border-white/10 p-3 clip-chamfer-btn text-left">
        <span className="text-[9px] font-mono text-white/40 uppercase tracking-widest block mb-0.5">
         // WILAYAH
        </span>
        <span className="text-xs font-sans font-bold text-white truncate block">
         {wilayahStr || "-"}
        </span>
       </div>
      </div>
       {p.bundleKta && (p.ktaFee > 0 || (p.bundleType && p.ktaNumber)) && (
        <div className="mt-3 bg-[#0B0E14] border border-blue-500/20 p-3.5 clip-chamfer-btn flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left">
         <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-500/10 clip-chamfer border border-blue-500/20 flex items-center justify-center text-base">
           🪪
          </div>
          <div>
           <div className="font-display font-bold text-white text-xs uppercase tracking-wider">
            Layanan KTA FESPATI: {p.bundleType === "RENEWAL" ? "Perpanjangan KTA" : "Pembuatan KTA Baru"}
           </div>
           <div className="text-[11px] font-mono text-slate-400 mt-0.5">
            Biaya: Rp {Number(p.ktaFee > 0 ? p.ktaFee : (p.bundleType === "RENEWAL" ? 80000 : 125000)).toLocaleString("id-ID")} {p.ktaNumber ? `• No KTA: ${p.ktaNumber}` : ""}
           </div>
          </div>
         </div>
         <span className={`px-2.5 py-1 text-[10px] font-display font-bold uppercase clip-chamfer-btn self-start sm:self-center ${
          p.ktaStatus === "ACTIVE" 
            ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30" 
            : p.isPaid 
              ? "bg-blue-500/20 text-blue-400 border border-blue-500/30" 
              : "bg-amber-500/20 text-amber-400 border border-amber-500/30"
         }`}>
          {p.ktaStatus === "ACTIVE" 
            ? "✓ KTA AKTIF" 
            : p.isPaid 
              ? "⏳ KTA DALAM PENGAJUAN" 
              : "⏳ MENUNGGU PEMBAYARAN"}
         </span>
        </div>
       )}
     </motion.div>

     {/* ── 2. TIMELINE TAHAPAN ── */}
     <motion.div
      initial={{opacity: 0, y: 20}}
      animate={{opacity: 1, y: 0}}
      transition={{delay: 0.1}}>
      <AthleteTimeline steps={timelineSteps} />
     </motion.div>

     {/* ── 3. E-TICKET / VALIDATION CARD ── */}
     <motion.div
      initial={{opacity: 0, y: 20}}
      animate={{opacity: 1, y: 0}}
      transition={{delay: 0.2}}>
      {!isLunas ? (
       <div
        className={`clip-chamfer p-6 sm:p-8 border relative overflow-hidden bg-[#121820] shadow-[0_0_20px_rgba(0,0,0,0.5)] mb-8 ${
         isDitolak
          ? "border-[#FF4655]"
          : isMenungguValidasi
            ? "border-amber-500"
            : "border-white/10"
        }`}>
        <div className="relative z-10 space-y-6">
         {/* Header Card: Status & Total */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-white/10">
          <div>
           <h3
            className={`font-display text-lg sm:text-xl font-bold uppercase tracking-widest flex items-center gap-2 ${
             isDitolak
              ? "text-[#FF4655]"
              : isMenungguValidasi
                ? "text-amber-500"
                : "text-white"
            }`}>
            {isDitolak
             ? "❌ Bukti Pembayaran Ditolak"
             : isMenungguValidasi
               ? "⟳ Sedang Diverifikasi Panitia..."
               : "⏳ Menunggu Pembayaran"}
           </h3>
           <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
            {isMenungguValidasi && !isDitolak
             ? "Panitia sedang mengecek mutasi transfer. Halaman akan update otomatis."
             : "Silakan selesaikan pembayaran untuk mendapatkan E-Ticket & QR Code Registrasi."}
           </p>
          </div>

          <div className="sm:text-right bg-[#0f141f] p-4 clip-chamfer border border-white/5 shadow-inner">
           <span className="font-display text-xs text-slate-400 font-bold uppercase tracking-widest block mb-1">
            {Number(p["Total Belum Bayar"] ?? data?.totalBelumBayar ?? 0) > 0 &&
            Number(p["Total Lunas"] ?? data?.totalLunas ?? 0) > 0
             ? "Sisa Tagihan Belum Bayar:"
             : "Total Tagihan:"}
           </span>
           <span className="font-display text-2xl font-black text-[#FF4655] tracking-widest">
            Rp{" "}
            {(() => {
              const ktaFee = !isLunas && p.bundleKta ? Number(p.ktaFee || (p.bundleType === "RENEWAL" ? 80000 : 125000)) : 0;
              const rawDataUnpaid = data?.totalBelumBayar !== undefined && Number(data.totalBelumBayar) > 0 ? Number(data.totalBelumBayar) : null;
              const rawDataTotal = (data?.totalPrice !== undefined && Number(data.totalPrice) > 0 ? Number(data.totalPrice) : null) ?? (data?.total !== undefined && Number(data.total) > 0 ? Number(data.total) : null);
              const rawPartUnpaid = p["Total Belum Bayar"] !== undefined && Number(p["Total Belum Bayar"]) > 0 ? Number(p["Total Belum Bayar"]) : null;
              const rawPartTotal = p["Total Tagihan"] !== undefined && Number(p["Total Tagihan"]) > 0 ? Number(p["Total Tagihan"]) : null;

              if (!isNested) {
                const val = rawDataUnpaid ?? rawDataTotal ?? (rawPartUnpaid ? rawPartUnpaid + ktaFee : rawPartTotal ? rawPartTotal + ktaFee : 0);
                return (val || 0).toLocaleString("id-ID");
              }

              if (rawPartUnpaid !== null) {
                return (rawPartUnpaid >= (rawPartTotal || 0) && rawPartUnpaid > 50000 ? rawPartUnpaid : rawPartUnpaid + ktaFee).toLocaleString("id-ID");
              }
              if (rawPartTotal !== null) {
                return (rawPartTotal + ktaFee).toLocaleString("id-ID");
              }
              return (rawDataUnpaid ?? rawDataTotal ?? 0).toLocaleString("id-ID");
            })()}
           </span>
          </div>
         </div>

         {isPaymentGateway ? (
          <div className="p-5 sm:p-6 bg-[#0f141f] border border-blue-500/30 clip-chamfer flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-[0_0_25px_rgba(59,130,246,0.1)] relative overflow-hidden group">
           <div className="absolute inset-0 bg-gradient-to-r from-blue-600/10 via-transparent to-red-600/10 pointer-events-none" />
           <div className="space-y-2 relative z-10">
            <span className="inline-flex items-center gap-1.5 text-[10px] font-display font-bold uppercase tracking-[0.2em] text-blue-400">
             <span>⚡</span> PEMBAYARAN ONLINE (DOKU)
            </span>
            <div className="text-lg font-bold text-white uppercase tracking-wider">
             QRIS & VIRTUAL ACCOUNT OTOMATIS
            </div>
            <p className="text-xs text-slate-400 leading-relaxed max-w-lg">
             Pembayaran diverifikasi secara otomatis oleh sistem. Klik tombol di bawah untuk membuka popup pembayaran atau mengecek status terkini.
            </p>
            {(data?.dokuInvoiceNumber || p?.dokuInvoiceNumber) && (
             <div className="text-xs font-mono text-slate-300">
              INVOICE: <span className="text-emerald-400 font-bold">{data?.dokuInvoiceNumber || p?.dokuInvoiceNumber}</span>
             </div>
            )}
           </div>
           <div className="flex flex-col sm:flex-row gap-3 relative z-10 shrink-0">
            {(data?.dokuPaymentUrl || p?.dokuPaymentUrl || data?.paymentMethod === "PAYMENT_GATEWAY") && (
             <button
              type="button"
              disabled={openingCheckout}
              onClick={handleOpenDokuPopup}
              className="px-6 py-3.5 clip-chamfer-btn bg-[#FF4655] hover:bg-[#ff5866] text-white font-display text-xs font-bold uppercase tracking-widest shadow-[0_0_20px_rgba(255,70,85,0.4)] transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
              <span>{openingCheckout ? "MEMUAT PEMBAYARAN..." : data?.isDokuExpired ? "PERBARUI & BAYAR DOKU" : "BUKA POPUP PEMBAYARAN DOKU"}</span>
             </button>
            )}
            <button
             type="button"
             onClick={() => handleCheckDokuStatus(false)}
             disabled={checkingDoku}
             className="px-5 py-3.5 clip-chamfer-btn bg-[#1a2130] hover:bg-white/10 border border-white/15 text-slate-200 font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center gap-2 active:scale-95 cursor-pointer disabled:opacity-50">
             <span>{checkingDoku ? "MENGECEK..." : "CEK STATUS PEMBAYARAN"}</span>
            </button>
           </div>
          </div>
         ) : (
          <>
          {/* Nomor Rekening Panitia */}
         <div className="bg-[#0f141f] p-5 clip-chamfer border border-white/5">
          <span className="font-display text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] block mb-3">
           // TRANSFER KE REKENING PANITIA
          </span>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
           <div>
            <div className="font-display font-bold text-white text-base tracking-wider">
             {bankName} — {bankRekening}
            </div>
            <div className="text-xs text-slate-400 mt-1 font-mono">
             a.n {bankAtasNama}
            </div>
           </div>
           <button
            type="button"
            onClick={() => {
             navigator.clipboard.writeText(bankRekening);
             showModal(`Nomor rekening ${bankName} (${bankRekening}) berhasil disalin ke clipboard!`);
            }}
            className="relative z-10 self-start sm:self-center px-6 py-3 clip-chamfer-btn bg-blue-600 hover:bg-blue-500 text-white font-display text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 active:scale-95 cursor-pointer">
            <span>SALIN REKENING</span>
           </button>
          </div>
         </div>

         {/* Upload Bukti Dropzone */}
         <div>
          <span className="font-display text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em] block mb-2">
           // UNGGAH BUKTI TRANSFER
          </span>
          <label className="relative flex flex-col items-center justify-center p-8 border-2 border-dashed border-white/10 hover:border-[#FF4655]/50 clip-chamfer bg-[#0f141f] transition-all cursor-pointer group">
           <div className="text-3xl mb-2 text-slate-500 group-hover:text-[#FF4655] transition-colors">
            📄
           </div>
           <span className="font-display text-xs font-bold text-white uppercase tracking-widest mb-1">
            {uploading
             ? "MENGOMPRES & MENGUNGGAH..."
             : "KLIK UNTUK MEMILIH GAMBAR BUKTI"}
           </span>
           <span className="text-[10px] font-mono text-slate-500 uppercase">
            JPG, PNG ATAU WEBP (MAKS. 5MB)
           </span>
           <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
           />
          </label>
         </div>
          </>
         )}
        </div>
       </div>
      ) : (
       <>
        {/* Pembayaran Selesai Banner */}
        <div className="clip-chamfer p-6 sm:p-8 bg-[#10B981]/10 border border-[#10B981]/30 shadow-[0_0_30px_rgba(16,185,129,0.15)] relative overflow-hidden flex flex-col sm:flex-row items-center justify-between gap-6 mb-8">
         <div className="absolute -right-20 -top-20 w-64 h-64 bg-[#10B981] opacity-20 rounded-full blur-[80px] pointer-events-none" />
         <div className="relative z-10 flex items-center gap-5">
          <div className="w-16 h-16 bg-[#10B981] clip-chamfer flex items-center justify-center shadow-lg shrink-0">
           <CheckCircle className="w-8 h-8 text-white" />
          </div>
          <div>
           <h3 className="font-display text-2xl font-bold text-white uppercase tracking-[0.1em] mb-1">
            Pembayaran Selesai!
           </h3>
           <p className="text-slate-400 text-sm">
            Administrasi & pembayaran Anda telah diverifikasi panitia. E-Ticket
            resmi telah aktif untuk akses masuk arena dan registrasi ulang di
            lokasi perlombaan.
           </p>
          </div>
         </div>
         <div className="relative z-10 hidden sm:flex items-center gap-2 px-3.5 py-1.5 bg-[#10B981]/20 border border-[#10B981]/40 text-[#10B981] font-mono text-xs tracking-wider uppercase clip-chamfer-btn shrink-0">
          <span className="w-2 h-2 rounded-full bg-[#10B981] animate-pulse" />
          STATUS // TERVERIFIKASI
         </div>
        </div>

        {/* E-Ticket Card (Paid View) */}
        <div className="relative bg-[#0F141E]/95 clip-chamfer-card shadow-2xl overflow-hidden backdrop-blur-md mb-8">
         <TacticalOutline
          variant="card"
          className="text-white/15"
          zIndex="z-20"
         />
         {/* Corner Crosshairs */}
         <div className="absolute top-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
          +
         </div>
         <div className="absolute top-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
          +
         </div>
         <div className="absolute bottom-2 left-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
          +
         </div>
         <div className="absolute bottom-2 right-3 text-white/10 font-mono text-[9px] select-none pointer-events-none">
          +
         </div>

         {/* Header Bar */}
         <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-3.5 bg-[#0B0E14] border-b border-white/10">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 tracking-widest uppercase">
           <span className="inline-block w-2 h-2 bg-emerald-400 animate-ping" />
           // DIGITAL ACCESS PASS //{" "}
           {isHadir ? "ENTRY_CLEARED" : "AUTHENTICATION_GATE"}
          </div>
          <div className="text-[10px] font-mono text-white/50 bg-white/5 px-2.5 py-1 border border-white/10">
           {isOfficial
            ? "SECURITY LEVEL 01 // OFFICIAL_PASS"
            : "SECURITY LEVEL 01 // PARTICIPANT_PASS"}
          </div>
         </div>

         <div className="p-8 sm:p-12 flex flex-col items-center text-center relative">
          {isHadir ? (
           <div className="max-w-md mx-auto">
            <div className="w-16 h-16 bg-emerald-500/10 text-emerald-400 clip-chamfer border border-emerald-500/30 flex items-center justify-center text-3xl mx-auto mb-4 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
             ✓
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-white uppercase tracking-wide mb-2">
             DAFTAR ULANG BERHASIL!
            </h3>
            <p className="text-slate-400 text-sm font-sans leading-relaxed">
             Akses masuk arena telah diberikan. Selamat bertanding dan junjung
             tinggi sportivitas panahan tradisional!
            </p>
           </div>
          ) : isOfficial ? (
           <div className="max-w-md mx-auto">
            <div className="mb-4">
             <span className="inline-block bg-blue-500/20 text-blue-400 border border-blue-500/30 text-[10px] font-display font-bold uppercase px-4 py-1.5 clip-chamfer-btn mb-3 tracking-widest">
              PASS RESMI OFFICIAL / PENDAMPING
             </span>
             <p className="text-xs text-slate-400 leading-relaxed">
              Tanda pengenal resmi Anda untuk akses mendampingi atlet di arena
              pertandingan.
             </p>
            </div>
            {/* Mini QR */}
            <div className="bg-white p-3 clip-chamfer border-2 border-white/20 inline-block shadow-lg my-4">
             {qrCode ? (
              <img
               src={qrCode}
               alt="QR Code"
               className="w-32 h-32"
              />
             ) : (
              <div className="w-32 h-32 bg-slate-200 animate-pulse flex items-center justify-center text-slate-500 text-xs">
               GEN_QR...
              </div>
             )}
            </div>
            <p className="text-[10px] font-mono text-white/50 tracking-wider uppercase">
             SCAN DI MEJA REGISTRASI ULANG
            </p>
           </div>
          ) : (
           <div className="max-w-md mx-auto flex flex-col items-center">
            <div className="mb-4">
             <span className="inline-block bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-display font-bold uppercase px-4 py-1.5 clip-chamfer-btn mb-2 tracking-widest">
              E-TICKET RESMI // GATE PASS
             </span>
             <p className="text-xs text-slate-400">
              Tunjukkan QR Code berikut kepada wasit / panitia meja absen di
              lokasi lomba:
             </p>
            </div>
            {/* High-Tech QR Box */}
            <div className="relative p-3.5 bg-white clip-chamfer shadow-[0_0_30px_rgba(255,255,255,0.15)] border-2 border-white/20 mb-4 group transition-transform hover:scale-105">
             {qrCode ? (
              <img
               src={qrCode}
               alt="QR Check-in"
               className="w-44 h-44 sm:w-52 sm:h-52"
              />
             ) : (
              <div className="w-44 h-44 sm:w-52 sm:h-52 bg-slate-200 animate-pulse flex items-center justify-center text-slate-500 font-mono text-xs">
               MEMBUAT_QR...
              </div>
             )}
            </div>
            <span className="font-mono text-xs text-[#FF4655] font-bold tracking-widest uppercase">
             SCAN DI MEJA REGISTRASI ULANG UNTUK ABSEN
            </span>
           </div>
          )}
         </div>
        </div>
       </>
      )}
     </motion.div>

     {/* ── 4. SCORE CARDS PER KATEGORI ── */}
     {isLunas && (
      <motion.div
       initial={{opacity: 0, y: 20}}
       animate={{opacity: 1, y: 0}}
       transition={{delay: 0.3}}
       className="space-y-6">
       <div className="flex items-center gap-3 mb-3">
        <div className="w-1 h-4 bg-[#FF4655]"></div>
        <span className="font-mono text-[9px] text-white/25 tracking-[0.25em] uppercase">
         // 04_SCORING_DATA
        </span>
        <div className="flex-1 h-px bg-white/5"></div>
       </div>

       {scoresLoading ? (
        <div className="flex flex-col items-center justify-center py-16 gap-4 bg-[#121820] clip-chamfer shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-white/5 relative overflow-hidden">
         <div className="w-10 h-10 border-4 border-[#FF4655] border-t-transparent rounded-full animate-spin relative z-10" />
         <span className="font-display text-slate-400 font-bold uppercase tracking-[0.2em] text-sm relative z-10 animate-pulse">
          MENGAMBIL DATA SKOR...
         </span>
        </div>
       ) : scores.length === 0 ? (
        <div className="bg-[#121820] clip-chamfer border border-white/5 p-12 text-center shadow-[0_0_20px_rgba(0,0,0,0.5)] relative overflow-hidden">
         <div className="text-6xl mb-5 opacity-20 grayscale">🏹</div>
         <h3 className="font-display text-xl font-bold text-white uppercase tracking-widest mb-3 relative z-10">
          DATA SKOR BELUM TERSEDIA
         </h3>
         <p className="text-slate-500 font-medium relative z-10 max-w-md mx-auto leading-relaxed">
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
           isSertifikatReady={Boolean(
            globalState.sertifikat === "done" ||
            globalState.sertifikat === true,
           )}
           certificateConfig={data?.certificateConfig}
          />
         ),
        )
       )}
      </motion.div>
     )}
    </>
   )}

   {isRefreshing && (
    <div className="fixed bottom-4 right-4 bg-[#FF4655] text-white px-6 py-3 clip-chamfer-btn shadow-[0_0_15px_rgba(255,70,85,0.4)] font-display font-bold text-[10px] uppercase tracking-widest animate-pulse z-[100] flex items-center gap-3">
     <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
     MENSINKRONISASI DATA...
    </div>
   )}

   {/* Custom Modal */}
   <AnimatePresence>
    {modalMsg && (
     <motion.div
      key="modal-overlay"
      initial={{opacity: 0}}
      animate={{opacity: 1}}
      exit={{opacity: 0}}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md p-4">
      <motion.div
       initial={{scale: 0.9, y: 20}}
       animate={{scale: 1, y: 0}}
       exit={{scale: 0.9, y: 20}}
       className="bg-[#121820] clip-chamfer p-8 shadow-[0_0_30px_rgba(0,0,0,0.8)] border border-white/10 max-w-sm w-full text-center relative overflow-hidden">
       <div className="absolute top-0 left-0 w-32 h-32 bg-blue-500 opacity-10 blur-[50px] pointer-events-none"></div>
       <div className="w-16 h-16 bg-[#0f141f] border border-blue-500/30 clip-chamfer shadow-[0_0_15px_rgba(59,130,246,0.2)] flex items-center justify-center mx-auto mb-5 relative z-10">
        <svg
         className="w-8 h-8 text-blue-500"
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
       <h3 className="font-display text-xl font-bold text-white uppercase tracking-widest mb-3 relative z-10">
        INFORMASI
       </h3>
       <p className="text-slate-400 mb-8 font-medium leading-relaxed relative z-10">
        {modalMsg}
       </p>
       <button
        onClick={() => setModalMsg("")}
        className="w-full bg-blue-600 text-white font-display font-bold text-[11px] uppercase tracking-widest py-4 px-4 clip-chamfer-btn hover:bg-blue-500 active:scale-95 transition-all shadow-[0_0_15px_rgba(37,99,235,0.4)] relative z-10">
        TUTUP
       </button>
      </motion.div>
     </motion.div>
    )}
   </AnimatePresence>
  </div>
 );
}
