"use client";

import React, { useState } from "react";
import { TacticalOutline } from "./TacticalOutline";
import { AthleteAvatar, StatusPill } from "./AthleteAvatar";
import { OfficialCard } from "./OfficialCard";
import { CategoryCard } from "./CategoryCard";
import { CategoryScore } from "./types";

interface NestedParticipantCardProps {
  p: any;
  participantIndex?: number;
  isHadir: boolean;
  isLunas: boolean;
  isPartPartial: boolean;
  fotoUploaded: string;
  nama: string;
  asalSekolah: string;
  rawNisn: string;
  rawNoKta: string;
  scores: CategoryScore[];
  qrCode: string;
  globalState: any;
  data: any;
}

export function NestedParticipantCard({
  p,
  participantIndex,
  isHadir,
  isLunas,
  isPartPartial,
  fotoUploaded,
  nama,
  asalSekolah,
  rawNisn,
  rawNoKta,
  scores,
  qrCode,
  globalState,
  data,
}: NestedParticipantCardProps) {
  const [nestedExpanded, setNestedExpanded] = useState(false);
  const [nestedShowQr, setNestedShowQr] = useState(false);

  return (
    <div className="relative bg-white dark:bg-[#0F141E]/95 border border-slate-200 dark:border-white/10 clip-chamfer-card shadow-lg dark:shadow-xl overflow-hidden backdrop-blur-md transition-all mb-4 group">
      <TacticalOutline
        variant="card"
        className="text-slate-300 dark:text-white/15 group-hover:text-[#FF4655]/40 transition-colors"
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
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 py-3 bg-slate-50 dark:bg-[#0B0E14] border-b border-slate-200 dark:border-white/10">
        <div className="flex items-center gap-2.5 font-mono text-xs text-[#FF4655] font-bold tracking-widest uppercase">
          <span className="inline-block w-2 h-2 bg-[#FF4655]" />
          <span>PESERTA #{participantIndex || 1}</span>
          <span className="text-white/30">•</span>
          <span className="text-slate-600 dark:text-white/60 font-bold">ID: {p["ID Peserta"]}</span>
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
            <h3 className="font-display text-xl sm:text-2xl font-bold uppercase text-slate-900 dark:text-white tracking-wide truncate leading-tight">
              {nama}
            </h3>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-[11px] font-mono text-slate-600 dark:text-white/60">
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
                          ? "bg-slate-100 dark:bg-white/5 border-slate-200 dark:border-white/10 text-slate-800 dark:text-white"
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
                <span className="px-2 py-0.5 clip-chamfer-btn bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-600 dark:text-white/50 font-display text-[10px] uppercase font-bold">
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
                  <div className="w-full grid grid-cols-2 divide-x divide-white/10 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 divide-slate-200 dark:divide-white/10 py-1.5 px-2 clip-chamfer-btn text-center shadow-inner">
                    <div className="px-1 flex flex-col justify-center">
                      <span className="text-[7.5px] font-mono text-slate-500 dark:text-white/40 uppercase block leading-tight">
                        // RANK KUAL
                      </span>
                      <span className="text-sm font-display font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                        #{kualRank || "-"}
                      </span>
                    </div>
                    <div className="px-1 flex flex-col justify-center">
                      <span className="text-[7.5px] font-mono text-slate-500 dark:text-white/40 uppercase block leading-tight">
                        // TOTAL KUAL
                      </span>
                      <span className="text-sm font-display font-black text-[#FF4655] leading-tight mt-0.5">
                        {kualTotal || 0}
                      </span>
                    </div>
                  </div>

                  {/* Eliminasi Box */}
                  {hasElim && (
                    <div className="w-full grid grid-cols-2 divide-x divide-slate-200 dark:divide-white/10 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 py-1.5 px-2 clip-chamfer-btn text-center shadow-inner">
                      <div className="px-1 flex flex-col justify-center">
                        <span className="text-[7.5px] font-mono text-slate-500 dark:text-white/40 uppercase block leading-tight">
                          // RANK ELIM
                        </span>
                        <span className="text-sm font-display font-black text-slate-900 dark:text-white leading-tight mt-0.5">
                          #{elimRank || "-"}
                        </span>
                      </div>
                      <div className="px-1 flex flex-col justify-center">
                        <span className="text-[7.5px] font-mono text-slate-500 dark:text-white/40 uppercase block leading-tight">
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
                className="w-full py-1.5 px-3 clip-chamfer-btn bg-slate-100 hover:bg-slate-200 dark:bg-white/5 dark:hover:bg-white/10 border border-slate-300 dark:border-white/10 text-slate-800 dark:text-white font-display text-[10px] font-bold uppercase tracking-widest transition-all cursor-pointer text-center"
                title="Tampilkan QR E-Ticket">
                {nestedShowQr ? "TUTUP QR TIKET" : "QR TIKET MASUK"}
              </button>
            )}

            {/* Toggle Scorecard Button */}
            <button
              type="button"
              onClick={() => setNestedExpanded(!nestedExpanded)}
              className="w-full py-2 px-3 clip-chamfer-btn bg-[#FF4655]/10 hover:bg-[#FF4655]/20 border border-[#FF4655]/30 text-slate-900 dark:text-white font-display text-xs font-bold uppercase tracking-widest transition-all cursor-pointer flex items-center justify-center gap-2 shadow-[0_0_10px_rgba(255,70,85,0.15)]">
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
        <div className="p-6 border-t border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0B0E14] flex flex-col items-center text-center animate-in fade-in duration-200">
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
        <div className="p-4 sm:p-6 border-t border-white/10 bg-slate-100 dark:bg-[#0B0E14]/80 border-t border-slate-200 dark:border-white/10 space-y-4 animate-in fade-in duration-300">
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
  );
}
