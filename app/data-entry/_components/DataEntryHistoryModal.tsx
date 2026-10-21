"use client";

import React, { useState } from "react";
import { HistoryItem } from "./types";

interface DataEntryHistoryModalProps {
  showHistory: boolean;
  onClose: () => void;
  historyData: HistoryItem[];
  isHistoryLoading: boolean;
}

export function DataEntryHistoryModal({
  showHistory,
  onClose,
  historyData,
  isHistoryLoading,
}: DataEntryHistoryModalProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [expandedHistory, setExpandedHistory] = useState<Set<number>>(new Set());

  const toggleHistory = (idx: number) => {
    const next = new Set(expandedHistory);
    if (next.has(idx)) next.delete(idx);
    else next.add(idx);
    setExpandedHistory(next);
  };

  if (!showHistory) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4">
      <div className="bg-gray-800 w-full max-w-2xl rounded-xl border border-gray-700 flex flex-col max-h-[80vh]">
        <div className="p-4 border-b border-gray-700">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-white font-bold text-lg">History Input Skor</h2>
            <button onClick={onClose} className="text-gray-400 hover:text-white">
              ✕
            </button>
          </div>
          <input
            type="text"
            placeholder="Cari berdasarkan Nama atau ID Peserta..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <div className="p-4 overflow-y-auto flex-1">
          {isHistoryLoading ? (
            <div className="text-center text-gray-500 py-8 animate-pulse">Memuat data history...</div>
          ) : historyData.length === 0 ? (
            <div className="text-center text-gray-500 py-8">Belum ada history scan.</div>
          ) : (
            <div className="space-y-3">
              {historyData
                .filter((item) => {
                  if (!searchQuery) return true;
                  const q = searchQuery.toLowerCase();
                  return (
                    (item["Nama Peserta"] || "").toLowerCase().includes(q) ||
                    (item["ID Peserta"] || "").toLowerCase().includes(q)
                  );
                })
                .map((item, idx) => (
                  <div key={idx} className="bg-gray-900/50 p-3 rounded-lg border border-gray-700 text-sm">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <span className="font-bold text-white block">{item["Nama Peserta"] || "-"}</span>
                        <span className="text-gray-400 text-xs font-mono">{item["ID Peserta"] || "-"}</span>
                      </div>
                      <div className="text-right text-xs">
                        <span className="text-blue-400 font-bold block">{item["Tahapan"]}</span>
                        <span className="text-gray-500">{item["Timestamp"]}</span>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-2 pt-2 border-t border-gray-700/50 text-xs">
                      <div className="flex gap-2 flex-wrap">
                        <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                          🏃‍♂️ Runner: {item["Runner"] || "-"}
                        </span>
                        <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                          💻 DE: {item["Data-Entry"] || "-"}
                        </span>
                        <span className="bg-gray-800 text-gray-300 px-2 py-1 rounded border border-gray-700">
                          {item["Kategori"] || "-"}
                        </span>
                      </div>
                      {item["URL Foto"] && (
                        <button
                          onClick={() => toggleHistory(idx)}
                          className="text-blue-400 font-medium hover:underline">
                          {expandedHistory.has(idx) ? "Tutup Detail" : "Detail"}
                        </button>
                      )}
                    </div>

                    {expandedHistory.has(idx) && (
                      <div className="mt-4 flex flex-col gap-4">
                        {item["URL Foto"] && (
                          <div className="border border-gray-700 rounded-lg overflow-hidden bg-black/50 aspect-[3/4] w-full max-w-sm mx-auto flex items-center justify-center">
                            <img
                              src={item["URL Foto"]}
                              alt="Foto Scorecard"
                              className="w-full h-full object-contain"
                            />
                          </div>
                        )}

                        <div className="bg-gray-800 rounded-lg p-3 border border-gray-700">
                          <h4 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2">
                            Hasil Input Data Entry
                          </h4>
                          {item["Status"] === "DONE" ? (
                            <div className="flex flex-col gap-3">
                              {item["Skor"] && (
                                <div className="bg-gray-900 rounded p-2 text-center border border-gray-700/50">
                                  <p className="text-gray-500 text-[10px] uppercase mb-1">Skor Anak Panah</p>
                                  <div className="flex gap-2 justify-center flex-wrap">
                                    {item["Skor"].split(",").map((s: string, i: number) => (
                                      <div key={i} className="flex flex-col items-center">
                                        <span className="text-[9px] text-gray-500">A{i + 1}</span>
                                        <span className="bg-gray-800 border border-gray-700 px-2 py-1 rounded text-white font-bold text-sm min-w-[30px]">
                                          {s.trim()}
                                        </span>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                                <div className="bg-gray-900 rounded p-2">
                                  <p className="text-gray-500 text-[10px] uppercase">Jml 5</p>
                                  <p className="text-white font-bold">{item["Jml 5"] || "-"}</p>
                                </div>
                                <div className="bg-gray-900 rounded p-2">
                                  <p className="text-gray-500 text-[10px] uppercase">Jml 6</p>
                                  <p className="text-white font-bold">{item["Jml 6"] || "-"}</p>
                                </div>
                                <div className="bg-gray-900 rounded p-2">
                                  <p className="text-gray-500 text-[10px] uppercase">Jml X/+</p>
                                  <p className="text-white font-bold">{item["Jml +"] || "-"}</p>
                                </div>
                                <div className="bg-blue-900/30 rounded p-2 border border-blue-800/50">
                                  <p className="text-blue-400 text-[10px] uppercase">Total</p>
                                  <p className="text-blue-400 font-bold">{item["Total Rambahan"] || "-"}</p>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="text-center text-gray-500 py-2 italic text-xs">
                              Belum diinput oleh tim Data Entry
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
