"use client";

import React from "react";
import { QueueItem } from "./types";

interface ScorecardViewerProps {
  selectedItem: QueueItem;
  zoomLevel: number;
  setZoomLevel: React.Dispatch<React.SetStateAction<number>>;
  rotation: number;
  setRotation: React.Dispatch<React.SetStateAction<number>>;
  panPosition: { x: number; y: number };
  setPanPosition: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  isDragging: boolean;
  imgLoading: boolean;
  setImgLoading: (val: boolean) => void;
  imgError: boolean;
  setImgError: (val: boolean) => void;
  targetRambahanAdmin: string | number | null;
  imageContainerRef: React.RefObject<HTMLDivElement | null>;
  handlePointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerMove: (e: React.PointerEvent<HTMLDivElement>) => void;
  handlePointerUp: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export function ScorecardViewer({
  selectedItem,
  zoomLevel,
  setZoomLevel,
  rotation,
  setRotation,
  panPosition,
  setPanPosition,
  isDragging,
  imgLoading,
  setImgLoading,
  imgError,
  setImgError,
  targetRambahanAdmin,
  imageContainerRef,
  handlePointerDown,
  handlePointerMove,
  handlePointerUp,
}: ScorecardViewerProps) {
  return (
    <div className="w-full lg:w-1/2 p-3 bg-gray-950 flex flex-col h-full border-r border-gray-800">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-gray-800 text-xs text-gray-400 flex-shrink-0">
        <span className="font-semibold text-gray-300 flex items-center gap-1.5">
          📷 {selectedItem.isDirectCorrection ? "Scorecard Peserta (Mode Koreksi)" : "Foto Scorecard Lapangan"}
        </span>

        {/* Kontrol Zoom & Putar Gambar */}
        {selectedItem["URL Foto"] && (
          <div className="flex items-center gap-1 bg-gray-900 border border-gray-700 rounded-lg p-1">
            <button
              onClick={() => setZoomLevel((z) => Math.max(0.5, z - 0.25))}
              title="Zoom Out"
              className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
              -
            </button>
            <span className="px-1.5 font-mono text-[11px] text-blue-400 min-w-[40px] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={() => setZoomLevel((z) => Math.min(4, z + 0.25))}
              title="Zoom In"
              className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 font-bold">
              +
            </button>
            <button
              onClick={() => setRotation((r) => (r + 90) % 360)}
              title="Putar 90 Derajat"
              className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-200 flex items-center gap-1">
              🔄 <span className="hidden sm:inline text-[10px]">{rotation}°</span>
            </button>
            <button
              onClick={() => {
                setZoomLevel(1);
                setRotation(0);
                setPanPosition({ x: 0, y: 0 });
              }}
              title="Reset Tampilan"
              className="px-2 py-0.5 bg-gray-800 hover:bg-gray-700 rounded text-gray-400 hover:text-white text-[10px]">
              Reset
            </button>
            <a
              href={selectedItem["URL Foto"]}
              target="_blank"
              rel="noopener noreferrer"
              title="Buka Foto di Tab Baru"
              className="px-2 py-0.5 bg-blue-900/60 hover:bg-blue-800 text-blue-300 rounded text-[10px] flex items-center gap-1">
              ↗ Tab
            </a>
          </div>
        )}
      </div>

      <div className="flex-1 bg-gray-900/70 border border-gray-700 rounded-lg overflow-hidden flex items-center justify-center relative p-2 select-none">
        {/* Banner Melayang jika diupload Runner Admin untuk koreksi */}
        {targetRambahanAdmin && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 font-black px-4 py-2 rounded-2xl shadow-2xl border-2 border-yellow-200 flex items-center gap-2 select-none backdrop-blur-md">
            <span className="text-xl">📢</span>
            <div className="text-center">
              <span className="text-xs uppercase tracking-wider block font-extrabold text-slate-950">
                {targetRambahanAdmin === "ALL" ? "Revisi Full Scorecard" : "Scorecard Koreksi Admin Runner"}
              </span>
              <span className="text-[11px] font-bold text-slate-900 block mt-0.5">
                {targetRambahanAdmin === "ALL" ? (
                  <u className="font-black text-slate-950">Cek / Periksa Semua Rambahan</u>
                ) : (
                  <>Target Koreksi: <u className="font-black text-slate-950">Rambahan {targetRambahanAdmin}</u></>
                )}
              </span>
            </div>
          </div>
        )}

        {selectedItem["URL Foto"] ? (
          <div
            ref={imageContainerRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onDoubleClick={() => {
              setZoomLevel(1);
              setRotation(0);
              setPanPosition({ x: 0, y: 0 });
            }}
            className="w-full h-full flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing relative">
            {imgLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-gray-900/80 z-10">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
              </div>
            )}
            {imgError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-red-400 p-4 text-center z-10">
                <p className="font-bold text-sm">Gagal memuat gambar.</p>
              </div>
            )}
            <img
              src={selectedItem["URL Foto"]}
              alt="Foto Scorecard Bantalan"
              onLoad={() => setImgLoading(false)}
              onError={() => {
                setImgLoading(false);
                setImgError(true);
              }}
              style={{
                transform: `translate(${panPosition.x}px, ${panPosition.y}px) scale(${zoomLevel}) rotate(${rotation}deg)`,
                transformOrigin: "center center",
                transition: isDragging ? "none" : "transform 0.1s ease-out",
              }}
              className="max-w-full max-h-full object-contain pointer-events-none"
            />
          </div>
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 text-gray-500">
            <div className="w-16 h-16 rounded-full bg-blue-950/40 border border-blue-800/40 flex items-center justify-center text-blue-400 text-2xl mb-3">
              ✏️
            </div>
            <h4 className="text-white font-bold text-base mb-1">Mode Koreksi Langsung</h4>
            <p className="text-xs text-gray-400 max-w-xs mb-3">
              Anda sedang membuka scorecard{" "}
              <span className="text-blue-300 font-semibold">{selectedItem["Nama Peserta"]}</span> secara langsung
              tanpa antrean foto.
            </p>
            <div className="bg-gray-900 border border-gray-800 rounded-lg p-3 text-[11px] text-gray-400 text-left space-y-1">
              <p>• Pilih rambahan yang ingin dikoreksi pada matriks di sebelah kanan.</p>
              <p>• Ubah angka anak panah melalui keypad atau keyboard fisik.</p>
              <p>• Klik tombol <strong className="text-blue-400">"Simpan & Perbarui Skor"</strong>.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
