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
      <div className="flex flex-wrap gap-2 mb-6 justify-center bg-white p-4 rounded-b-lg shadow-sm border border-gray-200 border-t border-gray-100 bg-gray-50">
        {!showKualifikasi && (
          <button
            onClick={() => handleTabClick("daftarpeserta")}
            className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
              activeTab === "daftarpeserta"
                ? "border-red-600 bg-red-600 text-white shadow-md"
                : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
            }`}
          >
            Daftar Peserta
          </button>
        )}
        {showKualifikasi ? (
          <button
            onClick={() => handleTabClick("kualifikasi")}
            className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
              activeTab === "kualifikasi"
                ? "border-red-600 bg-red-600 text-white shadow-md"
                : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
            }`}
          >
            Kualifikasi
          </button>
        ) : (
          <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
            🔒 Kualifikasi
          </span>
        )}
        {showEliminasi ? (
          <button
            onClick={() => handleTabClick("eliminasi")}
            className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
              activeTab === "eliminasi"
                ? "border-red-600 bg-red-600 text-white shadow-md"
                : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
            }`}
          >
            Eliminasi
          </button>
        ) : (
          <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
            🔒 Eliminasi
          </span>
        )}
        {showAduan ? (
          <button
            onClick={() => handleTabClick("aduan")}
            className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
              activeTab === "aduan"
                ? "border-red-600 bg-red-600 text-white shadow-md"
                : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
            }`}
          >
            Aduan (Bagan)
          </button>
        ) : (
          <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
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
          <div className="p-8 text-center text-gray-500 font-medium bg-white shadow-lg border border-gray-300 rounded-lg">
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
    <div className="p-12 flex flex-col items-center justify-center gap-4 bg-white shadow-lg border border-gray-200 rounded-lg">
      <div className="text-6xl">🔒</div>
      <h2 className="text-xl font-bold text-gray-700">{label} Belum Dibuka</h2>
      <p className="text-gray-500 text-sm text-center max-w-sm">
        Tahap ini belum dapat diakses publik. Silakan pantau terus untuk update
        hasil pertandingan.
      </p>
    </div>
  );
}
