"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { KUMPULAN_SHEET } from "@/lib/constants";

function getCategoryOrderRank(val: string): number {
  const s = val.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (s.includes("u9pa") || (s.includes("u9") && (s.includes("putra") || s.includes("pa")))) return 1;
  if (s.includes("u9pi") || (s.includes("u9") && (s.includes("putri") || s.includes("pi")))) return 2;
  if (s.includes("u12pa") || (s.includes("u12") && (s.includes("putra") || s.includes("pa")))) return 3;
  if (s.includes("u12pi") || (s.includes("u12") && (s.includes("putri") || s.includes("pi")))) return 4;
  if (s.includes("u15pa") || (s.includes("u15") && (s.includes("putra") || s.includes("pa")))) return 5;
  if (s.includes("u15pi") || (s.includes("u15") && (s.includes("putri") || s.includes("pi")))) return 6;
  if (
    s.includes("dewasapa") ||
    s.includes("dwspa") ||
    ((s.includes("dewasa") || s.includes("dws")) && (s.includes("putra") || s.includes("pa")))
  )
    return 7;
  if (
    s.includes("dewasapi") ||
    s.includes("dwspi") ||
    ((s.includes("dewasa") || s.includes("dws")) && (s.includes("putri") || s.includes("pi")))
  )
    return 8;
  return 50;
}

export default function CategorySwitcher({
  activeKategori,
  activeTab,
  categories,
}: {
  activeKategori: string;
  activeTab: string;
  categories?: Array<{ slug: string; name: string }>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const handleCategoryChange = (kunci: string) => {
    if (kunci === activeKategori) return; // do nothing if same
    startTransition(() => {
      router.push(`/?kategori=${kunci}`, { scroll: false });
    });
  };

  const rawList = categories && categories.length > 0
    ? categories.map((c) => ({ key: c.slug, nama: c.name }))
    : Object.entries(KUMPULAN_SHEET).map(([kunci, info]) => ({ key: kunci, nama: info.nama }));

  const list = [...rawList].sort((a, b) => {
    const rankA = getCategoryOrderRank(a.key + " " + a.nama);
    const rankB = getCategoryOrderRank(b.key + " " + b.nama);
    if (rankA !== rankB) return rankA - rankB;
    return a.nama.localeCompare(b.nama);
  });

  return (
    <div className="flex flex-wrap gap-2 justify-center bg-white p-4 rounded-t-lg shadow-sm border border-gray-200 border-b-0 relative">
      {/* Loading Overlay */}
      {isPending && (
        <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] flex items-center justify-center rounded-t-lg z-10">
          <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-full shadow-lg border border-red-100 text-red-600 font-bold text-sm">
            <div className="w-5 h-5 border-4 border-red-600 border-t-transparent rounded-full animate-spin"></div>
            Memuat Kategori...
          </div>
        </div>
      )}
      
      {list.map((info) => {
        const isActive = activeKategori === info.key;
        return (
          <button
            key={info.key}
            onClick={() => handleCategoryChange(info.key)}
            className={`px-4 py-2 rounded-md font-semibold transition-colors text-sm ${
              isActive
                ? "bg-red-600 text-white shadow-md"
                : "bg-gray-100 text-gray-700 hover:bg-red-100 hover:text-red-700"
            }`}
          >
            {info.nama}
          </button>
        );
      })}
    </div>
  );
}
