"use client";

import React, { useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TacticalOutline } from "./TacticalOutline";

function getCategoryOrderRank(val: string): number {
  const s = val.toLowerCase().replace(/[^a-z0-9]/g, "");
  const isPutra = s.includes("pa") || s.includes("putra");
  const isPutri = s.includes("pi") || s.includes("putri");

  // 1. U9 Putra
  if (s.includes("u9") && isPutra) return 1;
  // 2. U9 Putri
  if (s.includes("u9") && isPutri) return 2;

  // 3. U12 Putra
  if (s.includes("u12") && isPutra) return 3;
  // 4. U12 Putri
  if (s.includes("u12") && isPutri) return 4;

  // 5. U15 Putra
  if (s.includes("u15") && isPutra) return 5;
  // 6. U15 Putri
  if (s.includes("u15") && isPutri) return 6;

  // 7. U18 Putra
  if (s.includes("u18") && isPutra) return 7;
  // 8. U18 Putri
  if (s.includes("u18") && isPutri) return 8;

  // 9. Dewasa Putra (Bukan Jemparing)
  if (!s.includes("jemparing") && (s.includes("dewasa") || s.includes("dws")) && isPutra) return 9;
  // 10. Dewasa Putri (Bukan Jemparing)
  if (!s.includes("jemparing") && (s.includes("dewasa") || s.includes("dws")) && isPutri) return 10;

  // 11. Dewasa Jemparing Putra
  if (s.includes("jemparing") && isPutra) return 11;
  // 12. Dewasa Jemparing Putri
  if (s.includes("jemparing") && isPutri) return 12;
  // 13. Jemparingan Umum
  if (s.includes("jemparing")) return 13;

  // 14. Zhamby Pelajar (Eksebisi)
  if (s.includes("zhamby") && s.includes("pelajar")) return 20;
  // 15. Zhamby Dewasa (Eksebisi)
  if (s.includes("zhamby") && s.includes("dewasa")) return 21;
  // 16. Zhamby Lainnya
  if (s.includes("zhamby") || s.includes("zambi")) return 22;

  return 50;
}

export default function CategorySwitcher({
  activeKategori,
  activeTab,
  categories,
}: {
  activeKategori: string;
  activeTab: string;
  categories?: Array<{ slug: string; name: string; participantCount?: number }>;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const handleCategoryChange = (kunci: string) => {
    if (kunci === activeKategori) return; // do nothing if same
    const eventParam = searchParams.get("event") || searchParams.get("eventSlug");
    const query = new URLSearchParams();
    query.set("kategori", kunci);
    if (eventParam) query.set("event", eventParam);
    startTransition(() => {
      router.push(`/?${query.toString()}`, { scroll: false });
    });
  };

  const rawList = categories && categories.length > 0
    ? categories.map((c) => ({
        key: c.slug,
        nama: c.name,
        participantCount: typeof c.participantCount === "number" ? c.participantCount : undefined,
      }))
    : [];

  const list = [...rawList].sort((a, b) => {
    const rankA = getCategoryOrderRank(a.key + " " + a.nama);
    const rankB = getCategoryOrderRank(b.key + " " + b.nama);
    if (rankA !== rankB) return rankA - rankB;
    return a.nama.localeCompare(b.nama);
  });

  const hasCountData = list.some((item) => typeof item.participantCount === "number");
  const activeList = hasCountData
    ? list.filter((item) => (item.participantCount ?? 0) > 0)
    : list;
  const emptyList = hasCountData
    ? list.filter((item) => (item.participantCount ?? 0) === 0)
    : [];

  return (
    <div className="relative bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-transparent p-3 sm:p-4 clip-chamfer-card shadow-xl mb-4 select-none">
      <TacticalOutline variant="card" className="text-slate-300 dark:text-white/15" />

      {/* Category HUD Header */}
      <div className="flex items-center justify-between mb-3 border-b border-slate-200 dark:border-white/10 pb-2">
        <div className="flex items-center gap-2 text-[10px] font-mono text-[#FF4655] tracking-widest uppercase">
          <span className="w-1.5 h-1.5 bg-[#FF4655]" />
          <span>// 01_PILIH_KATEGORI_PERTANDINGAN</span>
        </div>
        <span className="text-[10px] font-mono text-slate-500 dark:text-white/40 uppercase hidden sm:inline-block">
          {hasCountData ? `${activeList.length} AKTIF · ` : ""}{list.length} KATEGORI RESMI // FESPATI
        </span>
      </div>

      {/* Loading Overlay */}
      {isPending && (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px] flex items-center justify-center z-20">
          <div className="relative flex items-center gap-2.5 bg-[#121820] px-4 py-2 clip-chamfer-btn shadow-lg shadow-red-950/50 text-[#FF4655] font-mono font-bold text-xs uppercase tracking-wider">
            <TacticalOutline variant="btn" className="text-[#FF4655]" />
            <div className="w-4 h-4 border-2 border-[#FF4655] border-t-transparent rounded-full animate-spin relative z-10" />
            <span className="relative z-10">Sinkronisasi Kategori...</span>
          </div>
        </div>
      )}

      {/* Active Categories List */}
      <div className="flex flex-wrap gap-2 justify-center">
        {activeList.map((info) => {
          const isActive = activeKategori === info.key;
          const isEksebisi = info.nama.toLowerCase().includes("eksebisi") || info.key.includes("eksebisi");
          return (
            <button
              key={info.key}
              onClick={() => handleCategoryChange(info.key)}
              className={`group relative px-3.5 py-2 font-mono text-xs uppercase tracking-wider clip-chamfer-btn transition-all cursor-pointer flex items-center gap-2 ${
                isActive
                  ? "bg-[#FF4655] text-white font-bold shadow-md shadow-red-950/60"
                  : isEksebisi
                  ? "bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-500/30"
                  : "bg-slate-200/60 hover:bg-slate-200 text-slate-700 hover:text-slate-900 dark:bg-white/5 dark:hover:bg-white/10 dark:text-white/80 dark:hover:text-white"
              }`}
            >
              <TacticalOutline
                variant="btn"
                className={isActive ? "text-white/40" : isEksebisi ? "text-amber-500/40" : "text-slate-400 dark:text-white/15 group-hover:text-[#FF4655]/60"}
              />
              <span className="relative z-10">{info.nama}</span>
              {isEksebisi && !isActive && (
                <span className="relative z-10 text-[9px] px-1 py-0.2 rounded font-mono font-bold bg-amber-500/20 text-amber-500 border border-amber-500/30">
                  EKSEBISI
                </span>
              )}
              {typeof info.participantCount === "number" && (
                <span
                  className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded font-mono font-bold transition-colors ${
                    isActive
                      ? "bg-black/35 text-white"
                      : "bg-slate-300/60 text-slate-700 dark:bg-white/10 dark:text-white/70 group-hover:bg-[#FF4655]/20 group-hover:text-[#FF4655]"
                  }`}
                >
                  {info.participantCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Empty / Disabled Categories Section */}
      {emptyList.length > 0 && (
        <>
          {/* Tactical Divider */}
          <div className="relative my-4 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-dashed border-slate-300 dark:border-white/10" />
            </div>
            <div className="relative bg-slate-100 dark:bg-[#0E131B] px-3 text-[10px] font-mono tracking-widest text-slate-500 dark:text-white/35 uppercase flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 bg-slate-400 dark:bg-white/20 rounded-full" />
              <span>// KATEGORI BELUM TERISI (0 ATLET)</span>
            </div>
          </div>

          {/* Empty / Disabled Categories List */}
          <div className="flex flex-wrap gap-2 justify-center">
            {emptyList.map((info) => {
              const isActive = activeKategori === info.key;
              return (
                <button
                  key={info.key}
                  disabled={true}
                  title="Belum ada atlet terdaftar di kategori ini"
                  className={`group relative px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider clip-chamfer-btn transition-all cursor-not-allowed opacity-40 hover:opacity-50 flex items-center gap-1.5 border border-slate-300 dark:border-white/10 bg-slate-100 dark:bg-black/40 text-slate-500 dark:text-white/50 ${
                    isActive ? "ring-1 ring-[#FF4655]/50 opacity-70" : ""
                  }`}
                >
                  <TacticalOutline variant="btn" className="text-slate-300 dark:text-white/10" />
                  <span className="relative z-10">{info.nama}</span>
                  <span className="relative z-10 text-[9px] px-1.5 py-0.2 rounded font-mono font-semibold bg-slate-200 dark:bg-white/5 text-slate-600 dark:text-white/40">
                    0
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
