"use client";

import React, { useTransition } from "react";
import { useRouter } from "next/navigation";
import { KUMPULAN_SHEET } from "@/lib/constants";

function getCategoryOrderRank(val: string): number {
  const s = val.toLowerCase().replace(/[^a-z0-9]/g, "");
  const isPutra = s.includes("pa") || s.includes("putra");
  const isPutri = s.includes("pi") || s.includes("putri");

  // 1. U9 Putra
  if (s.includes("u9") && isPutra) return 1;
  // 2. U9 Putri
  if (s.includes("u9") && isPutri) return 2;

  // 3. U12 Putra
  if (s.includes("u12") && isPutra) return 3;
  // 4. U12 Putri
  if (s.includes("u12") && isPutri) return 4;

  // 5. U15 Putra
  if (s.includes("u15") && isPutra) return 5;
  // 6. U15 Putri
  if (s.includes("u15") && isPutri) return 6;

  // 7. U18 Putra
  if (s.includes("u18") && isPutra) return 7;
  // 8. U18 Putri
  if (s.includes("u18") && isPutri) return 8;

  // 9. Dewasa Putra (Bukan Jemparing)
  if (!s.includes("jemparing") && (s.includes("dewasa") || s.includes("dws")) && isPutra) return 9;
  // 10. Dewasa Putri (Bukan Jemparing)
  if (!s.includes("jemparing") && (s.includes("dewasa") || s.includes("dws")) && isPutri) return 10;

  // 11. Dewasa Jemparing Putra
  if (s.includes("jemparing") && isPutra) return 11;
  // 12. Dewasa Jemparing Putri
  if (s.includes("jemparing") && isPutri) return 12;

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
