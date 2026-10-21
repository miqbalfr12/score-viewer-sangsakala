"use client";

import React from "react";
import { formatKategori } from "@/lib/format";
import { TargetFaceType, getKeypadButtons } from "@/lib/targetFace";
import { QueueItem, RambahanDisplayData } from "./types";

interface RambahanScoreTableProps {
  selectedItem: QueueItem;
  targetFaceType: TargetFaceType;
  numArrows: number;
  numRambahans: number;
  isLoadingScores: boolean;
  cumulativeScore: number;
  activeRambahan: number;
  targetRambahanAdmin: string | number | null;
  modifiedRambahans: Record<number, string[]>;
  arrowInputs: string[];
  activeIndex: number;
  setActiveIndex: (idx: number) => void;
  switchActiveRambahan: (rNum: number) => void;
  getRambahanDisplay: (rNum: number) => RambahanDisplayData;
  handleKeypad: (key: string) => void;
  submitError: string | null;
  submitMessage: string | null;
  isSubmitting: boolean;
  submitScore: () => void;
  handleSkipUnclearPhoto: () => void;
}

export function RambahanScoreTable({
  selectedItem,
  targetFaceType,
  numArrows,
  numRambahans,
  isLoadingScores,
  cumulativeScore,
  activeRambahan,
  targetRambahanAdmin,
  modifiedRambahans,
  arrowInputs,
  activeIndex,
  setActiveIndex,
  switchActiveRambahan,
  getRambahanDisplay,
  handleKeypad,
  submitError,
  submitMessage,
  isSubmitting,
  submitScore,
  handleSkipUnclearPhoto,
}: RambahanScoreTableProps) {
  return (
    <div className="w-full lg:w-1/2 p-4 bg-gray-800 flex flex-col overflow-y-auto">
      {/* Header Info Peserta */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3 bg-gray-900 p-3 rounded-xl border border-gray-700">
        <div className="col-span-2">
          <p className="text-[11px] text-gray-400">Nama Atlet</p>
          <p className="font-extrabold text-base text-white truncate">{selectedItem["Nama Peserta"]}</p>
          <p className="text-xs text-blue-400 font-mono">{selectedItem["ID Peserta"]}</p>
        </div>
        <div>
          <p className="text-[11px] text-gray-400">Kategori & Sasaran</p>
          <p className="font-bold text-xs text-white truncate">{formatKategori(selectedItem["Kategori"])}</p>
          <span className="inline-block mt-0.5 text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
            {targetFaceType}
          </span>
        </div>
        <div>
          <p className="text-[11px] text-gray-400">Babak & Panah</p>
          <p className="font-bold text-xs text-amber-400">
            {(() => {
              const t = String(selectedItem["Tahapan"] || "");
              const upperT = t.toUpperCase();
              if (upperT.includes("ADUAN")) {
                const m = t.match(/aduan\s*-\s*([^-|]+)/i);
                return m && m[1] ? `ADUAN - ${m[1].trim()}` : "ADUAN";
              }
              if (upperT.includes("ELIM")) return "ELIMINASI";
              return "KUALIFIKASI";
            })()}
          </p>
          <p className="text-[11px] text-gray-400">{numArrows} Anak Panah</p>
        </div>
      </div>

      {/* Alert Banner jika Full Review Scorecard dari Admin Runner */}
      {targetRambahanAdmin === "ALL" && (
        <div className="mb-4 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border-2 border-amber-500 rounded-xl p-3 flex items-center gap-3 animate-in fade-in">
          <div className="w-10 h-10 rounded-full bg-amber-500/30 text-amber-400 flex items-center justify-center text-xl shrink-0 border border-amber-400">
            🔍
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-amber-300 font-extrabold text-sm uppercase tracking-wide">
                Revisi Full Scorecard (Cek Semua Rambahan)
              </span>
              <span className="text-[10px] bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                Admin Runner
              </span>
            </div>
            <p className="text-gray-300 text-xs mt-0.5">
              Scorecard ini dikirim oleh <strong className="text-white">{selectedItem["Runner"] || "Admin Runner"}</strong> untuk diperiksa dan dikoreksi seluruh rambahannya jika terdapat ketidakcocokan nilai.
            </p>
          </div>
        </div>
      )}

      {/* Matriks Seluruh Rambahan (Mirroring Lembar Fisik) */}
      <div className="mb-4 bg-gray-900/90 p-3 rounded-xl border border-gray-700">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-300">
              Matriks Scorecard ({numRambahans} Rambahan)
            </span>
            {isLoadingScores && (
              <span className="text-[10px] text-blue-400 animate-pulse flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
                Memuat...
              </span>
            )}
          </div>
          <div>
            <span className="text-xs text-gray-400">Total Kumulatif:</span>{" "}
            <span className="text-lg font-black text-amber-400">{cumulativeScore}</span>{" "}
            <span className="text-xs text-gray-400">pts</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2">
          {Array.from({ length: numRambahans }, (_, i) => i + 1).map((rNum) => {
            const rData = getRambahanDisplay(rNum);
            const isActive = activeRambahan === rNum;
            const isTargetKoreksi = targetRambahanAdmin === rNum;

            return (
              <button
                key={rNum}
                type="button"
                onClick={() => switchActiveRambahan(rNum)}
                className={`p-2 rounded-lg border text-left transition-all relative flex flex-col justify-between min-h-[64px] ${
                  isActive
                    ? "border-blue-500 bg-blue-950/80 ring-2 ring-blue-500 shadow-md text-white"
                    : isTargetKoreksi
                    ? "border-amber-500/90 bg-amber-950/50 hover:bg-amber-900/60 text-amber-200"
                    : rData.hasScores
                    ? "border-emerald-700/60 bg-emerald-950/30 hover:bg-emerald-900/40 text-emerald-100"
                    : "border-gray-700 bg-gray-800/60 hover:bg-gray-700/60 text-gray-400"
                }`}>
                <div className="flex items-center justify-between w-full">
                  <span className="text-xs font-bold flex items-center gap-1">
                    R{rNum}
                    {isTargetKoreksi && <span className="text-[10px]">📢</span>}
                  </span>
                  {isActive ? (
                    <span className="text-[9px] bg-blue-500 text-white font-bold px-1.5 py-0.2 rounded">
                      ✍️ Aktif
                    </span>
                  ) : rData.hasScores ? (
                    <span className="text-[9px] text-emerald-400 font-bold">
                      {rData.isModified ? "✏️ Edit" : "✓"}
                    </span>
                  ) : (
                    <span className="text-[9px] text-gray-500">-</span>
                  )}
                </div>

                <div className="mt-1 flex items-baseline justify-between w-full">
                  <span className="text-sm font-black">{rData.hasScores ? rData.total : "-"}</span>
                  {rData.hasScores && (
                    <span className="text-[10px] text-gray-400 font-mono truncate max-w-[65px]">
                      {rData.scores.filter(Boolean).join(" ")}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Kotak Input Rambahan yang Sedang Aktif */}
      <div className="mb-4 bg-gray-900 p-4 rounded-xl border border-gray-700">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h3 className="font-extrabold text-white text-base flex items-center gap-2">
              <span>Rambahan {activeRambahan}</span>
              {targetRambahanAdmin === "ALL" && (
                <span className="text-xs bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                  Full Review
                </span>
              )}
              {targetRambahanAdmin === activeRambahan && (
                <span className="text-xs bg-amber-500 text-slate-950 font-black px-2 py-0.5 rounded-full">
                  Target Koreksi
                </span>
              )}
              {modifiedRambahans[activeRambahan] && (
                <span className="text-xs bg-emerald-600/80 text-white font-semibold px-2 py-0.5 rounded">
                  Telah Diedit
                </span>
              )}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              Isi skor {arrowInputs.length} anak panah untuk Rambahan {activeRambahan}
            </p>
          </div>

          {activeRambahan < numRambahans && (
            <button
              type="button"
              onClick={() => switchActiveRambahan(activeRambahan + 1)}
              className="text-xs bg-gray-800 hover:bg-gray-700 text-blue-400 hover:text-blue-300 font-semibold px-2.5 py-1.5 rounded-lg border border-gray-700 flex items-center gap-1 transition-colors">
              Lanjut R{activeRambahan + 1} ➡️
            </button>
          )}
        </div>

        {/* Kotak Nilai Arrow */}
        <div
          className={`grid gap-2 mb-4 ${
            arrowInputs.length === 9
              ? "grid-cols-3 sm:grid-cols-9"
              : arrowInputs.length === 8
              ? "grid-cols-4 sm:grid-cols-8"
              : arrowInputs.length === 5
              ? "grid-cols-5"
              : arrowInputs.length === 4
              ? "grid-cols-4"
              : arrowInputs.length === 3
              ? "grid-cols-3"
              : arrowInputs.length === 10
              ? "grid-cols-5 sm:grid-cols-10"
              : "grid-cols-6"
          }`}>
          {arrowInputs.map((val, idx) => (
            <div
              key={idx}
              onClick={() => setActiveIndex(idx)}
              className={`w-full text-center text-xl font-black py-3 border rounded-xl cursor-pointer select-none transition-all flex flex-col items-center justify-center min-h-[56px] ${
                activeIndex === idx
                  ? "border-blue-500 bg-blue-900/60 text-blue-100 ring-2 ring-blue-500 shadow-lg scale-105"
                  : val
                  ? "border-gray-600 bg-gray-800 text-white hover:bg-gray-700"
                  : "border-gray-700 bg-gray-800/40 text-gray-500 hover:bg-gray-700/40"
              }`}>
              <span className="text-[10px] text-gray-500 font-mono">A{idx + 1}</span>
              <span>{val || <span className="text-gray-600 opacity-40">-</span>}</span>
            </div>
          ))}
        </div>

        {/* Dynamic Keypad per Target Face */}
        <div className="border-t border-gray-800 pt-3">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] text-gray-400">
              Keypad Sasaran: <span className="font-bold text-amber-400">{targetFaceType}</span>
            </p>
            <span className="text-[10px] text-gray-500 font-mono">
              {targetFaceType === "PUTA"
                ? "1 (Kena) & M"
                : targetFaceType === "RING_PUTA"
                ? "2, 1 & M"
                : targetFaceType === "MEGA_MENDUNG"
                ? "10 s/d 1 & M"
                : targetFaceType === "RING_5"
                ? "+ (5), 5..1 & M"
                : "+ (6), 6..1 & M"}
            </span>
          </div>
          <div className={`grid gap-2 mb-2 ${
            targetFaceType === "PUTA"
              ? "grid-cols-2"
              : targetFaceType === "RING_PUTA"
              ? "grid-cols-3"
              : "grid-cols-4"
          }`}>
            {getKeypadButtons(targetFaceType)
              .filter((b) => b.value !== "DEL")
              .map((btn) => (
                <button
                  key={btn.value}
                  type="button"
                  onClick={() => handleKeypad(btn.value)}
                  title={btn.title}
                  className={`${btn.className} py-3.5 rounded-xl shadow-sm transition-all border transform active:scale-95 flex items-center justify-center`}>
                  {btn.label}
                </button>
              ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleKeypad("DEL")}
              className="bg-red-950/60 hover:bg-red-900/80 active:bg-red-800 text-red-300 text-sm font-bold py-2.5 rounded-lg border border-red-800/60 flex items-center justify-center gap-1.5 transition-colors">
              ⌫ Hapus (DEL)
            </button>
            <button
              type="button"
              onClick={() => handleKeypad("CLR")}
              className="bg-gray-800 hover:bg-gray-700 text-gray-300 text-sm font-bold py-2.5 rounded-lg border border-gray-700 transition-colors">
              Kosongkan (CLR)
            </button>
          </div>
        </div>
      </div>

      {/* Banner Error Simpan (Anti-Data-Loss) */}
      {submitError && (
        <div className="p-3.5 rounded-xl mb-4 bg-red-950/80 border border-red-600 text-red-200 text-sm space-y-2 animate-in fade-in">
          <div className="flex items-center gap-2 font-bold text-red-300">
            <span>⚠️ Gagal Menyimpan Skor</span>
          </div>
          <p className="text-xs text-red-200/90 leading-relaxed">{submitError}</p>
          <div className="pt-1 flex gap-2">
            <button
              type="button"
              onClick={submitScore}
              disabled={isSubmitting}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-lg transition-colors flex items-center gap-1 shadow">
              🔄 Coba Simpan Ulang
            </button>
          </div>
        </div>
      )}

      {submitMessage && (
        <div
          className={`p-3 rounded mb-4 text-center ${
            submitMessage.includes("berhasil")
              ? "bg-green-900/50 text-green-400 border border-green-700"
              : "bg-red-900/50 text-red-400 border border-red-700"
          }`}>
          {submitMessage}
        </div>
      )}

      {/* Tombol Tindakan: Foto Buram / Lewati ATAU Simpan Nilai */}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleSkipUnclearPhoto}
          disabled={isSubmitting}
          title="Lepas antrean jika foto lembar skor tidak jelas/buram tanpa mengubah nilai database"
          className="px-4 py-4 bg-rose-950/80 hover:bg-rose-900 border border-rose-700/80 hover:border-rose-500 rounded-xl text-xs font-bold text-rose-200 hover:text-white flex items-center justify-center gap-1.5 transition-all shadow-md active:scale-95 disabled:opacity-50 shrink-0">
          <span>📷 Foto Buram / Lewati</span>
        </button>
        <button
          onClick={submitScore}
          disabled={isSubmitting}
          className="flex-1 bg-blue-600 hover:bg-blue-500 text-white font-black py-4 rounded-xl shadow-lg hover:shadow-blue-600/30 disabled:opacity-50 text-base transition-all transform active:scale-[0.99] flex items-center justify-center gap-2">
          {isSubmitting ? (
            <>
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              <span>Menyimpan ke Server...</span>
            </>
          ) : (
            <>
              <span>💾 Simpan & Selesai</span>
              {Object.keys(modifiedRambahans).length > 1 && (
                <span className="bg-blue-800 text-blue-100 text-xs font-bold px-2 py-0.5 rounded-full border border-blue-400/40">
                  {Object.keys(modifiedRambahans).length} Rambahan
                </span>
              )}
            </>
          )}
        </button>
      </div>
    </div>
  );
}
