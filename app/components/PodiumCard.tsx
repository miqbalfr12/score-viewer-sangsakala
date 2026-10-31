"use client";

import React, { useState } from "react";
import { motion } from "framer-motion";
import { PesertaData } from "./ScoreTable";
import { TacticalOutline } from "./TacticalOutline";

type Props = {
  position: 1 | 2 | 3;
  peserta: PesertaData;
  apiBase: string; // e.g. "https://api.sangsakala.com"
  stage?: "kualifikasi" | "eliminasi" | "aduan";
};

function getBadgeLabel(position: 1 | 2 | 3, stage: "kualifikasi" | "eliminasi" | "aduan" = "aduan"): string {
  if (stage === "kualifikasi") {
    if (position === 1) return "GOLD // TOP SEED";
    if (position === 2) return "SILVER // 2ND SEED";
    return "BRONZE // 3RD SEED";
  }
  if (stage === "eliminasi") {
    if (position === 1) return "GOLD // ELIMINATION WINNER";
    if (position === 2) return "SILVER // 2ND ELIMINATOR";
    return "BRONZE // 3RD ELIMINATOR";
  }
  // aduan: Real Champion
  if (position === 1) return "GOLD // CHAMPION";
  if (position === 2) return "SILVER // RUNNER-UP";
  return "BRONZE // 3RD PLACE";
}

// Tactical vector silhouette for archers without photo
function ArcherSilhouette({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Bust silhouette */}
      <circle cx="50" cy="30" r="14" opacity="0.85" />
      <path
        d="M22 84 C22 60, 34 52, 50 52 C66 52, 78 60, 78 84 Z"
        opacity="0.85"
      />
      {/* Tactical Bow Curve Accent */}
      <path
        d="M20 20 Q10 50 20 80"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        fill="none"
        opacity="0.45"
      />
      <line
        x1="20"
        y1="20"
        x2="20"
        y2="80"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 3"
        opacity="0.3"
      />
      {/* Tactical Crosshair Rings */}
      <circle
        cx="50"
        cy="30"
        r="20"
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="2 2"
        opacity="0.3"
      />
      <line x1="50" y1="5" x2="50" y2="15" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="50" y1="45" x2="50" y2="55" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="25" y1="30" x2="35" y2="30" stroke="currentColor" strokeWidth="1" opacity="0.4" />
      <line x1="65" y1="30" x2="75" y2="30" stroke="currentColor" strokeWidth="1" opacity="0.4" />
    </svg>
  );
}

const POSITION_THEMES = {
  1: {
    label: "1ST",
    badgeLabel: "GOLD // CHAMPION",
    bgGradient: "bg-[#FEFCE8] dark:bg-gradient-to-b dark:from-[#1a1400] dark:to-[#0d0d12]",
    accentColor: "#FFD700",
    accentGlow: "shadow-[0_8px_24px_rgba(234,179,8,0.22)] dark:shadow-[0_0_30px_rgba(255,215,0,0.18)]",
    borderTop: "border-t border-amber-400 dark:border-[#FFD700]/40",
    outlineClass: "text-amber-500/90 dark:text-[#FFD700]/70",
    indicatorBar: "bg-amber-500 dark:bg-[#FFD700]",
    numberColor: "text-amber-500/20 dark:text-[#FFD700]/15",
    textColor: "text-amber-600 dark:text-[#FFD700]",
    delay: 0.45, // Winner reveal pops up last!
    isWinner: true,
  },
  2: {
    label: "2ND",
    badgeLabel: "SILVER // RUNNER-UP",
    bgGradient: "bg-[#F8FAFC] dark:bg-gradient-to-b dark:from-[#12141a] dark:to-[#0d0d12]",
    accentColor: "#C0C0C0",
    accentGlow: "shadow-[0_8px_24px_rgba(148,163,184,0.18)] dark:shadow-[0_0_20px_rgba(192,192,192,0.12)]",
    borderTop: "border-t border-slate-300 dark:border-[#C0C0C0]/35",
    outlineClass: "text-slate-400/90 dark:text-[#C0C0C0]/60",
    indicatorBar: "bg-slate-400 dark:bg-[#C0C0C0]",
    numberColor: "text-slate-400/20 dark:text-[#C0C0C0]/15",
    textColor: "text-slate-600 dark:text-[#C0C0C0]",
    delay: 0.1, // 2nd enters first
    isWinner: false,
  },
  3: {
    label: "3RD",
    badgeLabel: "BRONZE // 3RD PLACE",
    bgGradient: "bg-[#FFF7ED] dark:bg-gradient-to-b dark:from-[#130e08] dark:to-[#0d0d12]",
    accentColor: "#CD7F32",
    accentGlow: "shadow-[0_8px_24px_rgba(217,119,6,0.18)] dark:shadow-[0_0_20px_rgba(205,127,50,0.12)]",
    borderTop: "border-t border-amber-600/50 dark:border-[#CD7F32]/35",
    outlineClass: "text-amber-700/80 dark:text-[#CD7F32]/60",
    indicatorBar: "bg-amber-700 dark:bg-[#CD7F32]",
    numberColor: "text-amber-700/20 dark:text-[#CD7F32]/15",
    textColor: "text-amber-700 dark:text-[#CD7F32]",
    delay: 0.25, // 3rd enters second
    isWinner: false,
  },
};

function resolveMediaUrl(url?: string | null, apiBase: string = ""): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://") || trimmed.startsWith("data:")) {
    return trimmed;
  }
  const cleanBase = apiBase.replace(/\/+$/, "");
  const cleanPath = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  return `${cleanBase}${cleanPath}`;
}

export default function PodiumCard({ position, peserta, apiBase, stage }: Props) {
  const theme = POSITION_THEMES[position];
  const [cutoutFailed, setCutoutFailed] = useState(false);
  const [photoFailed, setPhotoFailed] = useState(false);

  const cutoutSrc = !cutoutFailed ? resolveMediaUrl(peserta.fotoCutoutUrl, apiBase) : null;
  const photoSrc = !photoFailed ? resolveMediaUrl(peserta.fotoUrl, apiBase) : null;

  const rawScore = peserta.totalSkor !== undefined && peserta.totalSkor !== null && peserta.totalSkor !== ""
    ? peserta.totalSkor
    : "-";
  const isScoreNumeric = !isNaN(Number(rawScore));

  return (
    <motion.div
      layoutId={`podium-card-${peserta.nama}`}
      layout
      initial={{ opacity: 0, y: 35, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{
        // layout transition — smooth FLIP for position swap
        layout: { duration: 0.55, ease: [0.16, 1, 0.3, 1] },
        // entrance transition — staggered reveal on mount
        opacity: { duration: 0.5, delay: theme.delay },
        y:       { duration: 0.5, delay: theme.delay, ease: [0.16, 1, 0.3, 1] },
        scale:   { duration: 0.5, delay: theme.delay, ease: [0.16, 1, 0.3, 1] },
      }}
      className={`relative flex flex-col justify-end w-full group ${
        theme.isWinner ? "z-20 -translate-y-2 sm:-translate-y-4" : "z-10"
      }`}
    >
      {/* ── PHOTO AREA (Overhangs above the chamfered card) ── */}
      <div className="relative z-20 flex justify-center items-end -mb-4 sm:-mb-6 pointer-events-none px-2">
        {cutoutSrc ? (
          <img
            src={cutoutSrc}
            alt={peserta.nama}
            onError={() => setCutoutFailed(true)}
            className="max-h-[160px] sm:max-h-[195px] w-auto object-contain filter drop-shadow-[0_12px_24px_rgba(0,0,0,0.95)] transition-transform duration-300 group-hover:scale-105"
          />
        ) : photoSrc ? (
          <div className="relative w-24 h-24 sm:w-32 sm:h-32 rounded-none overflow-hidden border border-white/20 shadow-2xl">
            <img
              src={photoSrc}
              alt={peserta.nama}
              onError={() => setPhotoFailed(true)}
              className="w-full h-full object-cover"
            />
            {/* Darken overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-[#0d0d12] via-black/40 to-transparent" />
          </div>
        ) : (
          <div className="relative w-20 h-20 sm:w-28 sm:h-28 flex items-center justify-center opacity-30 group-hover:opacity-50 transition-opacity">
            <ArcherSilhouette className={`w-full h-full ${theme.textColor}`} />
          </div>
        )}
      </div>

      {/* ── CARD BODY (clip-chamfer-card with TacticalOutline) ── */}
      <div
        className={`relative w-full ${theme.bgGradient} clip-chamfer-card ${theme.accentGlow} ${theme.borderTop} overflow-hidden flex flex-col justify-between pt-7 sm:pt-9 pb-3 px-3 sm:px-4 ${
          theme.isWinner
            ? "min-h-[180px] sm:min-h-[210px]"
            : "min-h-[155px] sm:min-h-[180px]"
        }`}
      >
        <TacticalOutline variant="card" className={theme.outlineClass} />

        {/* Large Position Number Watermark in Background behind info */}
        <div
          className={`absolute left-1 sm:left-2 bottom-2 text-7xl sm:text-8xl lg:text-9xl font-black font-mono leading-none ${theme.numberColor} select-none pointer-events-none z-0`}
        >
          {position}
        </div>

        {/* Tactical Corner Crosshair / Position Badge */}
        <div className="relative z-10 flex items-center justify-between text-[9px] sm:text-[10px] font-mono tracking-wider">
          <span className={`${theme.textColor} font-bold flex items-center gap-1.5`}>
            <span className="inline-block w-1 h-1 bg-current" />
            {getBadgeLabel(position, stage)}
          </span>
          <span className="text-slate-400 dark:text-white/30 hidden sm:inline-block">RANK.{theme.label}</span>
        </div>

        {/* Info Strip (Bottom of card) */}
        <div className="relative z-10 w-full mt-3 sm:mt-4 flex flex-col gap-1">
          {/* Athlete Name */}
          <h3
            title={peserta.nama}
            className="font-display font-bold uppercase text-xs sm:text-sm text-slate-900 dark:text-white tracking-wide truncate drop-shadow-sm"
          >
            {peserta.nama}
          </h3>

          {/* Kontingen */}
          <p
            title={peserta.kontingen}
            className="text-[10px] sm:text-[11px] font-sans text-slate-600 dark:text-white/55 truncate font-medium"
          >
            {peserta.kontingen || "—"}
          </p>

          {/* Score & PTS Display */}
          <div className="flex items-baseline justify-between mt-1 pt-1.5 border-t border-slate-200 dark:border-white/10">
            <div className="flex items-baseline gap-1">
              <motion.span
                layoutId={`podium-score-${peserta.nama}`}
                className="font-mono text-xl sm:text-2xl font-black text-slate-900 dark:text-white tracking-tight"
              >
                {rawScore}
              </motion.span>
              {isScoreNumeric && (
                <span className="font-mono text-[9px] sm:text-[10px] text-slate-500 dark:text-white/50 tracking-wider">
                  PTS
                </span>
              )}
            </div>

            {/* Target / Bantalan or Juara Tag */}
            <span className="font-mono text-[9px] sm:text-[10px] text-slate-500 dark:text-white/40 tracking-wider uppercase font-semibold">
              {peserta.juaraLabel || (peserta.gbt ? `GBT ${peserta.gbt}` : (peserta.bantalan ? `BT ${peserta.bantalan}` : ""))}
            </span>
          </div>
        </div>

        {/* Position Indicator: Thin Colored Bar at Bottom */}
        <div
          className={`absolute bottom-0 left-0 right-0 h-1 sm:h-1.5 ${theme.indicatorBar}`}
        />
      </div>
    </motion.div>
  );
}
