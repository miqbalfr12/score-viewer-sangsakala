import { NextResponse } from "next/server";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

// Cache menyimpan data + waktu kedaluwarsa
const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL_MS = 30 * 1000; // 30 detik cache segar

const categoryNameMap = new Map<string, string>(
  DEFAULT_CATEGORIES.map((c) => [c.slug, c.name])
);

export async function POST(request: Request) {
  try {
    const { participants, force } = await request.json();

    if (!participants || !Array.isArray(participants) || participants.length === 0) {
      return NextResponse.json({ success: false, message: "participants diperlukan" }, { status: 400 });
    }

    const cacheKey = participants.map((p: any) => p.id).sort().join(",");
    const now = Date.now();

    // Sajikan cache segar jika masih valid (skip jika force=true)
    if (!force) {
      const cached = cache.get(cacheKey);
      if (cached && cached.expiry > now) {
        return NextResponse.json({ success: true, data: cached.data, fromCache: true });
      }
    }

    // Bangun data skor per peserta berbasis PostgreSQL
    const result: Record<string, any[]> = {};
    for (const p of participants) {
      const scores: any[] = [];
      const kategoriList = Array.isArray(p.kategoriKeys) ? p.kategoriKeys : [];

      for (const key of kategoriList) {
        const cd = Array.isArray(p.categoriesDetail) ? p.categoriesDetail.find((c: any) => c.slug === key) : null;
        const fallbackGbt = cd?.gbt || p.gbtByCat?.[key] || "-";
        const catDefaultName = categoryNameMap.get(key) || key.toUpperCase();

        if (cd) {
          const numArrowsKual = cd.arrowKualifikasi || 9;
          const numRambahanKual = cd.rambahanKualifikasi || 6;
          const numArrowsElim = cd.arrowEliminasi || 6;
          const numRambahanElim = cd.rambahanEliminasi || 6;

          scores.push({
            kategoriKey: key,
            kategoriNama: cd.name || catDefaultName,
            gbt: fallbackGbt,
            kualifikasi: cd.kualifikasi || (fallbackGbt !== "-" ? {
              gelombang: fallbackGbt.split("-")[0] || "",
              bantalan: fallbackGbt.split("-").slice(1).join("-") || "",
              totalSkor: "0",
              rank: "-",
              rambahanData: Array.from({ length: numRambahanKual }, (_, i) => ({
                nomor: i + 1,
                arrows: Array(numArrowsKual).fill(""),
                totalRambahan: "0",
              })),
            } : null),
            eliminasi: cd.eliminasi || null,
            aduanMatches: [],
            showEliminasi: cd.showEliminasi || false,
            showAduan: cd.showAduan || false,
            isPending: !cd.hasDbScores,
            isOfficial: cd.isOfficial ?? true,
            arrowCount: numArrowsKual,
            arrowKualifikasi: numArrowsKual,
            rambahanKualifikasi: numRambahanKual,
            arrowEliminasi: numArrowsElim,
            rambahanEliminasi: numRambahanElim,
          });
        } else {
          scores.push({
            kategoriKey: key,
            kategoriNama: catDefaultName,
            gbt: fallbackGbt,
            kualifikasi: null,
            eliminasi: null,
            aduanMatches: [],
            showEliminasi: false,
            showAduan: false,
            isPending: true,
            isOfficial: true,
            arrowCount: 9,
            arrowKualifikasi: 9,
            rambahanKualifikasi: 6,
            arrowEliminasi: 6,
            rambahanEliminasi: 6,
          });
        }
      }
      result[p.id] = scores;
    }

    // Simpan ke cache
    cache.set(cacheKey, { data: result, expiry: now + CACHE_TTL_MS });

    return NextResponse.json({ success: true, data: result, fromCache: false, source: "database" });
  } catch (error: any) {
    console.error(`[collective-scores] ❌ Error tidak tertangani:`, error.message);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
