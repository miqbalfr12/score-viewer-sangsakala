import { NextResponse } from "next/server";
import { DEFAULT_CATEGORIES } from "@/lib/constants";

export const revalidate = 0;

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

const categoryNameMap = new Map<string, string>(
  DEFAULT_CATEGORIES.map((c) => [c.slug, c.name])
);

export async function POST(request: Request) {
  try {
    const { id, eventSlug: bodySlug } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: "ID diperlukan" }, { status: 400 });

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
    const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
    const isIhc = host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc");
    const detectedSlug = bodySlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

    let kategoriKeys: string[] = [];
    let matchedPartName = "";
    let matchedPartKontingen = "";
    let matchedPartUniqueId = "";
    const gbtFallbackMap = new Map<string, string>();
    const gbtElimFallbackMap = new Map<string, string>();
    const categoryDetailMap = new Map<string, any>();

    // 1. Ambil data kategori langsung dari database PostgreSQL via sangsakala-api
    try {
      const apiRes = await fetch(`${API_URL}/register/dashboard-data`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(detectedSlug ? { "x-event-slug": detectedSlug } : {}),
        },
        body: JSON.stringify({ id, eventSlug: detectedSlug }),
        cache: "no-store",
      });
      if (apiRes.ok) {
        const json = await apiRes.json();
        if (json.success && json.data?.participants?.length > 0) {
          const matchedPart = json.data.participants.find(
            (p: any) => p["ID Peserta"] === id || p["Order ID"] === id || p["uniqueId"] === id
          ) || json.data.participants[0];

          if (matchedPart) {
            matchedPartName = matchedPart["Nama Atlet"] || matchedPart["Name"] || matchedPart["Nama Peserta"] || matchedPart.name || "";
            matchedPartKontingen = matchedPart["Klub"] || matchedPart["Kontingen"] || matchedPart.kontingen || "";
            matchedPartUniqueId = matchedPart["ID Peserta"] || matchedPart.uniqueId || id || "";
          }

          if (Array.isArray(matchedPart.kategoriSlugs) && matchedPart.kategoriSlugs.length > 0) {
            kategoriKeys = matchedPart.kategoriSlugs;
          } else if (matchedPart.kategoriKeys) {
            kategoriKeys = matchedPart.kategoriKeys.split(/[,;\s]+/).map((k: string) => k.trim()).filter(Boolean);
          }

          if (Array.isArray(matchedPart.categoriesDetail)) {
            for (const cd of matchedPart.categoriesDetail) {
              if (cd.slug) {
                categoryDetailMap.set(cd.slug, cd);
              }
              if (cd.slug && cd.gbt && cd.gbt !== "-") {
                gbtFallbackMap.set(cd.slug, cd.gbt);
              }
              if (cd.slug && cd.gbtElim && cd.gbtElim !== "-") {
                gbtElimFallbackMap.set(cd.slug, cd.gbtElim);
              }
            }
          }
        }
      }
    } catch (apiErr: any) {
      console.warn("[athlete-scores] Local DB lookup error:", apiErr.message);
    }

    if (kategoriKeys.length === 0) return NextResponse.json({ success: true, data: [] });

    // 2. Format hasil skor berbasis data PostgreSQL
    const results = [];
    for (const key of kategoriKeys) {
      const cd = categoryDetailMap.get(key);
      const fallbackGbt = cd?.gbt || gbtFallbackMap.get(key) || "-";
      const catDefaultName = categoryNameMap.get(key) || key.toUpperCase();

      if (cd) {
        const numArrowsKual = cd.arrowKualifikasi || 9;
        const numRambahanKual = cd.rambahanKualifikasi || 6;
        const numArrowsElim = cd.arrowEliminasi || 6;
        const numRambahanElim = cd.rambahanEliminasi || 6;

        const dbKualifikasi = cd.kualifikasi || (fallbackGbt !== "-" ? {
          gelombang: fallbackGbt.split("-")[0] || "",
          bantalan: fallbackGbt.split("-").slice(1).join("-") || "",
          totalSkor: "0",
          rank: "-",
          rambahanData: Array.from({ length: numRambahanKual }, (_, i) => ({
            nomor: i + 1,
            arrows: Array(numArrowsKual).fill(""),
            totalRambahan: "0",
          })),
        } : null);

        results.push({
          kategoriKey: key,
          kategoriNama: cd.name || catDefaultName,
          gbt: fallbackGbt,
          kualifikasi: dbKualifikasi,
          eliminasi: cd.eliminasi || null,
          aduanMatches: cd?.aduanMatches || [],
          showEliminasi: cd.showEliminasi || false,
          showAduan: cd.showAduan || false,
          isPending: !cd.hasDbScores,
          isOfficial: cd.isOfficial ?? true,
          uniqueId: cd.uniqueId || matchedPartUniqueId || id || "",
          name: matchedPartName || "",
          kontingen: matchedPartKontingen || "",
          paymentStatus: cd.paymentStatus || "PENDING",
          isFreePass: Boolean(cd.isFreePass),
          price: cd.price || 0,
          juaraLabel: cd.juaraLabel || null,
          certificateNumber: cd.certificateNumber || null,
          arrowCount: numArrowsKual,
          arrowKualifikasi: numArrowsKual,
          rambahanKualifikasi: numRambahanKual,
          arrowEliminasi: numArrowsElim,
          rambahanEliminasi: numRambahanElim,
        });
      } else {
        results.push({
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
          uniqueId: matchedPartUniqueId || id || "",
          name: matchedPartName || "",
          kontingen: matchedPartKontingen || "",
          paymentStatus: "PENDING",
          isFreePass: false,
          price: 0,
          juaraLabel: null,
          certificateNumber: null,
          arrowCount: 9,
          arrowKualifikasi: 9,
          rambahanKualifikasi: 6,
          arrowEliminasi: 6,
          rambahanEliminasi: 6,
        });
      }
    }
    
    return NextResponse.json({ success: true, data: results });
  } catch (error: any) {
    console.error(`[athlete-scores] ❌ Error tidak tertangani:`, error.message);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
