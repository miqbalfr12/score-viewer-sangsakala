"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import FadeIn from "./FadeIn";
import ScoreTable from "./ScoreTable";
import DaftarPesertaTable from "./DaftarPesertaTable";
import TournamentBracket from "./TournamentBracket";

interface TabContainerProps {
  kategoriAktif: string;
  initialTab: string;
  showKualifikasi: boolean;
  showEliminasi: boolean;
  showAduan: boolean;
  parsedPendaftarData: any[];
  parsedPesertaData: any[];
  parsedEliminasiData: any[];
  parsedAduanData: any;
}

export default function TabContainer({
  kategoriAktif,
  initialTab,
  showKualifikasi,
  showEliminasi,
  showAduan,
  parsedPendaftarData,
  parsedPesertaData,
  parsedEliminasiData,
  parsedAduanData,
}: TabContainerProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Sinkronisasi state jika URL berubah (misal tombol Back atau ganti Kategori)
  useEffect(() => {
    const tabFromUrl = searchParams.get("tab") || initialTab;
    setActiveTab(tabFromUrl);
  }, [searchParams, initialTab]);

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    const currentCategory = searchParams.get("kategori") || kategoriAktif;
    window.history.replaceState(null, "", `/?kategori=${currentCategory}&tab=${tabId}`);
  };

  return (
    <>
      {/* MENU TAB */}
      <div className="flex flex-wrap gap-2.5 mb-6 justify-center bg-[#0E131B] border border-white/10 p-3 sm:p-4 clip-chamfer-card shadow-xl select-none">
        {!showKualifikasi && (
          <button
            onClick={() => handleTabClick("daftarpeserta")}
            className={`px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "daftarpeserta"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60 ring-1 ring-white/20"
                : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 hover:border-[#FF4655]/50"
            }`}
          >
            Daftar Peserta
          </button>
        )}
        {showKualifikasi ? (
          <button
            onClick={() => handleTabClick("kualifikasi")}
            className={`px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "kualifikasi"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60 ring-1 ring-white/20"
                : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 hover:border-[#FF4655]/50"
            }`}
          >
            Kualifikasi
          </button>
        ) : (
          <span className="px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-black/40 border border-white/5 text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            🔒 Kualifikasi
          </span>
        )}
        {showEliminasi ? (
          <button
            onClick={() => handleTabClick("eliminasi")}
            className={`px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "eliminasi"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60 ring-1 ring-white/20"
                : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 hover:border-[#FF4655]/50"
            }`}
          >
            Eliminasi
          </button>
        ) : (
          <span className="px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-black/40 border border-white/5 text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            🔒 Eliminasi
          </span>
        )}
        {showAduan ? (
          <button
            onClick={() => handleTabClick("aduan")}
            className={`px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "aduan"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60 ring-1 ring-white/20"
                : "bg-white/5 hover:bg-white/10 text-white/70 hover:text-white border border-white/10 hover:border-[#FF4655]/50"
            }`}
          >
            Aduan (Bagan)
          </button>
        ) : (
          <span className="px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-black/40 border border-white/5 text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            🔒 Aduan (Bagan)
          </span>
        )}
      </div>

      {/* RENDER KONTEN TAB */}
      <FadeIn animationKey={`${kategoriAktif}-${activeTab}`}>
        {activeTab === "daftarpeserta" ? (
          <DaftarPesertaTable data={parsedPendaftarData} />
        ) : activeTab === "kualifikasi" && !showKualifikasi ? (
          <LockedSection label="Kualifikasi" />
        ) : activeTab === "aduan" && showAduan ? (
          <TournamentBracket data={parsedAduanData} />
        ) : activeTab === "aduan" && !showAduan ? (
          <LockedSection label="Aduan (Bagan)" />
        ) : activeTab === "eliminasi" && !showEliminasi ? (
          <LockedSection label="Eliminasi" />
        ) : activeTab === "eliminasi" && parsedEliminasiData.length === 0 ? (
          <div className="p-8 text-center text-white/60 font-mono text-sm bg-[#0E131B] border border-white/10 clip-chamfer-card shadow-xl">
            Data Eliminasi belum tersedia. Tahap ini akan terisi otomatis setelah babak Kualifikasi selesai dinilai.
          </div>
        ) : (
          <>
            <ScoreTable
              data={activeTab === "eliminasi" ? parsedEliminasiData : parsedPesertaData}
              title={activeTab === "eliminasi" ? "Eliminasi" : "Kualifikasi"}
            />
          </>
        )}
      </FadeIn>
    </>
  );
}

function LockedSection({ label }: { label: string }) {
  return (
    <div className="p-12 flex flex-col items-center justify-center gap-3 bg-[#0E131B] border border-white/10 clip-chamfer-card shadow-2xl text-center select-none">
      <div className="w-14 h-14 clip-chamfer bg-white/5 border border-white/10 flex items-center justify-center text-2xl text-amber-400 mb-2">
        🔒
      </div>
      <div className="text-[10px] font-mono text-[#FF4655] tracking-widest uppercase">// STAGE_LOCKED</div>
      <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-white tracking-wide">{label} Belum Dibuka</h2>
      <p className="text-white/60 text-xs font-sans max-w-sm leading-relaxed">
        Tahap pertandingan ini belum dapat diakses publik. Pantau terus sistem live scoring untuk pembaruan selanjutnya.
      </p>
    </div>
  );
}
