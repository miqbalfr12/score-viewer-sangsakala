"use client";

import React from "react";
import { TacticalOutline } from "./TacticalOutline";
import { CheckCircle } from "lucide-react";

interface ETicketCardProps {
  isHadir: boolean;
  isOfficial: boolean;
  qrCode: string;
}

export function ETicketCard({ isHadir, isOfficial, qrCode }: ETicketCardProps) {
  return (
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
  );
}
