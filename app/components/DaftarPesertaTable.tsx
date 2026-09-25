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
      <div className="p-8 text-center text-gray-500 font-medium bg-white shadow-lg border border-gray-300 rounded-lg">
        Data Pendaftar belum tersedia atau sedang dimuat.
      </div>
    );
  }

  const headerClass =
    "p-3 text-center border border-red-700 font-bold whitespace-nowrap cursor-pointer hover:bg-red-700 transition-colors select-none";

  return (
    <div className="overflow-x-auto bg-white shadow-lg border border-gray-300 rounded-lg">
      <table className="min-w-full border-collapse">
        <thead className="bg-red-600 text-white">
          <tr>
            <th className={headerClass} onClick={() => requestSort("noUrut")}>
              No <span className="text-red-300 text-xs ml-1">{getSortIcon("noUrut")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("nama")}>
              Nama Peserta <span className="text-red-300 text-xs ml-1">{getSortIcon("nama")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("kontingen")}>
              Kontingen <span className="text-red-300 text-xs ml-1">{getSortIcon("kontingen")}</span>
            </th>
            <th className={`${headerClass} hidden lg:table-cell`} onClick={() => requestSort("sekolah")}>
              Sekolah <span className="text-red-300 text-xs ml-1">{getSortIcon("sekolah")}</span>
            </th>
            <th className={`${headerClass} md:hidden`} onClick={() => requestSort("bt")}>
              G-BT <span className="text-red-300 text-xs ml-1">{getSortIcon("bt")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("gelombang")}>
              Gel <span className="text-red-300 text-xs ml-1">{getSortIcon("gelombang")}</span>
            </th>
            <th className={`${headerClass} hidden md:table-cell`} onClick={() => requestSort("bt")}>
              Bantalan <span className="text-red-300 text-xs ml-1">{getSortIcon("bt")}</span>
            </th>
            <th className="p-3 text-center border border-red-700 w-8 md:hidden"></th>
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
              className="text-gray-800 text-sm md:text-base"
            >
              <tr
                onClick={() => toggleRow(peserta.originalIndex)}
                className={`cursor-pointer transition-colors ${
                  idx % 2 === 0 ? "bg-white" : "bg-red-50"
                } hover:bg-red-100 group md:cursor-default`}
              >
                <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-medium">
                  {peserta.noUrut || "-"}
                </td>
                <td className="p-3 border border-gray-300 whitespace-nowrap text-sm md:text-base">
                  <div className="font-bold">{peserta.nama || "-"}</div>
                  {peserta.evaluationTag && peserta.evaluationTag !== "-" && (
                    <div className="mt-0.5">
                      <span className="inline-block bg-blue-900/10 text-blue-700 border border-blue-500/30 text-[10px] px-1.5 py-0.5 rounded font-bold">
                        🏷️ {peserta.evaluationTag}
                      </span>
                    </div>
                  )}
                </td>
                <td className="p-3 border border-gray-300 whitespace-nowrap hidden md:table-cell">
                  {peserta.kontingen || "-"}
                </td>
                <td className="p-3 border border-gray-300 whitespace-nowrap hidden lg:table-cell">
                  {peserta.sekolah || "-"}
                </td>
                {/* G-BT (Mobile) */}
                <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-mono text-xs md:hidden">
                  {peserta.gbt && peserta.gbt !== "-"
                    ? peserta.gbt
                    : (peserta.bt && peserta.bt.includes("-")
                      ? peserta.bt
                      : (peserta.gelombang && peserta.bt && peserta.gelombang !== "-" && peserta.bt !== "-"
                        ? `${peserta.gelombang}-${peserta.bt}`
                        : (peserta.bt && peserta.bt !== "-" ? peserta.bt : (peserta.gelombang || "-"))))}
                </td>
                <td className="p-3 border border-gray-300 whitespace-nowrap text-center hidden md:table-cell">
                  {peserta.gelombang || "-"}
                </td>
                <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-bold hidden md:table-cell">
                  {peserta.bt && peserta.bt.includes("-")
                    ? peserta.bt.split("-").slice(1).join("-")
                    : (peserta.bt || "-")}
                </td>
                {/* Icon Expand (hanya mobile) */}
                <td className="p-3 border border-gray-300 text-center text-gray-400 group-hover:text-red-600 transition-colors w-8 md:hidden">
                 <svg className={`w-5 h-5 mx-auto transform transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                   <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
                 </svg>
                </td>
              </tr>

              {/* EXPANDED ROW (Sub-Table) DENGAN ANIMASI GRID */}
              <tr className="bg-gray-100 shadow-inner md:hidden">
                <td colSpan={5} className="p-0 border-0">
                  <div
                    className={`grid transition-all duration-300 ease-in-out ${
                      isExpanded
                        ? "grid-rows-[1fr] opacity-100"
                        : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div className="p-4 flex flex-col gap-2 border-b border-gray-300">
                        <div><span className="font-semibold text-gray-500">Asal Kontingen:</span> {peserta.kontingen || "-"}</div>
                        <div><span className="font-semibold text-gray-500">Asal Sekolah:</span> {peserta.sekolah || "-"}</div>
                        <div><span className="font-semibold text-gray-500">Gelombang:</span> {peserta.gelombang || "-"}</div>
                        <div><span className="font-semibold text-gray-500">Bantalan:</span> {peserta.bt && peserta.bt.includes("-") ? peserta.bt.split("-").slice(1).join("-") : (peserta.bt || "-")}</div>
                        <div><span className="font-semibold text-gray-500">G-BT:</span> {peserta.gbt && peserta.gbt !== "-" ? peserta.gbt : (peserta.bt && peserta.bt.includes("-") ? peserta.bt : (peserta.gelombang && peserta.bt ? `${peserta.gelombang}-${peserta.bt}` : "-"))}</div>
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
