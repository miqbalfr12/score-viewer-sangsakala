"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";

// ─── Types ─────────────────────────────────────────────────────────────────
export type ArrowDetail = { header: string; value: string };
export type BracketParticipant = {
  label: string;
  name: string;
  kontingen: string;
  evaluationTag?: string | null;
  totalScore: string;
  details: ArrowDetail[];
  isWinner?: boolean;
};
export type BracketMatch = { id: string; participants: BracketParticipant[] };
export type BracketRound = { title: string; matches: BracketMatch[] };
export type BracketData = {
  baganSize: number;
  rounds: BracketRound[];
  juara3Match?: BracketMatch;
  championName?: string;
  championKontingen?: string;
  juara2Name?: string;
  juara2Kontingen?: string;
  juara3Name?: string;
  juara3Kontingen?: string;
};
type Props = { data: BracketData | null };

// ─── Layout Constants ───────────────────────────────────────────────────────
const ROW_H   = 42;          // height of one participant row inside a match card
const CARD_H  = ROW_H * 2;  // 84px — compact match card height (two participant rows)
const BASE    = CARD_H + 14; // 98px — period between match card centers in round 0
const RW      = 230;         // match card width
const GAP     = 44;          // connector gap between rounds
const TOTAL_W = RW + GAP;    // stride per round

// Center-Y of match `m` in round `r`
// Formula: centers are at BASE * (2m+1) * 2^r / 2
//   → round 0: BASE*(m+0.5)  → round 1: BASE*(2m+1)  etc.
const mcY = (r: number, m: number): number =>
  (BASE * (2 * m + 1) * Math.pow(2, r)) / 2;

// Top pixel of match card
const cardTop = (r: number, m: number): number => mcY(r, m) - CARD_H / 2;

// ─── Main Component ─────────────────────────────────────────────────────────
export default function TournamentBracket({ data }: Props) {
  const [selected, setSelected] = useState<BracketMatch | null>(null);

  if (!data || data.baganSize === 0 || data.rounds.length === 0) {
    return (
      <div className="p-8 text-center text-slate-600 dark:text-white/50 font-mono text-sm bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-white/10 rounded-sm">
        <span className="text-[#FF4655] mr-2">SYS_BRACKET //</span>
        Bagan Aduan belum tersedia. Bagan pertandingan akan terbentuk otomatis setelah peserta yang lolos kualifikasi ditentukan.
      </div>
    );
  }

  const {
    baganSize: bagan, rounds, juara3Match,
    championName, championKontingen,
    juara2Name, juara2Kontingen,
    juara3Name, juara3Kontingen,
  } = data;

  const numRounds      = rounds.length;
  const firstRoundMatches = Math.max(1, Math.floor(bagan / 2)); // number of matches in round 0
  const containerH    = Math.max(firstRoundMatches * BASE, CARD_H * 2 + 40);
  const totalW        = numRounds * TOTAL_W + RW;

  const getMatchCY = (r: number, m: number): number => {
    if (numRounds === 1) return containerH / 2;
    return mcY(r, m);
  };
  const getMatchCardTop = (r: number, m: number): number => getMatchCY(r, m) - CARD_H / 2;

  // Champion & Juara 2 positions — stacked in the champion column,
  // vertically centered around the Final match center
  const finalCY    = getMatchCY(numRounds - 1, 0);
  const champTop   = finalCY - CARD_H - 4;
  const juara2Top  = finalCY + 4;
  const champLeft  = numRounds * TOTAL_W;

  // ── SVG connector lines ─────────────────────────────────────────────────
  const lines: React.ReactElement[] = [];

  rounds.forEach((round, rIdx) => {
    const xRight = rIdx * TOTAL_W + RW;
    const xMid   = xRight + GAP / 2;
    const xLeft  = (rIdx + 1) * TOTAL_W;

    round.matches.forEach((_, mIdx) => {
      const cy = getMatchCY(rIdx, mIdx);

      // Horizontal from this match right → xMid
      lines.push(
        <line key={`h-${rIdx}-${mIdx}`}
          x1={xRight} y1={cy} x2={xMid} y2={cy}
          className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />
      );

      if (mIdx % 2 === 0 && mIdx + 1 < round.matches.length) {
        const cyBottom = getMatchCY(rIdx, mIdx + 1);
        const cyNext   = rIdx < numRounds - 1 ? getMatchCY(rIdx + 1, mIdx / 2) : cy;

        // Vertical bracket
        lines.push(
          <line key={`v-${rIdx}-${mIdx}`}
            x1={xMid} y1={cy} x2={xMid} y2={cyBottom}
            className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />
        );

        // Horizontal to next round
        if (rIdx < numRounds - 1) {
          lines.push(
            <line key={`hn-${rIdx}-${mIdx}`}
              x1={xMid} y1={cyNext} x2={xLeft} y2={cyNext}
              className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />
          );
        }
      }
    });
  });

  // Final → Champion + Juara 2
  const xFinalR  = (numRounds - 1) * TOTAL_W + RW;
  const xFinalMid = xFinalR + GAP / 2;
  const champCY  = champTop  + CARD_H / 2;
  const juara2CY = juara2Top + CARD_H / 2;

  lines.push(
    <line key="fn-h"  x1={xFinalR}   y1={finalCY}  x2={xFinalMid}  y2={finalCY}  className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />,
    <line key="fn-v"  x1={xFinalMid} y1={champCY}  x2={xFinalMid}  y2={juara2CY} className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />,
    <line key="fn-c"  x1={xFinalMid} y1={champCY}  x2={champLeft}  y2={champCY}  className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />,
    <line key="fn-j2" x1={xFinalMid} y1={juara2CY} x2={champLeft}  y2={juara2CY} className="stroke-slate-300 dark:stroke-white/20" strokeWidth="1.5" />,
  );

  return (
    <div className="w-full bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-white/10 clip-chamfer-card shadow-xl relative overflow-hidden">
      {/* Decorative top tactical bar */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#FF4655] via-transparent to-transparent opacity-60" />

      <div className="p-6 overflow-x-auto">

        {/* Round Headers */}
        <div style={{ display: "flex", minWidth: totalW, marginBottom: 16 }}>
          {rounds.map((r, i) => (
            <div key={i} style={{ width: TOTAL_W, flexShrink: 0 }}>
              <h3
                className="text-center font-mono text-xs uppercase tracking-widest font-bold text-[#FF4655] pb-2 border-b border-[#FF4655]/30"
                style={{ marginRight: GAP }}
              >{r.title}</h3>
            </div>
          ))}
          <div style={{ width: RW, flexShrink: 0 }}>
            <h3 className="text-center font-mono text-xs uppercase tracking-widest font-bold text-amber-400 pb-2 border-b border-amber-500/30">
              Podium
            </h3>
          </div>
        </div>

        {/* Bracket Body */}
        <div style={{ position: "relative", height: containerH, minWidth: totalW }}>

          {/* SVG Connectors */}
          <svg style={{
            position: "absolute", inset: 0,
            width: totalW, height: containerH,
            overflow: "visible", pointerEvents: "none",
          }}>
            {lines}
          </svg>

          {/* Match Cards */}
          {rounds.map((round, rIdx) =>
            round.matches.map((match, mIdx) => (
              <div
                key={match.id}
                style={{
                  position: "absolute",
                  top: getMatchCardTop(rIdx, mIdx),
                  left: rIdx * TOTAL_W,
                  width: RW,
                  height: CARD_H,
                }}
              >
                <MatchCard match={match} onOpen={() => setSelected(match)} />
              </div>
            ))
          )}

          {/* Champion Box */}
          <div style={{ position: "absolute", top: champTop, left: champLeft, width: RW, height: CARD_H }}>
            <div className="h-full p-2 flex flex-col justify-center items-center text-center border border-amber-400 dark:border-amber-500/60 bg-gradient-to-b from-amber-100 to-amber-200/90 dark:from-amber-500/20 dark:to-black/80 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <div className="text-[10px] font-mono font-bold tracking-widest text-amber-700 dark:text-amber-400 uppercase">🏆 Juara 1</div>
              <div className="font-bold text-sm text-slate-900 dark:text-[#ECE8E1] truncate w-full text-center mt-0.5">
                {championName || "—"}
              </div>
              <div className="text-[10px] text-amber-800 dark:text-amber-300/80 truncate w-full text-center">{championKontingen || ""}</div>
            </div>
          </div>

          {/* Juara 2 Box */}
          <div style={{ position: "absolute", top: juara2Top, left: champLeft, width: RW, height: CARD_H }}>
            <div className="h-full p-2 flex flex-col justify-center items-center text-center border border-slate-300 dark:border-slate-400/60 bg-gradient-to-b from-slate-100 to-slate-200 dark:from-slate-400/20 dark:to-black/80 shadow-[0_0_15px_rgba(148,163,184,0.15)]">
              <div className="text-[10px] font-mono font-bold tracking-widest text-slate-600 dark:text-slate-300 uppercase">🥈 Juara 2</div>
              <div className="font-bold text-sm text-slate-900 dark:text-[#ECE8E1] truncate w-full text-center mt-0.5">
                {juara2Name || "—"}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate w-full text-center">{juara2Kontingen || ""}</div>
            </div>
          </div>
        </div>

        {/* Perebutan Juara 3 */}
        {juara3Match && (
          <div className="mt-12 pt-8 border-t border-dashed border-slate-200 dark:border-white/10">
            <div className="mb-4 flex items-center gap-3">
              <div className="h-px flex-1 bg-amber-700/30" />
              <h3 className="font-mono text-xs uppercase tracking-widest font-bold text-amber-500 flex items-center gap-2">
                <span>🥉</span>
                <span>Perebutan Juara 3</span>
              </h3>
              <div className="h-px flex-1 bg-amber-700/30" />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: GAP }}>
              {/* Match card */}
              <div style={{ width: RW }}>
                <div className="border border-amber-500/40 dark:border-amber-600/50 bg-white dark:bg-[#0B0E14] overflow-hidden cursor-pointer hover:border-amber-400 transition-all"
                     onClick={() => setSelected(juara3Match)}>
                  <PRow p={juara3Match.participants[0]} isJuara3 />
                  <div className="h-px bg-white/10" />
                  <PRow p={juara3Match.participants[1]} isJuara3 />
                </div>
              </div>
              {/* Arrow + Juara 3 winner */}
              <div className="flex items-center gap-3">
                <div className="text-slate-400 dark:text-white/30 font-mono">→</div>
                <div style={{ width: RW }}>
                  {(() => {
                    const winner = juara3Match.participants.find(p => p.isWinner);
                    const displayName = juara3Name || winner?.name || "—";
                    const displayKontingen = juara3Kontingen || winner?.kontingen || "";
                    return (
                      <div className="p-2 text-center border border-amber-600/40 dark:border-amber-700/60 bg-gradient-to-b from-amber-100 to-amber-200 dark:from-amber-700/20 dark:to-black/80 shadow-[0_0_15px_rgba(180,83,9,0.2)]">
                        <div className="text-[10px] font-mono font-bold tracking-widest text-amber-700 dark:text-amber-500 uppercase">🥉 Juara 3</div>
                        <div className="font-bold text-sm text-slate-900 dark:text-[#ECE8E1] truncate mt-0.5">
                          {displayName}
                        </div>
                        <div className="text-[10px] text-amber-800 dark:text-amber-400/80 truncate">{displayKontingen}</div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      <AnimatePresence>
        {selected && <MatchModal match={selected} onClose={() => setSelected(null)} />}
      </AnimatePresence>
    </div>
  );
}

// ─── Match Card ──────────────────────────────────────────────────────────────
// Single grouped box containing both participants
function MatchCard({ match, onOpen }: { match: BracketMatch; onOpen: () => void }) {
  const [p1, p2] = match.participants;
  return (
    <div
      onClick={onOpen}
      className="h-full border border-slate-200 dark:border-white/10 bg-white dark:bg-[#0B0E14] overflow-hidden cursor-pointer hover:border-[#FF4655]/60 hover:shadow-[0_0_15px_rgba(255,70,85,0.2)] transition-all flex flex-col group shadow-sm"
    >
      <PRow p={p1} />
      <div className="h-px bg-slate-200 dark:bg-white/5" />
      <PRow p={p2} />
    </div>
  );
}

// ─── Participant Row (inside a match card) ────────────────────────────────────
function PRow({
  p,
  isJuara3 = false,
}: {
  p: BracketParticipant;
  isJuara3?: boolean;
}) {
  const isEmpty   = !p.name || p.name === "BYE";
  const winBg     = isJuara3 ? "bg-amber-100/80 dark:bg-amber-950/40" : "bg-red-50 dark:bg-red-950/30";
  const winText   = isJuara3 ? "text-amber-400" : "text-[#FF4655]";
  const scoreBg   = isJuara3 ? "bg-amber-200/80 dark:bg-amber-950/60" : "bg-red-100 dark:bg-red-950/50";

  const soDetail  = p.details?.find(d => d.header === "SO");
  const hasSo     = Boolean(!isEmpty && soDetail && soDetail.value && soDetail.value !== "—" && soDetail.value.trim() !== "");

  return (
    <div
      className={`flex items-center flex-1 min-h-0 ${p.isWinner ? winBg : "bg-white dark:bg-[#0B0E14]"}`}
      style={{ height: ROW_H }}
    >
      {/* Label */}
      <div
        className={`text-[10px] font-mono font-bold text-center shrink-0 border-r border-slate-200 dark:border-white/10 h-full flex items-center justify-center px-1 ${
          p.isWinner ? winText : "text-slate-500 bg-slate-100 dark:text-white/40 dark:bg-black/40"
        }`}
        style={{ width: 44, minWidth: 44 }}
      >
        {p.label || ""}
      </div>

      {/* Name + Kontingen */}
      <div className="flex-1 px-2 min-w-0 flex flex-col justify-center">
        {isEmpty ? (
          <span className="text-slate-400 dark:text-white/20 text-xs font-mono">—</span>
        ) : (
          <>
            <div className={`text-[11px] flex items-center gap-1 leading-tight truncate ${
              p.isWinner ? `font-bold ${winText}` : "font-semibold text-slate-800 dark:text-[#ECE8E1]"
            }`}>
              <span className="truncate">{p.name}</span>
              {p.evaluationTag && p.evaluationTag !== "-" && (
                <span className="shrink-0 inline-block bg-blue-950/80 text-blue-400 border border-blue-500/30 text-[8px] px-1 py-0.5 rounded leading-none font-mono font-bold">
                  🏷️ {p.evaluationTag}
                </span>
              )}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-white/40 truncate leading-tight font-mono">{p.kontingen || ""}</div>
          </>
        )}
      </div>

      {/* Shoot-Off Badge (Hanya jika terjadi SO) */}
      {hasSo && (
        <div className="shrink-0 px-1 flex items-center justify-center">
          <span className={`text-[9px] font-mono font-bold px-1 py-0.5 rounded border ${
            p.isWinner
              ? isJuara3
                ? "bg-amber-950 border-amber-500/50 text-amber-400"
                : "bg-red-950 border-red-500/50 text-[#FF4655]"
              : "bg-black/50 border-white/10 text-white/50"
          }`}>
            SO: {soDetail?.value}
          </span>
        </div>
      )}

      {/* Score */}
      <div
        className={`text-xs font-mono font-bold text-center shrink-0 h-full flex items-center justify-center border-l border-slate-200 dark:border-white/10 ${
          p.isWinner ? `${winText} ${scoreBg}` : "text-slate-700 bg-slate-50 dark:text-white/60 dark:bg-black/20"
        }`}
        style={{ width: 34 }}
      >
        {isEmpty ? "" : p.totalScore || "0"}
      </div>
    </div>
  );
}

// ─── Match Modal ─────────────────────────────────────────────────────────────
function MatchModal({ match, onClose }: { match: BracketMatch; onClose: () => void }) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    return () => setMounted(false);
  }, []);

  const valid   = match.participants.filter(p => p.name && p.name !== "BYE");
  const headers = valid[0]?.details.map(d => d.header) ?? [];

  if (!mounted || typeof document === 'undefined') return null;

  return createPortal(
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        transition={{ type: "spring", bounce: 0, duration: 0.3 }}
        className="bg-white dark:bg-[#0B0E14] border border-slate-300 dark:border-white/15 w-full max-w-4xl overflow-hidden shadow-2xl clip-chamfer-card"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-slate-100 dark:bg-[#121820] border-b border-slate-200 dark:border-white/10 p-4 flex justify-between items-center text-slate-900 dark:text-white">
          <div className="flex items-center gap-2">
            <span className="text-[#FF4655] font-mono text-xs">SYS_DETAIL //</span>
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-slate-900 dark:text-[#ECE8E1]">Detail Match Breakdown</h2>
          </div>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 dark:hover:bg-white/10 text-slate-500 dark:text-white/60 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-slate-100 dark:bg-[#0E131B] text-slate-700 dark:text-white/70 font-mono text-xs uppercase tracking-wider">
                <th className="p-3 border border-slate-200 dark:border-white/10 text-left font-bold w-48">Peserta</th>
                {headers.map((h, i) => (
                  <th key={i}
                    className={`p-2 border border-slate-200 dark:border-white/10 text-center font-semibold ${
                      h.startsWith("R") || h === "SO" ? "bg-amber-500/10 dark:bg-white/5 text-amber-600 dark:text-amber-400" : ""
                    }`}
                  >{h}</th>
                ))}
                <th className="p-3 border border-slate-200 dark:border-white/10 text-center font-bold text-[#FF4655]">Total</th>
              </tr>
            </thead>
            <tbody>
              {valid.map((p, pIdx) => (
                <tr key={pIdx} className={p.isWinner ? "bg-rose-50/70 dark:bg-red-950/20" : pIdx % 2 === 0 ? "bg-slate-50/60 dark:bg-[#0E131B]" : "bg-white dark:bg-[#0B0E14]"}>
                  <td className="p-3 border border-slate-200 dark:border-white/10">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-slate-900 dark:text-[#ECE8E1]">{p.name}</span>
                      {p.isWinner && (
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-rose-100 dark:bg-red-950/80 text-[#FF4655] px-1.5 py-0.5 border border-rose-300 dark:border-red-500/40">
                          Menang
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-white/40 font-mono mt-0.5">{p.kontingen}</div>
                  </td>
                  {p.details.map((d, i) => (
                    <td key={i}
                      className={`p-2 border border-slate-200 dark:border-white/10 text-center font-mono text-xs ${
                        d.header.startsWith("R") || d.header === "SO" ? "font-bold text-amber-600 dark:text-amber-400 bg-amber-500/10 dark:bg-white/5" : "text-slate-700 dark:text-white/70"
                      }`}
                    >
                      {d.value === "" ? "—" : d.value}
                    </td>
                  ))}
                  <td className="p-3 border border-slate-200 dark:border-white/10 text-center font-mono font-bold text-lg text-[#FF4655] bg-rose-100/50 dark:bg-red-950/30">
                    {p.totalScore || "0"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>,
    document.body
  );
}
