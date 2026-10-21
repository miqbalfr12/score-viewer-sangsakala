"use client";

import React from "react";
import { formatKategori } from "@/lib/format";
import { QueueItem, ParticipantSearchResult } from "./types";

interface ParticipantQueueSidebarProps {
  queue: QueueItem[];
  loading: boolean;
  selectedItem: QueueItem | null;
  activeLocks: Record<string, string>;
  participantSearchInput: string;
  participantSearchResults: ParticipantSearchResult[];
  onSearchParticipantChange: (val: string) => void;
  onClearSearch: () => void;
  onSelectDirectParticipant: (p: ParticipantSearchResult) => void;
  onSelectItem: (item: QueueItem) => void;
  onRefreshQueue: () => void;
  onLoadHistory: () => void;
  getQueueItemKey: (item: any) => string;
}

export function ParticipantQueueSidebar({
  queue,
  loading,
  selectedItem,
  activeLocks,
  participantSearchInput,
  participantSearchResults,
  onSearchParticipantChange,
  onClearSearch,
  onSelectDirectParticipant,
  onSelectItem,
  onRefreshQueue,
  onLoadHistory,
  getQueueItemKey,
}: ParticipantQueueSidebarProps) {
  const currentPanitia = typeof window !== "undefined" ? sessionStorage.getItem("panitia_nama") : null;

  return (
    <div className="w-full md:w-1/3 lg:w-1/4 bg-gray-800 border-r border-gray-700 flex flex-col h-screen">
      <div className="p-3 bg-gray-900 flex justify-between items-center border-b border-gray-700">
        <h1 className="font-bold text-white text-base">Antrean Skor</h1>
        <div className="flex gap-1.5">
          <button
            onClick={onLoadHistory}
            className="text-xs bg-blue-600 px-2 py-1 rounded hover:bg-blue-700 text-white font-semibold transition-colors">
            History
          </button>
          <button
            onClick={onRefreshQueue}
            className="text-xs bg-gray-700 px-2 py-1 rounded hover:bg-gray-600 text-gray-300 transition-colors">
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Pencarian Peserta Langsung (Mode Koreksi Mandiri Tanpa Antrean) */}
      <div className="p-2.5 bg-gray-950 border-b border-gray-700">
        <div className="relative">
          <input
            type="text"
            placeholder="🔍 Cari Peserta (Koreksi)..."
            value={participantSearchInput}
            onChange={(e) => onSearchParticipantChange(e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
          {participantSearchInput && (
            <button
              onClick={onClearSearch}
              className="absolute right-2.5 top-1.5 text-gray-400 hover:text-white text-xs">
              ✕
            </button>
          )}
        </div>

        {/* Hasil Pencarian Pop-up */}
        {participantSearchResults.length > 0 && (
          <div className="mt-2 bg-gray-900 border border-blue-500/60 rounded-lg max-h-48 overflow-y-auto divide-y divide-gray-800 shadow-2xl z-30 relative">
            {participantSearchResults.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectDirectParticipant(p)}
                className="w-full text-left p-2 hover:bg-blue-950/40 transition-colors flex justify-between items-center text-xs">
                <div>
                  <span className="font-bold text-white block">{p.name}</span>
                  <span className="text-[10px] text-gray-400 font-mono">
                    {p.uniqueId} • {p.kontingen}
                  </span>
                </div>
                <span className="text-[10px] bg-blue-900/60 text-blue-300 font-semibold px-1.5 py-0.5 rounded border border-blue-700/50">
                  {formatKategori(p.kategoriSlug)}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Daftar Antrean Foto Lapangan */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {loading && <p className="text-center p-4 text-gray-500 text-xs">Memuat antrean...</p>}
        {!loading && queue.length === 0 && (
          <p className="text-center p-4 text-gray-500 text-xs">Tidak ada antrean pending.</p>
        )}
        {queue.map((item, idx) => {
          const qId = getQueueItemKey(item);
          const isLocked = activeLocks[qId] && activeLocks[qId] !== currentPanitia;
          const isSelected = getQueueItemKey(selectedItem) === qId;
          const runnerNameLower = (item["Runner"] || "").toLowerCase();
          const isRunnerAdmin =
            item["IsRunnerAdmin"] ||
            item.isRunnerAdmin ||
            runnerNameLower.includes("admin") ||
            runnerNameLower.includes("koreksi");

          const rawTahap = item["Tahapan"] || "";
          const isAduan = rawTahap.toUpperCase().includes("ADUAN");
          const isElim = rawTahap.toUpperCase().includes("ELIM");
          let tahapLabel = "KUALIFIKASI";
          if (isAduan) {
            const matchRound = rawTahap.match(/aduan\s*-\s*([^-|]+)/i);
            tahapLabel = matchRound && matchRound[1] ? `ADUAN (${matchRound[1].trim()})` : "ADUAN";
          } else if (isElim) {
            tahapLabel = "ELIMINASI";
          }

          const isCheckAll =
            item.targetRambahan === "ALL" ||
            item["TargetRambahan"] === "ALL" ||
            rawTahap.toLowerCase().includes("cek semua") ||
            rawTahap.toLowerCase().includes("periksa semua");
          const matchR = rawTahap.match(/rambahan\s*(\d+)/i) || rawTahap.match(/R(\d+)/i);
          const targetR = isCheckAll ? "ALL" : (item.targetRambahan || (matchR ? matchR[1] : null));

          return (
            <div
              key={qId || idx}
              onClick={() => onSelectItem(item)}
              className={`p-3 rounded-lg border transition-all relative ${
                isRunnerAdmin
                  ? isSelected
                    ? "border-amber-400 bg-amber-950/80 ring-2 ring-amber-400/50 shadow-lg shadow-amber-950/50 cursor-pointer"
                    : "border-amber-500/80 bg-gradient-to-r from-amber-950/70 via-yellow-950/40 to-slate-900 shadow-md cursor-pointer hover:border-amber-400"
                  : isLocked
                  ? "border-red-900/50 bg-red-950/20 cursor-not-allowed opacity-60"
                  : isSelected
                  ? "border-blue-500 bg-blue-900/40 cursor-pointer"
                  : "border-gray-700 hover:bg-gray-700/50 cursor-pointer"
              }`}>
              {isRunnerAdmin && (
                <div className="absolute -top-2 -left-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 text-[10px] font-black px-2 py-0.5 rounded-full shadow-md border border-yellow-200 flex items-center gap-1 z-10 animate-bounce">
                  <span>📢 {targetR === "ALL" ? "REVISI FULL SCORECARD" : "KOREKSI RUNNER ADMIN"}</span>
                  {targetR && targetR !== "ALL" && <span>(R{targetR})</span>}
                </div>
              )}

              {isLocked && (
                <div className="absolute top-0 right-0 bg-red-900 text-red-200 text-[10px] font-bold px-2 py-1 rounded-bl-lg rounded-tr-lg flex items-center gap-1">
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8V7a4 4 0 00-8 0v4h8z"></path>
                  </svg>
                  {activeLocks[qId]}
                </div>
              )}

              <div className="flex justify-between items-start mt-1">
                <strong className={isRunnerAdmin ? "text-amber-200 font-extrabold" : "text-gray-100"}>
                  {item["Nama Peserta"] || item["ID Peserta"]}{" "}
                  <span className={isRunnerAdmin ? "text-xs text-amber-400/80" : "text-xs text-gray-400"}>
                    ({item["ID Peserta"]})
                  </span>
                </strong>
                <span className="text-xs text-gray-500">{item["Timestamp"]}</span>
              </div>
              <p className="text-xs text-gray-400">{formatKategori(item["Kategori"])}</p>

              <div className="flex justify-between items-center text-xs mt-1">
                <span
                  className={
                    isRunnerAdmin
                      ? "text-amber-300 font-bold flex items-center gap-1"
                      : isAduan
                      ? "text-purple-400 font-bold flex items-center gap-1"
                      : isElim
                      ? "text-amber-400 font-semibold"
                      : "text-blue-400 font-semibold"
                  }>
                  {tahapLabel}
                  {isRunnerAdmin && targetR && (
                    <span className="text-[10px] bg-amber-400 text-slate-950 px-1 py-0.2 rounded font-black">
                      Target R{targetR}
                    </span>
                  )}
                </span>
                {(item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)) && (
                  <span
                    className={
                      isRunnerAdmin
                        ? "bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded text-[10px] font-black border border-yellow-300"
                        : "bg-blue-900/50 text-blue-300 px-1.5 py-0.5 rounded text-[10px] font-bold border border-blue-800/50"
                    }>
                    {item["Arrow"] || String(item["Tahapan"] || "").match(/\|(\d+)/)?.[1]} Panah
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
