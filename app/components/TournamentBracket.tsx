"use client";

import React, { useState } from "react";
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
      <div className="p-8 text-center text-gray-500 font-medium bg-white shadow-lg border border-gray-300 rounded-lg">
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
  const firstRoundMatches = bagan / 2; // number of matches in round 0
  const containerH    = firstRoundMatches * BASE;
  const totalW        = numRounds * TOTAL_W + RW;

  // Champion & Juara 2 positions — stacked in the champion column,
  // vertically centered around the Final match center
  const finalCY    = mcY(numRounds - 1, 0);
  const champTop   = finalCY - CARD_H - 4;
  const juara2Top  = finalCY + 4;
  const champLeft  = numRounds * TOTAL_W;

  // ── SVG connector lines ─────────────────────────────────────────────────
  // For each match: one horizontal from card right → xMid (at cardCenterY)
  // For even/odd pairs: vertical bracket at xMid
  // Horizontal from xMid at nextRound center → nextRound left
  const lines: React.ReactElement[] = [];

  rounds.forEach((round, rIdx) => {
    const xRight = rIdx * TOTAL_W + RW;
    const xMid   = xRight + GAP / 2;
    const xLeft  = (rIdx + 1) * TOTAL_W;

    round.matches.forEach((_, mIdx) => {
      const cy = mcY(rIdx, mIdx);

      // Horizontal from this match right → xMid
      lines.push(
        <line key={`h-${rIdx}-${mIdx}`}
          x1={xRight} y1={cy} x2={xMid} y2={cy}
          stroke="#d1d5db" strokeWidth="1.5" />
      );

      if (mIdx % 2 === 0 && mIdx + 1 < round.matches.length) {
        const cyBottom = mcY(rIdx, mIdx + 1);
        const cyNext   = rIdx < numRounds - 1 ? mcY(rIdx + 1, mIdx / 2) : cy;

        // Vertical bracket
        lines.push(
          <line key={`v-${rIdx}-${mIdx}`}
            x1={xMid} y1={cy} x2={xMid} y2={cyBottom}
            stroke="#d1d5db" strokeWidth="1.5" />
        );

        // Horizontal to next round
        if (rIdx < numRounds - 1) {
          lines.push(
            <line key={`hn-${rIdx}-${mIdx}`}
              x1={xMid} y1={cyNext} x2={xLeft} y2={cyNext}
              stroke="#d1d5db" strokeWidth="1.5" />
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
    <line key="fn-h"  x1={xFinalR}   y1={finalCY}  x2={xFinalMid}  y2={finalCY}  stroke="#d1d5db" strokeWidth="1.5" />,
    <line key="fn-v"  x1={xFinalMid} y1={champCY}  x2={xFinalMid}  y2={juara2CY} stroke="#d1d5db" strokeWidth="1.5" />,
    <line key="fn-c"  x1={xFinalMid} y1={champCY}  x2={champLeft}  y2={champCY}  stroke="#d1d5db" strokeWidth="1.5" />,
    <line key="fn-j2" x1={xFinalMid} y1={juara2CY} x2={champLeft}  y2={juara2CY} stroke="#d1d5db" strokeWidth="1.5" />,
  );

  return (
    <div className="w-full bg-white shadow-lg border border-gray-300 rounded-lg overflow-hidden">
      <div className="p-6 overflow-x-auto">

        {/* Round Headers */}
        <div style={{ display: "flex", minWidth: totalW, marginBottom: 16 }}>
          {rounds.map((r, i) => (
            <div key={i} style={{ width: TOTAL_W, flexShrink: 0 }}>
              <h3
                className="text-center font-bold text-red-600 pb-2 border-b-2 border-red-200"
                style={{ marginRight: GAP }}
              >{r.title}</h3>
            </div>
          ))}
          <div style={{ width: RW, flexShrink: 0 }}>
            <h3 className="text-center font-bold text-red-600 pb-2 border-b-2 border-red-200">
              Champion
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
                  top: cardTop(rIdx, mIdx),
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
            <div className="h-full rounded-lg p-2 flex flex-col justify-center items-center text-center border-2 border-yellow-500 bg-gradient-to-b from-yellow-400 to-yellow-500 shadow-lg">
              <div className="text-xs font-bold tracking-widest text-yellow-900 uppercase">🏆 Juara 1</div>
              <div className="font-bold text-sm text-gray-900 truncate w-full text-center mt-0.5">
                {championName || "—"}
              </div>
              <div className="text-xs text-yellow-900 truncate w-full text-center">{championKontingen || ""}</div>
            </div>
          </div>

          {/* Juara 2 Box */}
          <div style={{ position: "absolute", top: juara2Top, left: champLeft, width: RW, height: CARD_H }}>
            <div className="h-full rounded-lg p-2 flex flex-col justify-center items-center text-center border-2 border-gray-400 bg-gradient-to-b from-gray-200 to-gray-300 shadow">
              <div className="text-xs font-bold tracking-widest text-gray-600 uppercase">🥈 Juara 2</div>
              <div className="font-bold text-sm text-gray-900 truncate w-full text-center mt-0.5">
                {juara2Name || "—"}
              </div>
              <div className="text-xs text-gray-600 truncate w-full text-center">{juara2Kontingen || ""}</div>
            </div>
          </div>
        </div>

        {/* Perebutan Juara 3 */}
        {juara3Match && (
          <div className="mt-12 pt-8 border-t-2 border-dashed border-gray-300">
            <div className="mb-4 flex items-center gap-3">
              <div className="h-0.5 flex-1 bg-orange-200" />
              <h3 className="font-bold text-orange-600 text-base">🥉 Perebutan Juara 3</h3>
              <div className="h-0.5 flex-1 bg-orange-200" />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: GAP }}>
              {/* Match card */}
              <div style={{ width: RW }}>
                <div className="border-2 border-orange-400 rounded-lg overflow-hidden shadow cursor-pointer hover:border-orange-500 transition-all"
                     onClick={() => setSelected(juara3Match)}>
                  <PRow p={juara3Match.participants[0]} isJuara3 />
                  <div className="h-px bg-orange-200" />
                  <PRow p={juara3Match.participants[1]} isJuara3 />
                </div>
              </div>
              {/* Arrow + Juara 3 winner */}
              <div className="flex items-center gap-3">
                <div className="text-gray-400">→</div>
                <div style={{ width: RW }}>
                  {(() => {
                    const winner = juara3Match.participants.find(p => p.isWinner);
                    const displayName = juara3Name || winner?.name || "—";
                    const displayKontingen = juara3Kontingen || winner?.kontingen || "";
                    return (
                      <div className="rounded-lg p-2 text-center border-2 border-orange-400 bg-gradient-to-b from-orange-100 to-orange-200 shadow">
                        <div className="text-xs font-bold tracking-widest text-orange-700 uppercase">🥉 Juara 3</div>
                        <div className="font-bold text-sm text-gray-900 truncate mt-0.5">
                          {displayName}
                        </div>
                        <div className="text-xs text-orange-700 truncate">{displayKontingen}</div>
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
      className="h-full border-2 border-red-300 rounded-lg overflow-hidden shadow-sm cursor-pointer hover:border-red-500 hover:shadow-md transition-all flex flex-col"
    >
      <PRow p={p1} />
      <div className="h-px bg-red-100" />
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
  const winBg     = isJuara3 ? "bg-orange-50" : "bg-red-50";
  const winText   = isJuara3 ? "text-orange-700" : "text-red-700";
  const scoreBg   = isJuara3 ? "bg-orange-100" : "bg-red-100";

  const soDetail  = p.details?.find(d => d.header === "SO");
  const hasSo     = Boolean(!isEmpty && soDetail && soDetail.value && soDetail.value !== "—" && soDetail.value.trim() !== "");

  return (
    <div
      className={`flex items-center flex-1 min-h-0 ${p.isWinner ? winBg : "bg-white"}`}
      style={{ height: ROW_H }}
    >
      {/* Label */}
      <div
        className={`text-[11px] font-mono font-bold text-center shrink-0 border-r border-gray-100 h-full flex items-center justify-center px-1 ${
          p.isWinner ? winText : "text-gray-500 bg-gray-50/50"
        }`}
        style={{ width: 48, minWidth: 48 }}
      >
        {p.label || ""}
      </div>

      {/* Name + Kontingen */}
      <div className="flex-1 px-2 min-w-0 flex flex-col justify-center">
        {isEmpty ? (
          <span className="text-gray-300 text-xs">—</span>
        ) : (
          <>
            <div className={`text-[11px] flex items-center gap-1 leading-tight truncate ${
              p.isWinner ? `font-bold ${winText}` : "font-medium text-gray-800"
            }`}>
              <span className="truncate">{p.name}</span>
              {p.evaluationTag && p.evaluationTag !== "-" && (
                <span className="shrink-0 inline-block bg-blue-100 text-blue-700 border border-blue-300 text-[8px] px-1 py-0.5 rounded leading-none font-bold">
                  🏷️ {p.evaluationTag}
                </span>
              )}
            </div>
            <div className="text-[10px] text-gray-400 truncate leading-tight">{p.kontingen || ""}</div>
          </>
        )}
      </div>

      {/* Shoot-Off Badge (Hanya jika terjadi SO) */}
      {hasSo && (
        <div className="shrink-0 px-1 flex items-center justify-center">
          <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
            p.isWinner
              ? isJuara3
                ? "bg-orange-200 border-orange-300 text-orange-800"
                : "bg-red-200 border-red-300 text-red-800"
              : "bg-gray-100 border-gray-300 text-gray-600"
          }`}>
            SO: {soDetail?.value}
          </span>
        </div>
      )}

      {/* Score */}
      <div
        className={`text-sm font-bold text-center shrink-0 h-full flex items-center justify-center border-l border-gray-100 ${
          p.isWinner ? `${winText} ${scoreBg}` : "text-gray-500 bg-gray-50"
        }`}
        style={{ width: 36 }}
      >
        {isEmpty ? "" : p.totalScore || "0"}
      </div>
    </div>
  );
}

// ─── Match Modal ─────────────────────────────────────────────────────────────
function MatchModal({ match, onClose }: { match: BracketMatch; onClose: () => void }) {
  const valid   = match.participants.filter(p => p.name && p.name !== "BYE");
  const headers = valid[0]?.details.map(d => d.header) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.95, opacity: 0, y: 20 }}
        transition={{ type: "spring", bounce: 0, duration: 0.3 }}
        className="bg-white rounded-xl shadow-2xl w-full max-w-4xl overflow-hidden"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-red-600 p-4 flex justify-between items-center text-white">
          <h2 className="text-lg font-bold">Detail Match</h2>
          <button onClick={onClose} className="p-1 hover:bg-red-700 rounded-full transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div className="p-6 overflow-x-auto">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr className="bg-gray-100">
                <th className="p-3 border border-gray-300 text-left font-bold text-gray-900 w-48">Peserta</th>
                {headers.map((h, i) => (
                  <th key={i}
                    className={`p-2 border border-gray-300 text-center font-semibold text-gray-900 ${
                      h.startsWith("R") || h === "SO" ? "bg-gray-200" : ""
                    }`}
                  >{h}</th>
                ))}
                <th className="p-3 border border-gray-300 text-center font-bold text-red-600">Total</th>
              </tr>
            </thead>
            <tbody>
              {valid.map((p, pIdx) => (
                <tr key={pIdx} className={p.isWinner ? "bg-red-50/70" : pIdx % 2 === 0 ? "bg-white" : "bg-gray-50"}>
                  <td className="p-3 border border-gray-300">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-gray-900">{p.name}</span>
                      {p.isWinner && (
                        <span className="text-[10px] font-bold uppercase tracking-wider bg-red-100 text-red-700 px-1.5 py-0.5 rounded border border-red-200">
                          Menang
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-600">{p.kontingen}</div>
                  </td>
                  {p.details.map((d, i) => (
                    <td key={i}
                      className={`p-2 border border-gray-300 text-center text-gray-900 ${
                        d.header.startsWith("R") || d.header === "SO" ? "font-bold bg-gray-100" : ""
                      }`}
                    >
                      {d.value === "" ? "—" : d.value}
                    </td>
                  ))}
                  <td className="p-3 border border-gray-300 text-center font-bold text-lg text-red-600 bg-red-50">
                    {p.totalScore || "0"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
}
