"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Globe,
  UserCheck,
  Calendar,
  MapPin,
  Target,
  ArrowUpRight,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { TacticalOutline } from "./TacticalOutline";
import ParticipantLookupModal from "./ParticipantLookupModal";

interface TacticalViewerHeaderProps {
  currentCategoryName: string;
  currentEventName: string;
  currentEventDate?: string;
  currentEventLocation?: string;
  isSelekcab?: boolean;
}

export default function TacticalViewerHeader({
  currentCategoryName,
  currentEventName,
  currentEventDate,
  currentEventLocation,
  isSelekcab = false,
}: TacticalViewerHeaderProps) {
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <>
      <header className="relative w-full bg-[#0B0E14] border-b border-white/10 select-none overflow-hidden z-20">
        {/* Ambient Top Light Bar */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF4655] to-transparent opacity-80" />

        {/* ── TOP UTILITY HUD BAR ── */}
        <div className="border-b border-white/10 bg-black/60 py-2.5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            {/* Left: System Tag & Live Ping */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-[#FF4655] tracking-widest uppercase text-[11px]">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF4655] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF4655]" />
                </span>
                <span>SYS.SANGSAKALA_LIVE_HUD</span>
              </div>
              <span className="hidden sm:inline-block text-white/20">|</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-white/50 text-[11px]">
                <Activity className="w-3 h-3 text-emerald-400" />
                <span>TELEMETRY SYNC ACTIVE</span>
              </span>
            </div>

            {/* Right: Quick Action Buttons */}
            <div className="flex items-center gap-2.5">
              {/* Back to Sangsakala.com */}
              <a
                href="https://sangsakala.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-white/10 text-white/80 hover:text-white border border-white/15 clip-chamfer-btn transition-colors cursor-pointer text-[11px] uppercase tracking-wider"
                title="Buka Website Utama Sangsakala.com"
              >
                <Globe className="w-3.5 h-3.5 text-[#FF4655]" />
                <span>Sangsakala.com</span>
                <ArrowUpRight className="w-3 h-3 text-white/40" />
              </a>

              {/* Participant / Collective Dashboard Login */}
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF4655] hover:bg-[#e03444] text-white font-bold clip-chamfer-btn shadow-md shadow-red-950/40 transition-colors cursor-pointer text-[11px] uppercase tracking-wider"
                title="Akses Dashboard Atlet atau Kontingen Anda"
              >
                <UserCheck className="w-3.5 h-3.5" />
                <span>Dashboard Peserta</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── MAIN BANNER HEADER ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Title & Intel Block */}
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase">
                <span className="w-2 h-2 bg-[#FF4655]" />
                <span>// OFFICIAL_LIVE_LEADERBOARD</span>
              </div>

              <div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-white leading-tight">
                  {currentCategoryName}
                </h1>
                {currentEventName && (
                  <p className="font-display text-base sm:text-lg lg:text-xl font-bold uppercase text-white/70 tracking-wide mt-1">
                    {currentEventName}
                  </p>
                )}
              </div>

              {/* Metadata Badges */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-mono">
                {currentEventDate && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-white/10 text-white/80 clip-chamfer-btn">
                    <Calendar className="w-3.5 h-3.5 text-[#FF4655]" />
                    <span>{currentEventDate}</span>
                  </div>
                )}
                {currentEventLocation && (
                  <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 border border-white/10 text-white/80 clip-chamfer-btn">
                    <MapPin className="w-3.5 h-3.5 text-[#FF4655]" />
                    <span className="truncate max-w-[280px] sm:max-w-none">{currentEventLocation}</span>
                  </div>
                )}
                <div className="flex items-center gap-2 px-3 py-1.5 bg-white/5 border border-white/10 text-emerald-400 clip-chamfer-btn">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>STANDAR RESMI FESPATI</span>
                </div>
              </div>
            </div>

            {/* Official Logos Container */}
            <div className="flex items-center justify-start lg:justify-end gap-3 sm:gap-4 shrink-0 bg-black/40 border border-white/10 p-3 sm:p-4 clip-chamfer-card">
              <img
                src="/kormi.png"
                alt="Logo KORMI"
                className="h-12 sm:h-16 md:h-18 object-contain filter contrast-110 drop-shadow-md"
              />
              <img
                src="/fespatigarut.png"
                alt="Logo FESPATI Garut"
                className="h-12 sm:h-16 md:h-18 object-contain filter contrast-110 drop-shadow-md"
              />
              {!isSelekcab && (
                <img
                  src="/indonesia-horsebow-competition-2026.png"
                  alt="Logo Indonesia Horsebow Competition 2026"
                  className="h-14 sm:h-18 md:h-20 object-contain filter contrast-110 drop-shadow-md"
                />
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Participant Lookup Modal */}
      <ParticipantLookupModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
      />
    </>
  );
}
