"use client";

import React, { useMemo } from "react";
import { motion, AnimatePresence, LayoutGroup } from "framer-motion";
import { PesertaData } from "./ScoreTable";
import PodiumCard from "./PodiumCard";
import { normalizeTargetFace, calculateLocalScoresDynamic, TargetFaceType } from "@/lib/targetFace";

type Props = {
  data: PesertaData[];  // Full sorted array, we take top 3
  activeTab: "kualifikasi" | "eliminasi" | "aduan";
  apiBase?: string;
  targetFaceType?: string;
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

function isParticipantInShootoff(p?: PesertaData | null): boolean {
  if (!p) return false;
  const rankStr = String(p.rank ?? "").trim().toUpperCase();
  if (rankStr === "SO") return true;
  if (p.needsShootoff && !p.isShootoffDone) return true;
  return false;
}

function areParticipantsTied(a?: PesertaData | null, b?: PesertaData | null, targetFace: TargetFaceType = "RING_6"): boolean {
  if (!a || !b) return false;
  if (!hasParticipantScored(a) || !hasParticipantScored(b)) return false;

  // Jika salah satu sudah menyelesaikan Shoot-Off
  if (a.isShootoffDone || b.isShootoffDone) return false;
  if (a.shootoffScore || b.shootoffScore) return false;
  if (a.isShootoffWinner !== undefined && b.isShootoffWinner !== undefined && a.isShootoffWinner !== b.isShootoffWinner) return false;
  if (a.shootoffClosest || b.shootoffClosest) return false;

  const scoreA = typeof a.totalSkor === "number" ? a.totalSkor : parseInt(String(a.totalSkor || "0").replace(/\D/g, ""), 10);
  const scoreB = typeof b.totalSkor === "number" ? b.totalSkor : parseInt(String(b.totalSkor || "0").replace(/\D/g, ""), 10);

  if (isNaN(scoreA) || isNaN(scoreB) || scoreA <= 0 || scoreB <= 0) return false;
  if (scoreA !== scoreB) return false;

  // Kumulasi panah tie-breaker
  const arrowsA = (a.rambahanData || []).flatMap((r) => r.arrows || []).map(String);
  const arrowsB = (b.rambahanData || []).flatMap((r) => r.arrows || []).map(String);
  const calcA = calculateLocalScoresDynamic(arrowsA, targetFace);
  const calcB = calculateLocalScoresDynamic(arrowsB, targetFace);

  if (targetFace === "RING_5") {
    return (
      (a.jmlPlus ?? calcA.jmlPlus) === (b.jmlPlus ?? calcB.jmlPlus) &&
      (a.jml5 ?? calcA.jml5) === (b.jml5 ?? calcB.jml5) &&
      (a.jml4 ?? calcA.jml4) === (b.jml4 ?? calcB.jml4)
    );
  }
  if (targetFace === "MEGA_MENDUNG") {
    return (
      (a.jml10 ?? calcA.jml10) === (b.jml10 ?? calcB.jml10) &&
      (a.jml9 ?? calcA.jml9) === (b.jml9 ?? calcB.jml9) &&
      (a.jml8 ?? calcA.jml8) === (b.jml8 ?? calcB.jml8)
    );
  }
  if (targetFace === "RING_PUTA") {
    return (
      (a.jml2 ?? calcA.jml2) === (b.jml2 ?? calcB.jml2) &&
      (a.jml1 ?? calcA.jml1) === (b.jml1 ?? calcB.jml1)
    );
  }
  if (targetFace === "PUTA") {
    return (a.jml1 ?? calcA.jml1) === (b.jml1 ?? calcB.jml1);
  }

  // RING_6 (FESPATI Standard)
  return (
    (a.jmlPlus ?? calcA.jmlPlus) === (b.jmlPlus ?? calcB.jmlPlus) &&
    (a.jml6 ?? calcA.jml6) === (b.jml6 ?? calcB.jml6) &&
    (a.jml5 ?? calcA.jml5) === (b.jml5 ?? calcB.jml5)
  );
}

export default function PodiumDisplay({ data, activeTab, apiBase, targetFaceType }: Props) {
  const resolvedApiBase =
    apiBase ||
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_SANGSAKALA_API_URL ||
    "https://api.sangsakala.com";

  const tf = normalizeTargetFace(targetFaceType);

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

      const validP1 = p1 && hasParticipantScored(p1) && !isParticipantInShootoff(p1) ? p1 : undefined;
      const validP2 = p2 && hasParticipantScored(p2) && !isParticipantInShootoff(p2) ? p2 : undefined;
      const validP3 = p3 && hasParticipantScored(p3) && !isParticipantInShootoff(p3) ? p3 : undefined;

      // Jika match final aduan seri dan butuh SO: jangan tampilkan juara 1 & 2
      const finalIsTied = validP1 && validP2 && areParticipantsTied(validP1, validP2, tf);
      const pos1Final = finalIsTied ? undefined : validP1;
      const pos2Final = finalIsTied ? undefined : validP2;

      return { pos1: pos1Final, pos2: pos2Final, pos3: validP3 };
    } else {
      // kualifikasi & eliminasi (already sorted by rank):
      const scoredList = data.filter(hasParticipantScored);
      if (scoredList.length === 0) return null;

      const rawP1 = scoredList[0];
      const rawP2 = scoredList.length >= 2 ? scoredList[1] : undefined;
      const rawP3 = scoredList.length >= 3 ? scoredList[2] : undefined;
      const rawP4 = scoredList.length >= 4 ? scoredList[3] : undefined;

      // Evaluasi status Shoot-Off (SO) atau seri antar peringkat berdampingan
      const p1InSO = isParticipantInShootoff(rawP1) || (rawP2 && areParticipantsTied(rawP1, rawP2, tf));
      const p2InSO =
        isParticipantInShootoff(rawP2) ||
        (rawP1 && areParticipantsTied(rawP1, rawP2, tf)) ||
        (rawP3 && areParticipantsTied(rawP2, rawP3, tf));
      const p3InSO =
        isParticipantInShootoff(rawP3) ||
        (rawP2 && areParticipantsTied(rawP2, rawP3, tf)) ||
        (rawP4 && areParticipantsTied(rawP3, rawP4, tf));

      const pos1 = !p1InSO ? rawP1 : undefined;
      const pos2 = !p2InSO ? rawP2 : undefined;
      const pos3 = !p3InSO ? rawP3 : undefined;

      return { pos1, pos2, pos3 };
    }
  }, [data, activeTab, tf]);

  const activeCards = useMemo(() => {
    if (!podiumData) return [];
    const list: Array<{ pos: 1 | 2 | 3; peserta: PesertaData }> = [];
    if (podiumData.pos1) list.push({ pos: 1, peserta: podiumData.pos1 });
    if (podiumData.pos2) list.push({ pos: 2, peserta: podiumData.pos2 });
    if (podiumData.pos3) list.push({ pos: 3, peserta: podiumData.pos3 });
    return list;
  }, [podiumData]);

  if (!podiumData || activeCards.length === 0) return null;

  const tabLabel = activeTab.toUpperCase();
  const hasPendingShootoff =
    (!podiumData.pos1 || !podiumData.pos2 || !podiumData.pos3) &&
    data.some((p) => isParticipantInShootoff(p));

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
          <span className="text-slate-400 dark:text-white/25 font-mono text-[10px] tracking-widest hidden sm:inline-block">
            {activeCards.length === 1
              ? `SYS.PODIUM_${activeCards[0].pos} // PODIUM_STREAM`
              : activeCards.length === 2
              ? "SYS.TOP_TWO // PODIUM_STREAM"
              : "SYS.TOP_THREE // PODIUM_STREAM"}
          </span>
        </div>

        {/* NOTICE JIKA TERDAPAT SHOOT-OFF YANG BELUM SELESAI */}
        {hasPendingShootoff && (
          <div className="flex items-center justify-center gap-2 px-3 py-1.5 mb-4 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-mono shadow-sm">
            <span>🎯</span>
            <span>
              <strong>Shoot-Off Sedang Berlangsung:</strong> Posisi juara yang masih seri disembunyikan sementara hingga hasil resmi dicatat.
            </span>
          </div>
        )}

        {/* DYNAMIC PODIUM: 1, 2, or 3 CARDS */}
        <LayoutGroup id={`podium-${activeTab}`}>
          {activeCards.length === 1 && (
            <div className="flex justify-center max-w-xs sm:max-w-sm mx-auto pt-6 pb-2">
              <motion.div layout className="w-full">
                <PodiumCard
                  position={activeCards[0].pos}
                  peserta={activeCards[0].peserta}
                  apiBase={resolvedApiBase}
                  stage={activeTab}
                />
              </motion.div>
            </div>
          )}

          {activeCards.length === 2 && (() => {
            // Urutkan agar posisi dengan angka lebih besar (peringkat lebih rendah, misal 2 atau 3) di kiri,
            // dan posisi terbaik (peringkat lebih tinggi, misal 1 atau 2) di kanan (elevated jika posisi 1)
            const sorted = [...activeCards].sort((a, b) => b.pos - a.pos);
            const left = sorted[0];
            const right = sorted[1];
            return (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 items-end max-w-2xl mx-auto pt-6 pb-2">
                <motion.div layout className="w-full pb-3 sm:pb-4">
                  <PodiumCard
                    position={left.pos}
                    peserta={left.peserta}
                    apiBase={resolvedApiBase}
                    stage={activeTab}
                  />
                </motion.div>

                <motion.div layout className={`w-full ${right.pos === 1 ? "pb-0" : "pb-3 sm:pb-4"}`}>
                  <PodiumCard
                    position={right.pos}
                    peserta={right.peserta}
                    apiBase={resolvedApiBase}
                    stage={activeTab}
                  />
                </motion.div>
              </div>
            );
          })()}

          {activeCards.length >= 3 && (
            <div className="grid grid-cols-3 gap-2.5 sm:gap-6 items-end max-w-4xl mx-auto pt-6 pb-2">
              {/* Pos 2 (Silver - Left) */}
              <motion.div layout className="w-full pb-3 sm:pb-4">
                <PodiumCard
                  position={2}
                  peserta={podiumData.pos2!}
                  apiBase={resolvedApiBase}
                  stage={activeTab}
                />
              </motion.div>

              {/* Pos 1 (Gold - Center, Elevated) */}
              <motion.div layout className="w-full pb-0">
                <PodiumCard
                  position={1}
                  peserta={podiumData.pos1!}
                  apiBase={resolvedApiBase}
                  stage={activeTab}
                />
              </motion.div>

              {/* Pos 3 (Bronze - Right) */}
              <motion.div layout className="w-full pb-3 sm:pb-4">
                <PodiumCard
                  position={3}
                  peserta={podiumData.pos3!}
                  apiBase={resolvedApiBase}
                  stage={activeTab}
                />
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
