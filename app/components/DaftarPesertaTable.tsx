"use client";

import React, { useState, useMemo } from "react";
import { motion } from "framer-motion";

export interface PendaftarData {
  originalIndex: number;
  noUrut: string;
  nama: string;
  kontingen: string;
  sekolah: string;
  evaluationTag?: string | null;
  gelombang: string;
  bt: string; 
  gbt?: string;
}

interface Props {
  data: PendaftarData[];
}

export default function DaftarPesertaTable({ data }: Props) {
  const [sortConfig, setSortConfig] = useState<{
    key: keyof PendaftarData;
    direction: "asc" | "desc";
  } | null>(null);

  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set());

  const toggleRow = (index: number) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(index)) {
        newSet.delete(index);
      } else {
        newSet.add(index);
      }
      return newSet;
    });
  };

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key] || "";
        const bValue = b[sortConfig.key] || "";

        if (sortConfig.key === "noUrut" || sortConfig.key === "originalIndex") {
          const numA = parseInt(aValue.toString(), 10);
          const numB = parseInt(bValue.toString(), 10);
          const validA = isNaN(numA) ? 999999 : numA;
          const validB = isNaN(numB) ? 999999 : numB;
          if (validA < validB) return sortConfig.direction === "asc" ? -1 : 1;
          if (validA > validB) return sortConfig.direction === "asc" ? 1 : -1;
          return 0;
        }

        const strA = aValue.toString();
        const strB = bValue.toString();
        const cmp = strA.localeCompare(strB, undefined, { numeric: true, sensitivity: 'base' });
        return sortConfig.direction === "asc" ? cmp : -cmp;
      });
    }
    return sortableItems;
  }, [data, sortConfig]);

  const requestSort = (key: keyof PendaftarData) => {
    let direction: "asc" | "desc" = "asc";
    if (sortConfig && sortConfig.key === key && sortConfig.direction === "asc") {
      direction = "desc";
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key: keyof PendaftarData) => {
    if (!sortConfig || sortConfig.key !== key) return " ↕ ";
    return sortConfig.direction === "asc" ? " ↑ " : " ↓ ";
  };

  if (data.length === 0) {
    return (
      <div className="p-8 text-center text-slate-600 dark:text-white/50 font-mono text-sm bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-white/10 clip-chamfer-card">
        <span className="text-[#FF4655] mr-2">SYS_NOTICE //</span>
        Data Pendaftar belum tersedia atau sedang dimuat.
      </div>
    );
  }

  const headerClass =
    "p-3 text-center border-y border-slate-200 dark:border-white/10 font-mono text-xs uppercase tracking-wider text-slate-700 dark:text-white/70 cursor-pointer hover:bg-slate-200/50 dark:hover:bg-white/5 hover:text-[#FF4655] transition-colors select-none";

  return (
    <div className="overflow-x-auto overflow-y-hidden [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden bg-white dark:bg-[#0E131B] border border-slate-200 dark:border-white/10 relative">
      {/* Decorative tactical accent line */}
      <div className="h-[2px] w-full bg-gradient-to-r from-[#FF4655] via-transparent to-transparent opacity-60" />

      <table className="min-w-full border-collapse">
        <thead className="bg-slate-100 dark:bg-[#0B0E14] text-slate-900 dark:text-white">
          <tr>
            <th className={headerClass} onClick={() => requestSort("noUrut")}>
              No <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("noUrut")}</span>
            </th>
            <th className={`${headerClass} text-left pl-4`} onClick={() => requestSort("nama")}>
              Nama Peserta <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("nama")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell text-left`} onClick={() => requestSort("kontingen")}>
              Kontingen <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("kontingen")}</span>
            </th>
            <th className={`${headerClass} hidden lg:table-cell text-left`} onClick={() => requestSort("sekolah")}>
              Sekolah <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("sekolah")}</span>
            </th>
            <th className={`${headerClass} md:hidden`} onClick={() => requestSort("bt")}>
              G-BT <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("bt")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("gelombang")}>
              Gel <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("gelombang")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("bt")}>
              Bantalan <span className="text-[#FF4655] text-xs ml-1">{getSortIcon("bt")}</span>
            </th>
            <th className="p-3 text-center border-y border-slate-200 dark:border-white/10 w-8 md:hidden text-slate-400 dark:text-white/40 font-mono text-xs"></th>
          </tr>
        </thead>
        {sortedData.map((peserta, idx) => {
          const isExpanded = expandedRows.has(peserta.originalIndex);
          return (
            <motion.tbody
              layout
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 30 }}
              key={peserta.originalIndex}
              className="text-slate-800 dark:text-white/80 text-sm md:text-base"
            >
              <tr
                onClick={() => toggleRow(peserta.originalIndex)}
                className={`cursor-pointer transition-colors border-b border-slate-200 dark:border-white/5 ${
                  idx % 2 === 0 ? "bg-white dark:bg-[#0E131B]" : "bg-slate-50 dark:bg-[#0B0E14]"
                } hover:bg-slate-100 dark:hover:bg-white/[0.04] group md:cursor-default`}
              >
                <td className="p-3 whitespace-nowrap text-center font-mono text-xs text-slate-500 dark:text-white/50">
                  {peserta.noUrut || "-"}
                </td>
                <td className="p-3 whitespace-nowrap text-sm md:text-base pl-4">
                  <div className="font-bold text-slate-900 dark:text-[#ECE8E1] tracking-wide group-hover:text-[#FF4655] transition-colors">
                    {peserta.nama || "-"}
                  </div>
                  {peserta.evaluationTag && peserta.evaluationTag !== "-" && (
                    <div className="mt-0.5">
                      <span className="inline-block bg-blue-950/60 text-blue-400 border border-blue-500/30 text-[10px] px-1.5 py-0.5 rounded font-mono font-semibold">
                        🏷️ {peserta.evaluationTag}
                      </span>
                    </div>
                  )}
                </td>
                <td className="p-3 whitespace-nowrap hidden md:table-cell text-sm text-slate-600 dark:text-white/70">
                  {peserta.kontingen || "-"}
                </td>
                <td className="p-3 whitespace-nowrap hidden lg:table-cell text-sm text-slate-500 dark:text-white/50">
                  {peserta.sekolah || "-"}
                </td>
                {/* G-BT (Mobile) */}
                <td className="p-3 whitespace-nowrap text-center font-mono text-xs text-[#FF4655] font-semibold md:hidden">
                  {peserta.gbt && peserta.gbt !== "-"
                    ? peserta.gbt
                    : (peserta.bt && peserta.bt.includes("-")
                      ? peserta.bt
                      : (peserta.gelombang && peserta.bt && peserta.gelombang !== "-" && peserta.bt !== "-"
                        ? `${peserta.gelombang}-${peserta.bt}`
                        : (peserta.bt && peserta.bt !== "-" ? peserta.bt : (peserta.gelombang || "-"))))}
                </td>
                <td className="p-3 whitespace-nowrap text-center font-mono text-sm text-slate-700 dark:text-white/70 hidden md:table-cell">
                  {peserta.gelombang || "-"}
                </td>
                <td className="p-3 whitespace-nowrap text-center font-mono font-bold text-sm text-[#FF4655] hidden md:table-cell">
                  {peserta.bt && peserta.bt.includes("-")
                    ? peserta.bt.split("-").slice(1).join("-")
                    : (peserta.bt || "-")}
                </td>
                {/* Icon Expand (hanya mobile) */}
                <td className="p-3 text-center text-slate-400 dark:text-white/40 group-hover:text-[#FF4655] transition-colors w-8 md:hidden">
                 <svg className={`w-4 h-4 mx-auto transform transition-transform ${isExpanded ? 'rotate-180 text-[#FF4655]' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                 </svg>
                </td>
              </tr>

              {/* EXPANDED ROW (Sub-Table) DENGAN ANIMASI GRID */}
              <tr className="bg-slate-100 dark:bg-[#080B10] border-b border-slate-200 dark:border-white/10 md:hidden">
                <td colSpan={5} className="p-0 border-0">
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="p-4 flex flex-col gap-2.5 font-mono text-xs border-t border-slate-200 dark:border-white/5">
                        <div className="flex justify-between items-center py-0.5 border-b border-slate-200 dark:border-white/5">
                          <span className="text-slate-500 dark:text-white/40">KONTINGEN:</span>
                          <span className="text-slate-800 dark:text-[#ECE8E1] font-semibold">{peserta.kontingen || "-"}</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5 border-b border-slate-200 dark:border-white/5">
                          <span className="text-slate-500 dark:text-white/40">SEKOLAH:</span>
                          <span className="text-slate-600 dark:text-white/70">{peserta.sekolah || "-"}</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5 border-b border-slate-200 dark:border-white/5">
                          <span className="text-slate-500 dark:text-white/40">GELOMBANG:</span>
                          <span className="text-slate-700 dark:text-white/80">{peserta.gelombang || "-"}</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5 border-b border-slate-200 dark:border-white/5">
                          <span className="text-slate-500 dark:text-white/40">BANTALAN:</span>
                          <span className="text-[#FF4655] font-bold">{peserta.bt && peserta.bt.includes("-") ? peserta.bt.split("-").slice(1).join("-") : (peserta.bt || "-")}</span>
                        </div>
                        <div className="flex justify-between items-center py-0.5">
                          <span className="text-slate-500 dark:text-white/40">KODE G-BT:</span>
                          <span className="text-amber-500 dark:text-amber-400 font-bold">{peserta.gbt && peserta.gbt !== "-" ? peserta.gbt : (peserta.bt && peserta.bt.includes("-") ? peserta.bt : (peserta.gelombang && peserta.bt ? `${peserta.gelombang}-${peserta.bt}` : "-"))}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </td>
              </tr>
            </motion.tbody>
          );
        })}
      </table>
    </div>
  );
}
