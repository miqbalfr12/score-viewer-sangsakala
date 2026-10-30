"use client";

import React from "react";
import { CategoryScore } from "./types";

export function OfficialCard({ card }: { card: CategoryScore }) {
  return (
    <div className="bg-white dark:bg-[#121820] clip-chamfer shadow-xl dark:shadow-[0_0_20px_rgba(0,0,0,0.5)] border border-blue-200 dark:border-blue-500/20 overflow-hidden flex flex-col items-center justify-center py-12 px-6 relative transition-colors">
      <div className="absolute inset-0 bg-blue-500/5 mix-blend-overlay"></div>
      <div className="w-16 h-16 bg-blue-500/10 text-blue-500 clip-chamfer border border-blue-500/30 flex items-center justify-center text-3xl mb-5 shadow-[0_0_15px_rgba(59,130,246,0.2)] relative z-10">
        🎫
      </div>
      <h3 className="font-display text-xl sm:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-[0.1em] text-center mb-3 relative z-10">
        {card.kategoriNama}
      </h3>
      <p className="text-slate-600 dark:text-slate-400 font-medium text-center text-xs sm:text-sm max-w-md leading-relaxed relative z-10">
        Portal / Dashboard ini merupakan E-Tiket pendamping / official, sehingga
        tidak memiliki jadwal pertandingan (G-BT) ataupun pencatatan skor
        kualifikasi.
      </p>
    </div>
  );
}
