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

export default function PodiumDisplay({ data, activeTab, apiBase }: Props) {
  const resolvedApiBase =
    apiBase ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_SANGSAKALA_API_URL ||
    "https://api.sangsakala.com";

  const topThree = useMemo(() => {
    if (!data || data.length < 3) return null;

    // Check if there is any score data at all
    const hasAnyScore = data.some((p) => {
      if (p.juaraLabel) return true;
      const s = typeof p.totalSkor === "number" ? p.totalSkor : parseInt(String(p.totalSkor || "0"), 10);
      if (!isNaN(s) && s > 0) return true;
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
    });

    if (!hasAnyScore) return null;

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

      // Fallback if juaraLabel is not tagged yet but items exist
      if (!p1) p1 = data[0];
      if (!p2) p2 = data[1];
      if (!p3) p3 = data[2];
    } else {
      // kualifikasi & eliminasi (already sorted by rank)
      p1 = data[0];
      p2 = data[1];
      p3 = data[2];
    }

    if (!p1 || !p2 || !p3) return null;

    return { pos1: p1, pos2: p2, pos3: p3 };
  }, [data, activeTab]);

  if (!topThree) return null;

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
            SYS.TOP_THREE // PODIUM_STREAM
          </span>
        </div>

        {/* 3-COLUMN PODIUM: [pos 2] [pos 1] [pos 3] */}
        <LayoutGroup id={`podium-${activeTab}`}>
          <div className="grid grid-cols-3 gap-2.5 sm:gap-6 items-end max-w-4xl mx-auto pt-6 pb-2">
            {/* Pos 2 (Silver - Left) */}
            <motion.div layout className="w-full pb-3 sm:pb-4">
              <PodiumCard position={2} peserta={topThree.pos2} apiBase={resolvedApiBase} />
            </motion.div>

            {/* Pos 1 (Gold - Center, Elevated) */}
            <motion.div layout className="w-full pb-0">
              <PodiumCard position={1} peserta={topThree.pos1} apiBase={resolvedApiBase} />
            </motion.div>

            {/* Pos 3 (Bronze - Right) */}
            <motion.div layout className="w-full pb-3 sm:pb-4">
              <PodiumCard position={3} peserta={topThree.pos3} apiBase={resolvedApiBase} />
            </motion.div>
          </div>
        </LayoutGroup>

        {/* SUBTLE GRADIENT SEPARATOR */}
        <div className="w-full h-px mt-8 bg-gradient-to-r from-transparent via-white/15 to-transparent" />

      </motion.section>
    </AnimatePresence>
  );
}
