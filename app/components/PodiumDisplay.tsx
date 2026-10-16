"use client";

import React, { useMemo } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { PesertaData } from "./ScoreTable";
import PodiumCard from "./PodiumCard";

type Props = {
  data: PesertaData[];  // Full sorted array, we take top 3
  activeTab: "kualifikasi" | "eliminasi" | "aduan";
  apiBase?: string;
};

function hasParticipantScored(p?: PesertaData | null): boolean {
  if (!p) return false;
  if (p.juaraLabel && p.juaraLabel.trim() !== "") return true;

  // Cek peringkat resmi angka (> 0)
  const rankStr = String(p.rank ?? "").trim();
  if (rankStr && rankStr !== "-" && rankStr !== "—") {
    const rNum = parseInt(rankStr, 10);
    if (!isNaN(rNum) && rNum > 0) return true;
  }

  // Cek total skor jika ada angka > 0
  const scoreStr = String(p.totalSkor ?? "").trim();
  if (scoreStr && scoreStr !== "-" && scoreStr !== "—") {
    const sNum = parseInt(scoreStr.replace(/\D/g, ""), 10);
    if (!isNaN(sNum) && sNum > 0) return true;
  }

  // Cek data rambahan
  if (
    p.rambahanData &&
    p.rambahanData.some((r) => {
      const rTot = typeof r.totalRambahan === "number" ? r.totalRambahan : parseInt(String(r.totalRambahan || "0"), 10);
      return !isNaN(rTot) && rTot > 0;
    })
  ) {
    return true;
  }

  return false;
}

export default function PodiumDisplay({ data, activeTab, apiBase }: Props) {
  const resolvedApiBase =
    apiBase ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_SANGSAKALA_API_URL ||
    "https://api.sangsakala.com";

  const podiumData = useMemo(() => {
    if (!data || data.length === 0) return null;

    let p1: PesertaData | undefined;
    let p2: PesertaData | undefined;
    let p3: PesertaData | undefined;

    if (activeTab === "aduan") {
      p1 = data.find((p) => {
        const l = (p.juaraLabel || "").toLowerCase().trim();
        return l === "juara 1" || l.includes("juara 1") || l === "1";
      });
      p2 = data.find((p) => {
        const l = (p.juaraLabel || "").toLowerCase().trim();
        return l === "juara 2" || l.includes("juara 2") || l === "2";
      });
      p3 = data.find((p) => {
        const l = (p.juaraLabel || "").toLowerCase().trim();
        return l === "juara 3" || l.includes("juara 3") || l === "3";
      });

      // Fallback if juaraLabel is not tagged yet but items exist and HAVE SCORED
      if (!p1 && data.length >= 1 && hasParticipantScored(data[0])) p1 = data[0];
      if (!p2 && data.length >= 2 && p1 !== data[1] && hasParticipantScored(data[1])) p2 = data[1];
      if (!p3 && data.length >= 3 && p1 !== data[2] && p2 !== data[2] && hasParticipantScored(data[2])) p3 = data[2];
    } else {
      // kualifikasi & eliminasi (already sorted by rank):
      // Hanya ambil atlet jika mereka sudah memiliki skor yang valid
      if (data.length >= 1 && hasParticipantScored(data[0])) p1 = data[0];
      if (data.length >= 2 && hasParticipantScored(data[1])) p2 = data[1];
      if (data.length >= 3 && hasParticipantScored(data[2])) p3 = data[2];
    }

    // Jika atlet peringkat 1 pun belum memiliki skor, jangan tampilkan podium sama sekali
    if (!p1 || !hasParticipantScored(p1)) return null;

    // Filter p2 dan p3 agar hanya masuk jika sudah memiliki skor valid
    const finalPos2 = hasParticipantScored(p2) ? p2 : undefined;
    const finalPos3 = hasParticipantScored(p3) ? p3 : undefined;

    return { pos1: p1, pos2: finalPos2, pos3: finalPos3 };
  }, [data, activeTab]);

  if (!podiumData) return null;

  const winnerCount = (podiumData.pos1 ? 1 : 0) + (podiumData.pos2 ? 1 : 0) + (podiumData.pos3 ? 1 : 0);
  const tabLabel = activeTab.toUpperCase();

  return (
    <AnimatePresence>
      <motion.section
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -15 }}
        transition={{ duration: 0.4 }}
        className="relative w-full mb-8 pt-2"
        aria-label={`Podium ${tabLabel}`}
      >
        {/* HEADER LABEL */}
        <div className="flex items-center justify-between mb-4 px-1 select-none">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-[#FF4655] animate-pulse" />
            <span className="text-[#FF4655]/70 font-mono text-xs tracking-widest uppercase">
              {`// PODIUM.${tabLabel}.LIVE`}
            </span>
          </div>
          <span className="text-white/25 font-mono text-[10px] tracking-widest hidden sm:inline-block">
            {winnerCount === 1
              ? "SYS.CHAMPION // PODIUM_STREAM"
              : winnerCount === 2
              ? "SYS.TOP_TWO // PODIUM_STREAM"
              : "SYS.TOP_THREE // PODIUM_STREAM"}
          </span>
        </div>

        {/* DYNAMIC PODIUM: 1, 2, or 3 COLUMNS */}
        <LayoutGroup id={`podium-${activeTab}`}>
          {winnerCount === 1 && (
            <div className="flex justify-center max-w-xs sm:max-w-sm mx-auto pt-6 pb-2">
              {/* Pos 1 (Gold - Solo Center) */}
              <motion.div layout className="w-full">
                <PodiumCard position={1} peserta={podiumData.pos1} apiBase={resolvedApiBase} />
              </motion.div>
            </div>
          )}

          {winnerCount === 2 && (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 items-end max-w-2xl mx-auto pt-6 pb-2">
              {/* Pos 2 (Silver - Left) */}
              <motion.div layout className="w-full pb-3 sm:pb-4">
                <PodiumCard position={2} peserta={podiumData.pos2!} apiBase={resolvedApiBase} />
              </motion.div>

              {/* Pos 1 (Gold - Right, Elevated) */}
              <motion.div layout className="w-full pb-0">
                <PodiumCard position={1} peserta={podiumData.pos1} apiBase={resolvedApiBase} />
              </motion.div>
            </div>
          )}

          {winnerCount >= 3 && (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-6 items-end max-w-4xl mx-auto pt-6 pb-2">
              {/* Pos 2 (Silver - Left) */}
              <motion.div layout className="w-full pb-3 sm:pb-4">
                <PodiumCard position={2} peserta={podiumData.pos2!} apiBase={resolvedApiBase} />
              </motion.div>

              {/* Pos 1 (Gold - Center, Elevated) */}
              <motion.div layout className="w-full pb-0">
                <PodiumCard position={1} peserta={podiumData.pos1} apiBase={resolvedApiBase} />
              </motion.div>

              {/* Pos 3 (Bronze - Right) */}
              <motion.div layout className="w-full pb-3 sm:pb-4">
                <PodiumCard position={3} peserta={podiumData.pos3!} apiBase={resolvedApiBase} />
              </motion.div>
            </div>
          )}
        </LayoutGroup>

        {/* SUBTLE GRADIENT SEPARATOR */}
        <div className="w-full h-px mt-8 bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      </motion.section>
    </AnimatePresence>
  );
}
