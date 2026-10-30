"use client";

import React from "react";

interface WilayahBannerProps {
  isNested?: boolean;
  participantIndex?: number;
  nama: string;
  formProvinsi: string;
  setFormProvinsi: (val: string) => void;
  formKabupaten: string;
  setFormKabupaten: (val: string) => void;
  isSubmittingWilayah: boolean;
  onUpdateWilayah: () => void;
}

export function IncompleteWilayahBanner({
  isNested,
  participantIndex,
  nama,
  formProvinsi,
  setFormProvinsi,
  formKabupaten,
  setFormKabupaten,
  isSubmittingWilayah,
  onUpdateWilayah,
}: WilayahBannerProps) {
  return (
    <div className="bg-amber-50/70 dark:bg-[#121820] border-l-4 border-amber-500 p-5 sm:p-6 mb-6 clip-chamfer shadow-md dark:shadow-[0_0_20px_rgba(245,158,11,0.1)] border border-amber-200 dark:border-transparent relative overflow-hidden transition-colors">
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-amber-500 opacity-10 rounded-full blur-[40px] pointer-events-none" />
      <h3 className="font-display text-lg font-bold text-amber-500 uppercase tracking-widest mb-3 flex items-center gap-2">
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
          />
        </svg>
        {isNested || participantIndex
          ? `Lengkapi Data Wilayah Peserta #${participantIndex || 1}${nama && nama !== "-" ? ` — ${nama}` : ""}`
          : "Lengkapi Data Wilayah Anda"}
      </h3>
      <p className="text-sm text-amber-950 dark:text-slate-400 mb-5 font-medium leading-relaxed">
        Kebijakan baru: Anda wajib mengisi{" "}
        <strong className="text-amber-950 dark:text-white font-bold">Provinsi</strong> dan{" "}
        <strong className="text-white">Kabupaten/Kota</strong>{" "}
        {isNested && nama && nama !== "-" ? (
          <span>
            untuk atlet <strong className="text-white">{nama}</strong>{" "}
          </span>
        ) : null}
        agar E-Sertifikat dan pencatatan ranking berjalan lancar.
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="font-display block text-[10px] font-bold text-amber-500 mb-1.5 uppercase tracking-widest">
            PROVINSI
          </label>
          <input
            type="text"
            value={formProvinsi}
            onChange={(e) => setFormProvinsi(e.target.value)}
            placeholder="Contoh: Jawa Barat"
            className="w-full px-4 py-3 bg-white dark:bg-[#0f141f] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white focus:border-amber-500 focus:bg-amber-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
          />
        </div>
        <div>
          <label className="font-display block text-[10px] font-bold text-amber-500 mb-1.5 uppercase tracking-widest">
            KABUPATEN / KOTA
          </label>
          <input
            type="text"
            value={formKabupaten}
            onChange={(e) => setFormKabupaten(e.target.value)}
            placeholder="Contoh: Kabupaten Garut"
            className="w-full px-4 py-3 bg-white dark:bg-[#0f141f] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white focus:border-amber-500 focus:bg-amber-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
          />
        </div>
      </div>

      <button
        onClick={onUpdateWilayah}
        disabled={isSubmittingWilayah || !formProvinsi || !formKabupaten}
        className="mt-5 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white font-display text-[11px] font-bold py-3 px-6 clip-chamfer-btn uppercase tracking-widest transition-all w-full sm:w-auto flex items-center justify-center shadow-[0_0_15px_rgba(217,119,6,0.3)]">
        {isSubmittingWilayah ? "MENSINKRONISASI..." : "SIMPAN WILAYAH"}
      </button>
    </div>
  );
}

interface NisnBannerProps {
  isNested?: boolean;
  participantIndex?: number;
  nama: string;
  formNisn: string;
  setFormNisn: (val: string) => void;
  isSubmittingNisn: boolean;
  onUpdateNisn: () => void;
}

export function IncompleteNisnBanner({
  isNested,
  participantIndex,
  nama,
  formNisn,
  setFormNisn,
  isSubmittingNisn,
  onUpdateNisn,
}: NisnBannerProps) {
  return (
    <div className="bg-blue-50/70 dark:bg-[#121820] border-l-4 border-blue-500 p-5 sm:p-6 mb-6 clip-chamfer shadow-md dark:shadow-[0_0_20px_rgba(59,130,246,0.1)] border border-blue-200 dark:border-transparent relative overflow-hidden transition-colors">
      <div className="absolute -right-10 -top-10 w-32 h-32 bg-blue-500 opacity-10 rounded-full blur-[40px] pointer-events-none" />
      <h3 className="font-display text-lg font-bold text-blue-400 uppercase tracking-widest mb-3 flex items-center gap-2">
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2"
          />
        </svg>
        {isNested || participantIndex
          ? `Lengkapi Data NISN Peserta #${participantIndex || 1}${nama && nama !== "-" ? ` — ${nama}` : ""}`
          : "Lengkapi Data NISN"}
      </h3>
      <p className="text-sm text-blue-950 dark:text-slate-400 mb-5 font-medium leading-relaxed">
        Untuk keperluan kurasi prestasi atlet, silakan lengkapi{" "}
        <strong className="text-white">Nomor Induk Siswa Nasional (NISN)</strong>{" "}
        {isNested && nama && nama !== "-" ? (
          <span>
            untuk atlet <strong className="text-white">{nama}</strong> di bawah ini:
          </span>
        ) : (
          <span>Anda di bawah ini:</span>
        )}
      </p>

      <div className="max-w-md">
        <label className="font-display block text-[10px] font-bold text-blue-400 mb-1.5 uppercase tracking-widest">
          NISN (NOMOR INDUK SISWA NASIONAL)
        </label>
        <input
          type="text"
          value={formNisn}
          onChange={(e) => setFormNisn(e.target.value)}
          placeholder="Contoh: 0081234567 atau -"
          className="w-full px-4 py-3 bg-white dark:bg-[#0f141f] border border-slate-300 dark:border-white/10 text-slate-900 dark:text-white focus:border-blue-500 focus:bg-blue-500/5 outline-none transition-colors clip-chamfer-btn font-mono text-sm"
        />
        <p className="text-xs text-slate-500 mt-2 font-medium">
          *Jika bukan pelajar, silakan isi dengan strip saja (-)
        </p>
      </div>

      <button
        onClick={onUpdateNisn}
        disabled={isSubmittingNisn || !formNisn.trim()}
        className="mt-5 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-display text-[11px] font-bold py-3 px-6 clip-chamfer-btn uppercase tracking-widest transition-all w-full sm:w-auto flex items-center justify-center shadow-[0_0_15px_rgba(37,99,235,0.3)]">
        {isSubmittingNisn ? "MENSINKRONISASI..." : "SIMPAN NISN"}
      </button>
    </div>
  );
}
