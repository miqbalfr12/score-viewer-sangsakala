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
import { ThemeToggle } from "./ThemeToggle";

export interface HeaderLogo {
  url: string;
  lightUrl?: string;
  darkUrl?: string;
  alt?: string;
}

export interface ViewerHeaderConfig {
  showFespatiBadge?: boolean;
  customBadgeText?: string;
  logos?: HeaderLogo[];
}

interface TacticalViewerHeaderProps {
  currentCategoryName: string;
  currentEventName: string;
  currentEventDate?: string;
  currentEventLocation?: string;
  headerConfig?: ViewerHeaderConfig;
}

export default function TacticalViewerHeader({
  currentCategoryName,
  currentEventName,
  currentEventDate,
  currentEventLocation,
  headerConfig,
}: TacticalViewerHeaderProps) {
  const [modalOpen, setModalOpen] = useState(false);

  const showBadge = headerConfig?.showFespatiBadge !== false;
  const badgeText = headerConfig?.customBadgeText || "STANDAR RESMI FESPATI";
  const logos = headerConfig?.logos || [];

  return (
    <>
      <header className="relative w-full bg-slate-50 dark:bg-[#0B0E14] border-b border-slate-200 dark:border-white/10 select-none overflow-hidden z-20 transition-colors duration-200">
        {/* Ambient Top Light Bar */}
        <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-[#FF4655] to-transparent opacity-80" />

        {/* ── TOP UTILITY HUD BAR ── */}
        <div className="border-b border-slate-200 dark:border-white/10 bg-white/80 dark:bg-black/60 py-2.5 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs font-mono">
            {/* Left: System Tag & Live Ping */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2 text-[#FF4655] tracking-widest uppercase text-[11px] font-bold">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF4655] opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF4655]" />
                </span>
                <span>SYS.SANGSAKALA_LIVE_HUD</span>
              </div>
              <span className="hidden sm:inline-block text-slate-300 dark:text-white/20">|</span>
              <span className="hidden sm:inline-flex items-center gap-1.5 text-slate-600 dark:text-white/50 text-[11px]">
                <Activity className="w-3 h-3 text-emerald-500 dark:text-emerald-400" />
                <span>TELEMETRY SYNC ACTIVE</span>
              </span>
            </div>

            {/* Right: Quick Action Buttons */}
            <div className="flex items-center gap-2">
              {/* Theme Toggle (Light / Dark / Auto) */}
              <ThemeToggle />

              {/* Back to Sangsakala.com */}
              <a
                href="https://sangsakala.com"
                target="_blank"
                rel="noopener noreferrer"
                className="group relative inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 text-slate-700 hover:text-slate-900 dark:text-white/80 dark:hover:text-white clip-chamfer-btn transition-colors cursor-pointer text-[11px] uppercase tracking-wider"
                title="Buka Website Utama Sangsakala.com"
              >
                <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/15 group-hover:text-[#FF4655]/50" />
                <Globe className="w-3.5 h-3.5 text-[#FF4655] relative z-10" />
                <span className="relative z-10">Sangsakala.com</span>
                <ArrowUpRight className="w-3 h-3 text-slate-400 dark:text-white/40 relative z-10" />
              </a>

              {/* Participant / Collective Dashboard Login */}
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="group relative inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#FF4655] hover:bg-[#e03444] text-white font-bold clip-chamfer-btn shadow-md shadow-red-950/40 transition-colors cursor-pointer text-[11px] uppercase tracking-wider"
                title="Akses Dashboard Atlet atau Kontingen Anda"
              >
                <TacticalOutline variant="btn" className="text-white/30" />
                <UserCheck className="w-3.5 h-3.5 relative z-10" />
                <span className="relative z-10">Dashboard Peserta</span>
              </button>
            </div>
          </div>
        </div>

        {/* ── MAIN BANNER HEADER ── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            {/* Title & Intel Block */}
            <div className="space-y-3 flex-1">
              <div className="flex items-center gap-2 text-xs font-mono text-[#FF4655] tracking-widest uppercase font-bold">
                <span className="w-2 h-2 bg-[#FF4655]" />
                <span>// OFFICIAL_LIVE_LEADERBOARD</span>
              </div>

              <div>
                <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold uppercase tracking-tight text-slate-900 dark:text-white leading-tight">
                  {currentCategoryName}
                </h1>
                {currentEventName && (
                  <p className="font-display text-base sm:text-lg lg:text-xl font-bold uppercase text-slate-600 dark:text-white/70 tracking-wide mt-1">
                    {currentEventName}
                  </p>
                )}
              </div>

              {/* Metadata Badges */}
              <div className="flex flex-wrap items-center gap-2.5 pt-1 text-xs font-mono">
                {currentEventDate && (
                  <div className="relative flex items-center gap-2 px-3 py-1.5 bg-slate-200/60 dark:bg-black/50 text-slate-700 dark:text-white/80 clip-chamfer-btn">
                    <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/15" />
                    <Calendar className="w-3.5 h-3.5 text-[#FF4655] relative z-10" />
                    <span className="relative z-10">{currentEventDate}</span>
                  </div>
                )}
                {currentEventLocation && (
                  <div className="relative flex items-center gap-2 px-3 py-1.5 bg-slate-200/60 dark:bg-black/50 text-slate-700 dark:text-white/80 clip-chamfer-btn">
                    <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/15" />
                    <MapPin className="w-3.5 h-3.5 text-[#FF4655] relative z-10" />
                    <span className="truncate max-w-[280px] sm:max-w-none relative z-10">{currentEventLocation}</span>
                  </div>
                )}
                {showBadge && (
                  <div className="relative flex items-center gap-2 px-3 py-1.5 bg-emerald-500/10 dark:bg-white/5 text-emerald-600 dark:text-emerald-400 clip-chamfer-btn">
                    <TacticalOutline variant="btn" className="text-emerald-500/40" />
                    <ShieldCheck className="w-3.5 h-3.5 relative z-10" />
                    <span className="relative z-10 font-bold">{badgeText}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Official Logos Container (100% Dynamic dari event.config.viewerHeader.logos) */}
            {logos.length > 0 && (
              <div className="relative flex items-center justify-start lg:justify-end gap-3 sm:gap-4 shrink-0 bg-white/80 dark:bg-black/40 border border-slate-200 dark:border-transparent p-3 sm:p-4 clip-chamfer-card">
                <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />
                {logos.map((logo, idx) => {
                  const hasThemeVariants = Boolean(logo.lightUrl || logo.darkUrl);
                  if (hasThemeVariants) {
                    const lightSrc = logo.lightUrl || logo.url;
                    const darkSrc = logo.darkUrl || logo.url;
                    return (
                      <React.Fragment key={idx}>
                        <img
                          src={lightSrc}
                          alt={logo.alt || "Logo"}
                          className="h-12 sm:h-16 md:h-18 object-contain filter contrast-110 drop-shadow-md relative z-10 dark:hidden"
                        />
                        <img
                          src={darkSrc}
                          alt={logo.alt || "Logo"}
                          className="h-12 sm:h-16 md:h-18 object-contain filter contrast-110 drop-shadow-md relative z-10 hidden dark:block"
                        />
                      </React.Fragment>
                    );
                  }
                  return (
                    <img
                      key={idx}
                      src={logo.url}
                      alt={logo.alt || "Logo"}
                      className="h-12 sm:h-16 md:h-18 object-contain filter contrast-110 drop-shadow-md relative z-10"
                    />
                  );
                })}
              </div>
            )}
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
