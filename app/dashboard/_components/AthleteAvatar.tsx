"use client";

import React, { useState } from "react";

export const getDirectImageUrl = (url: string) => {
  if (!url) return "";
  const match = url.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (match?.[1])
    return `https://drive.google.com/thumbnail?id=${match[1]}&sz=w500`;
  return url;
};

export function AthleteAvatar({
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

export function StatusPill({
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
