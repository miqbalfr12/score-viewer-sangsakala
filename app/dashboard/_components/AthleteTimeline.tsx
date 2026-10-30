"use client";

import React from "react";
import { TimelineStep } from "./types";

export function AthleteTimeline({ steps }: { steps: TimelineStep[] }) {
  const completedCount = steps.filter((s) => s.status === "done").length;
  return (
    <div className="relative bg-white dark:bg-[#0F141E]/95 clip-chamfer-card p-5 sm:p-6 mb-8 shadow-xl dark:shadow-2xl border border-slate-200 dark:border-white/10 backdrop-blur-md overflow-hidden transition-colors">
      {/* Corner Crosshairs */}
      <div className="absolute top-2 left-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
        +
      </div>
      <div className="absolute top-2 right-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
        +
      </div>
      <div className="absolute bottom-2 left-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
        +
      </div>
      <div className="absolute bottom-2 right-3 text-slate-400 dark:text-white/10 font-mono text-[9px] select-none pointer-events-none">
        +
      </div>

      {/* Top HUD Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 dark:border-white/10 pb-3 mb-4">
        <div className="flex items-center gap-2 text-[11px] font-mono text-[#FF4655] font-bold tracking-widest uppercase">
          <span className="inline-block w-2 h-2 bg-[#FF4655] animate-ping" />
          // PROTOKOL TAHAPAN // SYS.TIMELINE-2026
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-600 dark:text-white/60 bg-slate-100 dark:bg-white/5 px-2.5 py-0.5 border border-slate-200 dark:border-white/10">
          <span>PROGRESS:</span>
          <span className="text-slate-900 dark:text-white font-bold">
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
                    ? "border-emerald-500/40 bg-emerald-500/10 text-slate-900 dark:text-white/90"
                    : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] text-slate-500 dark:text-white/40"
              }`}>
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`text-[10px] font-mono font-bold tracking-wider ${
                    isLoading
                      ? "text-[#FF4655]"
                      : isDone
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-slate-400 dark:text-white/40"
                  }`}>
                  // STEP 0{i + 1}
                </span>
                {isDone ? (
                  <span className="text-emerald-600 dark:text-emerald-400 text-xs font-black">✓</span>
                ) : isLoading ? (
                  <span className="w-1.5 h-1.5 bg-[#FF4655] rounded-full animate-ping" />
                ) : (
                  <span className="text-slate-400 dark:text-white/20 text-[10px] font-mono">⏳</span>
                )}
              </div>
              <div
                className={`font-display text-xs sm:text-[13px] font-bold uppercase tracking-wider leading-snug ${
                  isLoading
                    ? "text-[#FF4655] dark:text-white"
                    : isDone
                      ? "text-slate-900 dark:text-white"
                      : "text-slate-600 dark:text-white/50"
                }`}>
                {step.label}
              </div>
              <div
                className={`text-[9px] font-mono uppercase tracking-widest mt-1.5 ${
                  isDone
                    ? "text-emerald-600 dark:text-emerald-400 font-bold"
                    : isLoading
                      ? "text-[#FF4655] font-bold"
                      : "text-slate-400 dark:text-white/30"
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
