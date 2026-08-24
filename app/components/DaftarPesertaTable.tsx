"use client";

import React, { useState, useMemo } from "react";

export interface PendaftarData {
  originalIndex: number;
  noUrut: string;
  nama: string;
  kontingen: string;
  sekolah: string;
  gelombang: string;
  bt: string; 
}

interface Props {
  data: PendaftarData[];
}

export default function DaftarPesertaTable({ data }: Props) {
  const [sortConfig, setSortConfig] = useState<{
    key: keyof PendaftarData;
    direction: "asc" | "desc";
  } | null>(null);

  const sortedData = useMemo(() => {
    let sortableItems = [...data];
    if (sortConfig !== null) {
      sortableItems.sort((a, b) => {
        const aValue = a[sortConfig.key] || "";
        const bValue = b[sortConfig.key] || "";

        if (sortConfig.key === "noUrut" || sortConfig.key === "originalIndex") {
          const numA = parseInt(aValue.toString(), 10);
          const numB = parseInt(bValue.toString(), 10);
          const validA = isNaN(numA) ? -9999 : numA;
          const validB = isNaN(numB) ? -9999 : numB;
          if (validA < validB) return sortConfig.direction === "asc" ? -1 : 1;
          if (validA > validB) return sortConfig.direction === "asc" ? 1 : -1;
          return 0;
        }

        const strA = aValue.toString().toLowerCase();
        const strB = bValue.toString().toLowerCase();
        if (strA < strB) return sortConfig.direction === "asc" ? -1 : 1;
        if (strA > strB) return sortConfig.direction === "asc" ? 1 : -1;
        return 0;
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
              No. Urut <span className="text-red-300 text-xs ml-2">{getSortIcon("noUrut")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("nama")}>
              Nama Peserta <span className="text-red-300 text-xs ml-2">{getSortIcon("nama")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("kontingen")}>
              Asal Kontingen <span className="text-red-300 text-xs ml-2">{getSortIcon("kontingen")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("sekolah")}>
              Asal Sekolah (Pelajar){" "}
              <span className="text-red-300 text-xs ml-2">{getSortIcon("sekolah")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("gelombang")}>
              Gelombang <span className="text-red-300 text-xs ml-2">{getSortIcon("gelombang")}</span>
            </th>
            <th className={headerClass} onClick={() => requestSort("bt")}>
              B-T <span className="text-red-300 text-xs ml-2">{getSortIcon("bt")}</span>
            </th>
          </tr>
        </thead>
        <tbody className="text-gray-800 text-sm md:text-base">
          {sortedData.map((peserta, idx) => (
            <tr
              key={peserta.originalIndex}
              className={`transition-colors ${
                idx % 2 === 0 ? "bg-white" : "bg-red-50"
              } hover:bg-red-100`}
            >
              <td className="p-3 border border-gray-300 whitespace-nowrap text-center">
                {peserta.noUrut || "-"}
              </td>
              <td className="p-3 border border-gray-300 whitespace-nowrap font-semibold">
                {peserta.nama || "-"}
              </td>
              <td className="p-3 border border-gray-300 whitespace-nowrap">
                {peserta.kontingen || "-"}
              </td>
              <td className="p-3 border border-gray-300 whitespace-nowrap">
                {peserta.sekolah || "-"}
              </td>
              <td className="p-3 border border-gray-300 whitespace-nowrap text-center">
                {peserta.gelombang || "-"}
              </td>
              <td className="p-3 border border-gray-300 whitespace-nowrap text-center font-bold text-red-700">
                {peserta.bt || "-"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
