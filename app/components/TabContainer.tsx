"use client";

import React, { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import FadeIn from "./FadeIn";
import ScoreTable from "./ScoreTable";
import DaftarPesertaTable from "./DaftarPesertaTable";
import TournamentBracket from "./TournamentBracket";
import PodiumDisplay from "./PodiumDisplay";
import { TacticalOutline } from "./TacticalOutline";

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
  targetFaceType?: string;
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
  targetFaceType,
}: TabContainerProps) {
  const searchParams = useSearchParams();
  const [activeTab, setActiveTab] = useState(initialTab);

  // Sinkronisasi state jika URL berubah (misal tombol Back atau ganti Kategori)
  useEffect(() => {
    const tabFromUrl = searchParams.get("tab");
    if (tabFromUrl) {
      setActiveTab(tabFromUrl);
    } else {
      // Bebas variabel tab -> buka otomatis tab paling kanan yang sudah dibuka/aktif
      if (showAduan) {
        setActiveTab("aduan");
      } else if (showEliminasi) {
        setActiveTab("eliminasi");
      } else if (showKualifikasi) {
        setActiveTab("kualifikasi");
      } else {
        setActiveTab(initialTab || "daftarpeserta");
      }
    }
  }, [searchParams, initialTab, showAduan, showEliminasi, showKualifikasi]);

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    const currentCategory = searchParams.get("kategori") || kategoriAktif;
    const eventParam = searchParams.get("event") || searchParams.get("eventSlug");
    const query = new URLSearchParams();
    query.set("kategori", currentCategory);
    if (eventParam) query.set("event", eventParam);
    query.set("tab", tabId);
    window.history.replaceState(null, "", `/?${query.toString()}`);
  };

  const aduanParsedData = React.useMemo(() => {
    if (Array.isArray(parsedAduanData) && parsedAduanData.length > 0) {
      return parsedAduanData;
    }
    if (Array.isArray(parsedEliminasiData) && parsedEliminasiData.some((p: any) => p.juaraLabel)) {
      return parsedEliminasiData;
    }
    if (Array.isArray(parsedPesertaData) && parsedPesertaData.some((p: any) => p.juaraLabel)) {
      return parsedPesertaData;
    }
    if (parsedAduanData && (parsedAduanData.championName || parsedAduanData.juara2Name || parsedAduanData.juara3Name)) {
      const list: any[] = [];
      const allParticipants = [...(parsedEliminasiData || []), ...(parsedPesertaData || [])];

      if (parsedAduanData.championName) {
        const matched = allParticipants.find(
          (p: any) => p.nama?.trim().toLowerCase() === parsedAduanData.championName?.trim().toLowerCase()
        );
        list.push({
          nama: parsedAduanData.championName,
          kontingen: parsedAduanData.championKontingen || matched?.kontingen || "-",
          gelombang: matched?.gelombang || "-",
          bantalan: matched?.bantalan || "-",
          totalSkor: "JUARA 1",
          rank: 1,
          rambahanData: [],
          juaraLabel: "Juara 1",
          fotoCutoutUrl: matched?.fotoCutoutUrl || null,
          fotoUrl: matched?.fotoUrl || null,
        });
      }
      if (parsedAduanData.juara2Name) {
        const matched = allParticipants.find(
          (p: any) => p.nama?.trim().toLowerCase() === parsedAduanData.juara2Name?.trim().toLowerCase()
        );
        list.push({
          nama: parsedAduanData.juara2Name,
          kontingen: parsedAduanData.juara2Kontingen || matched?.kontingen || "-",
          gelombang: matched?.gelombang || "-",
          bantalan: matched?.bantalan || "-",
          totalSkor: "JUARA 2",
          rank: 2,
          rambahanData: [],
          juaraLabel: "Juara 2",
          fotoCutoutUrl: matched?.fotoCutoutUrl || null,
          fotoUrl: matched?.fotoUrl || null,
        });
      }
      if (parsedAduanData.juara3Name) {
        const matched = allParticipants.find(
          (p: any) => p.nama?.trim().toLowerCase() === parsedAduanData.juara3Name?.trim().toLowerCase()
        );
        list.push({
          nama: parsedAduanData.juara3Name,
          kontingen: parsedAduanData.juara3Kontingen || matched?.kontingen || "-",
          gelombang: matched?.gelombang || "-",
          bantalan: matched?.bantalan || "-",
          totalSkor: "JUARA 3",
          rank: 3,
          rambahanData: [],
          juaraLabel: "Juara 3",
          fotoCutoutUrl: matched?.fotoCutoutUrl || null,
          fotoUrl: matched?.fotoUrl || null,
        });
      }
      return list;
    }
    return [];
  }, [parsedAduanData, parsedEliminasiData, parsedPesertaData]);

  return (
    <>
      {/* MENU TAB */}
      <div className="relative flex flex-wrap gap-2.5 mb-6 justify-center bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-transparent p-3 sm:p-4 clip-chamfer-card shadow-xl select-none">
        <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />

        {!showKualifikasi && (
          <button
            onClick={() => handleTabClick("daftarpeserta")}
            className={`group relative px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "daftarpeserta"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60"
                : "bg-slate-200/60 hover:bg-slate-200 text-slate-700 hover:text-slate-900 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white/70 dark:hover:text-white"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={activeTab === "daftarpeserta" ? "text-white/40" : "text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/60"}
            />
            <span className="relative z-10">Daftar Peserta</span>
          </button>
        )}
        {showKualifikasi ? (
          <button
            onClick={() => handleTabClick("kualifikasi")}
            className={`group relative px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "kualifikasi"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60"
                : "bg-slate-200/60 hover:bg-slate-200 text-slate-700 hover:text-slate-900 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white/70 dark:hover:text-white"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={activeTab === "kualifikasi" ? "text-white/40" : "text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/60"}
            />
            <span className="relative z-10">Kualifikasi</span>
          </button>
        ) : (
          <span className="relative px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-slate-100 text-slate-400 border border-slate-200 dark:border-transparent dark:bg-black/40 dark:text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/10" />
            <span className="relative z-10">🔒 Kualifikasi</span>
          </span>
        )}
        {showEliminasi ? (
          <button
            onClick={() => handleTabClick("eliminasi")}
            className={`group relative px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "eliminasi"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60"
                : "bg-slate-200/60 hover:bg-slate-200 text-slate-700 hover:text-slate-900 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white/70 dark:hover:text-white"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={activeTab === "eliminasi" ? "text-white/40" : "text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/60"}
            />
            <span className="relative z-10">Eliminasi</span>
          </button>
        ) : (
          <span className="relative px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-slate-100 text-slate-400 border border-slate-200 dark:border-transparent dark:bg-black/40 dark:text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/10" />
            <span className="relative z-10">🔒 Eliminasi</span>
          </span>
        )}
        {showAduan ? (
          <button
            onClick={() => handleTabClick("aduan")}
            className={`group relative px-5 py-2.5 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer ${
              activeTab === "aduan"
                ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60"
                : "bg-slate-200/60 hover:bg-slate-200 text-slate-700 hover:text-slate-900 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white/70 dark:hover:text-white"
            }`}
          >
            <TacticalOutline
              variant="btn"
              className={activeTab === "aduan" ? "text-white/40" : "text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/60"}
            />
            <span className="relative z-10">Aduan (Bagan)</span>
          </button>
        ) : (
          <span className="relative px-4 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn bg-slate-100 text-slate-400 border border-slate-200 dark:border-transparent dark:bg-black/40 dark:text-white/30 cursor-not-allowed flex items-center gap-1.5 select-none">
            <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/10" />
            <span className="relative z-10">🔒 Aduan (Bagan)</span>
          </span>
        )}
      </div>

      {/* RENDER KONTEN TAB */}
      <FadeIn animationKey={`${kategoriAktif}-${activeTab}`}>
        {activeTab === "daftarpeserta" ? (
          <DaftarPesertaTable data={parsedPendaftarData} />
        ) : activeTab === "kualifikasi" && !showKualifikasi ? (
          <LockedSection label="Kualifikasi" />
        ) : activeTab === "kualifikasi" ? (
          <>
            <PodiumDisplay
              data={parsedPesertaData}
              activeTab="kualifikasi"
              apiBase="https://api.sangsakala.com"
              targetFaceType={targetFaceType}
            />
            <ScoreTable
              data={parsedPesertaData}
              title="Kualifikasi"
              targetFaceType={targetFaceType}
            />
          </>
        ) : activeTab === "aduan" && showAduan ? (
          <>
            <PodiumDisplay
              data={aduanParsedData}
              activeTab="aduan"
              apiBase="https://api.sangsakala.com"
              targetFaceType={targetFaceType}
            />
            <TournamentBracket data={parsedAduanData} />
          </>
        ) : activeTab === "aduan" && !showAduan ? (
          <LockedSection label="Aduan (Bagan)" />
        ) : activeTab === "eliminasi" && !showEliminasi ? (
          <LockedSection label="Eliminasi" />
        ) : activeTab === "eliminasi" && parsedEliminasiData.length === 0 ? (
          <div className="relative p-8 text-center text-slate-600 dark:text-white/60 font-mono text-sm bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-transparent clip-chamfer-card shadow-xl">
            <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />
            <span className="relative z-10">Data Eliminasi belum tersedia. Tahap ini akan terisi otomatis setelah babak Kualifikasi selesai dinilai.</span>
          </div>
        ) : (
          <>
            <PodiumDisplay
              data={parsedEliminasiData}
              activeTab="eliminasi"
              apiBase="https://api.sangsakala.com"
              targetFaceType={targetFaceType}
            />
            <ScoreTable
              data={parsedEliminasiData}
              title="Eliminasi"
              targetFaceType={targetFaceType}
            />
          </>
        )}
      </FadeIn>
    </>
  );
}

function LockedSection({ label }: { label: string }) {
  return (
    <div className="relative p-12 flex flex-col items-center justify-center gap-3 bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-transparent clip-chamfer-card shadow-xl text-center select-none">
      <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />
      <div className="relative w-14 h-14 clip-chamfer bg-slate-100 dark:bg-white/5 flex items-center justify-center text-2xl text-amber-500 dark:text-amber-400 mb-2">
        <TacticalOutline variant="chamfer" className="text-slate-300 dark:text-white/15" />
        <span className="relative z-10">🔒</span>
      </div>
      <div className="text-[10px] font-mono text-[#FF4655] tracking-widest uppercase relative z-10">// STAGE_LOCKED</div>
      <h2 className="font-display text-xl sm:text-2xl font-bold uppercase text-slate-900 dark:text-white tracking-wide relative z-10">{label} Belum Dibuka</h2>
      <p className="text-slate-600 dark:text-white/60 text-xs font-sans max-w-sm leading-relaxed relative z-10">
        Tahap pertandingan ini belum dapat diakses publik. Pantau terus sistem live scoring untuk pembaruan selanjutnya.
      </p>
    </div>
  );
}
