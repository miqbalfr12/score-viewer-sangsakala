import React from 'react';
import Link from 'next/link';
import { headers } from 'next/headers';
import ParticipantDashboard from './_components/ParticipantDashboard';
import CollectiveDashboard from './_components/CollectiveDashboard';
import { Target, ArrowLeft } from 'lucide-react';
import { ThemeToggle } from '../components/ThemeToggle';
import pkg from "../../package.json";

type Props = {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function DashboardPage({ searchParams }: Props) {
  const params = await searchParams;
  const reqHeaders = await headers();
  const host = reqHeaders.get("x-forwarded-host") || reqHeaders.get("host") || "";
  const isGhs = host.toLowerCase().includes("garut-horsebow-scoring");
  const isSelekcab = !isGhs && (host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day"));
  const isIhc = !isGhs && (host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc"));
  const queryEvent = (params.event as string) || (params.eventSlug as string);
  const currentEventSlug = queryEvent || (isGhs ? "garut-horsebow-scoring" : (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : ""))));

  const peserta = params.peserta as string | undefined;
  const kolektif = params.kolektif as string | undefined;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#080B10] text-slate-900 dark:text-white py-8 px-4 sm:px-6 lg:px-8 relative transition-colors duration-200">
      {/* ── FIXED BACKGROUND LAYER (STAYS STILL ON SCROLL) ── */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        {/* Tactical Grid */}
        <div className="absolute inset-0 tactical-grid opacity-30 dark:opacity-100" />

        {/* Ambient Glares */}
        <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-[#FF4655] opacity-[0.03] dark:opacity-[0.04] blur-[120px] rounded-full" />
        <div className="absolute bottom-[-30%] right-[-15%] w-[50%] h-[50%] bg-[#FF4655] opacity-[0.02] dark:opacity-[0.03] blur-[100px] rounded-full" />

        {/* Corner Crosshairs */}
        <div className="absolute top-6 left-6 text-slate-400 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute top-6 right-6 text-slate-400 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute bottom-6 left-6 text-slate-400 dark:text-white/15 font-mono text-lg select-none">+</div>
        <div className="absolute bottom-6 right-6 text-slate-400 dark:text-white/15 font-mono text-lg select-none">+</div>

        {/* Vertical Edge Text */}
        <div className="hidden lg:block absolute top-1/2 left-4 -translate-y-1/2 [writing-mode:vertical-rl] rotate-180 text-[9px] font-mono tracking-[0.3em] text-slate-400 dark:text-white/10 uppercase select-none">
          SYS.SANGSAKALA // LIVE_PORTAL_v2.0
        </div>
        <div className="hidden lg:block absolute top-1/2 right-4 -translate-y-1/2 [writing-mode:vertical-rl] text-[9px] font-mono tracking-[0.3em] text-slate-400 dark:text-white/10 uppercase select-none">
          SEC.CLEARED // ATHLETE_DATA_STREAM
        </div>

        {/* Giant Watermark */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-display text-[18vw] font-extrabold text-slate-900/[0.03] dark:text-white/[0.015] uppercase tracking-widest select-none whitespace-nowrap">
          SANGSAKALA
        </div>
      </div>

      {/* ── TOP HUD BAR ── */}
      <div className="max-w-4xl mx-auto relative z-10">
        <div className="flex items-center justify-between mb-6 px-1">
          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-bold uppercase tracking-wider text-slate-700 hover:text-slate-900 dark:text-white/80 dark:hover:text-white bg-slate-200/70 hover:bg-slate-300/80 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 clip-chamfer-btn transition-colors"
              title="Kembali ke Papan Skor Utama"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Papan Skor</span>
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[10px] text-slate-500 dark:text-white/30 tracking-[0.2em] uppercase">
              // DASHBOARD_PORTAL
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] font-bold text-slate-700 dark:text-white/70 bg-slate-200/70 dark:bg-white/5 px-2 py-0.5 border border-slate-300 dark:border-white/10 clip-chamfer-btn tracking-[0.15em] uppercase">
              {peserta ? `ID: ${peserta}` : kolektif ? `ORD: ${kolektif}` : 'NO_AUTH'}
            </span>
          </div>
        </div>

        {/* ── HEADER ── */}
        <div className="text-center mb-10 flex flex-col items-center relative">
          <div className="w-14 h-14 clip-chamfer bg-[#FF4655] flex items-center justify-center shadow-[0_0_20px_rgba(255,70,85,0.4)] mb-4 relative">
            <Target className="w-8 h-8 text-white" />
            {/* Ping indicator */}
            <span className="absolute -top-1 -right-1 flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF4655] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#FF4655]"></span>
            </span>
          </div>
          <span className="font-mono text-[9px] text-[#FF4655] font-bold tracking-[0.3em] uppercase mb-2">// 01_LIVE_SYSTEM</span>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-slate-900 dark:text-white tracking-[0.1em] uppercase">Sangsakala Live</h1>
          <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 font-mono tracking-[0.2em] uppercase">Portal Informasi Atlet & Kontingen</p>
          {/* Decorative underline */}
          <div className="flex items-center gap-2 mt-4">
            <div className="w-8 h-[1px] bg-slate-300 dark:bg-white/10"></div>
            <div className="w-2 h-2 clip-chamfer-btn bg-[#FF4655]/30 border border-[#FF4655]/50"></div>
            <div className="w-16 h-[1px] bg-[#FF4655]/40"></div>
            <div className="w-2 h-2 clip-chamfer-btn bg-[#FF4655]/30 border border-[#FF4655]/50"></div>
            <div className="w-8 h-[1px] bg-slate-300 dark:bg-white/10"></div>
          </div>
        </div>

        {peserta ? (
          <ParticipantDashboard id={peserta} eventSlug={currentEventSlug} />
        ) : kolektif ? (
          <CollectiveDashboard id={kolektif} eventSlug={currentEventSlug} />
        ) : (
          <div className="tactical-card-chamfer-tr p-8 text-center border-t-2 border-[#FF4655] bg-white dark:bg-[#0F141E] border border-slate-200 dark:border-white/10 shadow-lg">
            <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white tracking-wider uppercase mb-2">Akses Ditolak</h3>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              Silakan akses halaman ini melalui tautan otentik yang dikirimkan via WhatsApp E-Ticket.
            </p>
          </div>
        )}

        {/* ── BOTTOM HUD BAR ── */}
        <div className="flex items-center justify-between mt-8 px-1 border-t border-slate-200 dark:border-white/5 pt-4">
          <span className="font-mono text-[8px] text-slate-500 dark:text-white/20 tracking-[0.2em] uppercase">
            SYS.ONLINE // SANGSAKALA_ENGINE_v{pkg.version}
          </span>
          <span className="font-mono text-[8px] text-slate-500 dark:text-white/20 tracking-[0.2em] uppercase">
            LOC // INDONESIA
          </span>
        </div>
      </div>
    </div>
  );
}
