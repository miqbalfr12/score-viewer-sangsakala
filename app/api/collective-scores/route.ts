import { NextResponse } from "next/server";
import { KUMPULAN_SHEET } from "@/lib/constants";

const SOCKET_URL = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
const API_KEY = process.env.GOOGLE_API_KEY;

// Cache menyimpan data + waktu kedaluwarsa + data terakhir yang berhasil (stale)
// { cacheKey -> { data, expiry, staleData } }
const cache = new Map<string, { data: any; expiry: number; staleData?: any }>();
const CACHE_TTL_MS = 30 * 1000; // 30 detik cache segar
const MAX_RETRY = 3;

// Fetch dengan retry + exponential backoff
// Jika gagal, delay makin lama: 1s → 2s → 4s
async function fetchViaProxy(googleUrl: string): Promise<any> {
  const proxyUrl = `${SOCKET_URL}/proxy?url=${encodeURIComponent(googleUrl)}`;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    try {
      const res = await fetch(proxyUrl, { cache: "no-store" });
      if (res.ok) return res.json();

      const statusText = `HTTP ${res.status} ${res.statusText}`;
      if (attempt < MAX_RETRY) {
        const delayMs = Math.pow(2, attempt - 1) * 1000; // 1s, 2s, 4s
        console.warn(`[collective-scores] ⚠️ Google merespons ${statusText}. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s...`);
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        lastError = new Error(`Google gagal merespons setelah ${MAX_RETRY}x percobaan (${statusText})`);
      }
    } catch (err: any) {
      lastError = err;
      if (attempt < MAX_RETRY) {
        const delayMs = Math.pow(2, attempt - 1) * 1000;
        console.warn(`[collective-scores] ⚠️ Koneksi ke proxy gagal. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s... Error: ${err.message}`);
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }
  }
  throw lastError ?? new Error("Gagal mengambil data setelah beberapa percobaan");
}

function parseAthleteScore(rawData: string[][], idPesertaTarget: string) {
  if (!rawData || rawData.length < 3) return null;
  const row1 = rawData[0] || [];
  const row2 = rawData[1] || [];

  let colGelombang = -1, colBantalan = -1, colNama = -1, colKontingen = -1, colIdPeserta = -1;
  let colTotalSkor = -1, colRank = -1;
  let eliminasiStartIndex = -1, aduanStartIndex = -1;
  let elimColGelombang = -1, elimColBantalan = -1, elimColNama = -1, elimColTotalSkor = -1, elimColRank = -1;
  const rambahanCols: { startIndex: number; endIndex: number; nomor: number }[] = [];
  const elimRambahanCols: { startIndex: number; endIndex: number; nomor: number }[] = [];

  for (let i = 0; i < row1.length; i++) {
    const cell = (row1[i] || "").toString().trim();
    if (cell === "ELIMINASI") eliminasiStartIndex = i;
    if (cell.startsWith("ADUAN BAGAN ")) aduanStartIndex = i;
  }
  for (let i = 0; i < 10; i++) {
    const cell = (row2[i] || row1[i] || "").toString().trim();
    if (cell === "Gelombang") colGelombang = i;
    if (cell === "Bantalan" || cell === "No Bantalan" || cell === "No. Bantalan") colBantalan = i;
    if (cell === "Nama Peserta") colNama = i;
    if (cell === "Asal Kontingen" || cell === "Klub") colKontingen = i;
    if (cell === "ID Peserta") colIdPeserta = i;
  }
  if (colGelombang === -1) colGelombang = 0;
  if (colBantalan === -1) colBantalan = 1;
  if (colNama === -1) colNama = Math.max(0, colIdPeserta + 1, colBantalan + 1);
  if (colKontingen === -1) colKontingen = colNama + 1;

  const limit = eliminasiStartIndex !== -1 ? eliminasiStartIndex : row2.length;
  for (let i = 0; i < limit; i++) {
    const cell = (row2[i] || "").toString().trim();
    if (cell === "Total Skor") colTotalSkor = i;
    if (cell === "Rank") colRank = i;
    if (cell.startsWith("Rambahan ")) {
      const num = parseInt(cell.replace("Rambahan ", ""), 10);
      if (!isNaN(num)) rambahanCols.push({ nomor: num, startIndex: i, endIndex: i + 6 });
    }
  }
  if (eliminasiStartIndex !== -1) {
    const elimLimit = aduanStartIndex !== -1 ? aduanStartIndex : row2.length;
    for (let i = eliminasiStartIndex; i < elimLimit; i++) {
      const cell = (row2[i] || "").toString().trim();
      if (cell === "Gelombang") elimColGelombang = i;
      if (cell === "No. Bantalan" || cell === "Bantalan") elimColBantalan = i;
      if (cell === "Nama Peserta") elimColNama = i;
      if (cell === "Total Skor") elimColTotalSkor = i;
      if (cell === "Rank Eliminasi" || cell === "Rank") elimColRank = i;
      if (cell.startsWith("Elim Rambahan ")) {
        const num = parseInt(cell.replace("Elim Rambahan ", ""), 10);
        if (!isNaN(num)) elimRambahanCols.push({ nomor: num, startIndex: i, endIndex: i + 6 });
      }
    }
  }

  const isTrue = (v: unknown) => v === true || String(v).toUpperCase() === "TRUE" || v === 1 || v === "1";
  let showEliminasi = false, showAduan = false;
  if (eliminasiStartIndex > 0) {
    const gapIdx = eliminasiStartIndex - 1;
    for (let r = 0; r < 3; r++) { if (isTrue(rawData[r]?.[gapIdx])) { showEliminasi = true; break; } }
  }
  if (aduanStartIndex > 0) {
    const gapIdx = aduanStartIndex - 1;
    for (let r = 0; r < 3; r++) { if (isTrue(rawData[r]?.[gapIdx])) { showAduan = true; break; } }
  }

  
  let dataStartIndex = 2;
  for (let r = 1; r < 5; r++) {
    const rowId = rawData[r] && colIdPeserta !== -1 ? (rawData[r][colIdPeserta] || "").toString().trim() : "";
    if (rowId.startsWith("P-") || (rowId !== "" && rowId !== "ID Peserta")) {
      dataStartIndex = r;
      break;
    }
  }
  const dataRows = rawData.slice(dataStartIndex);

  const kualRow = dataRows.find((row) => {
    const rowId = colIdPeserta !== -1 ? (row[colIdPeserta] || "").toString().trim() : "";
    return rowId === idPesertaTarget;
  });
  if (!kualRow) return null;

  const rambahanData = rambahanCols.map((rCol) => {
    const arrows: string[] = [];
    for (let c = rCol.startIndex; c < rCol.endIndex; c++) arrows.push(kualRow[c] || "");
    return { nomor: rCol.nomor, arrows, totalRambahan: kualRow[rCol.endIndex] || "0" };
  });
  const kualifikasiResult = {
    gelombang: colGelombang !== -1 ? kualRow[colGelombang] || "" : "",
    bantalan: colBantalan !== -1 ? kualRow[colBantalan] || "" : "",
    nama: colNama !== -1 ? kualRow[colNama] || "" : "",
    kontingen: colKontingen !== -1 ? kualRow[colKontingen] || "" : "",
    totalSkor: colTotalSkor !== -1 ? kualRow[colTotalSkor] || "0" : "0",
    rank: colRank !== -1 ? kualRow[colRank] || "-" : "-",
    rambahanData,
  };

  let eliminasiResult = null;
  if (eliminasiStartIndex !== -1 && elimColNama !== -1) {
    const elimRow = dataRows.find((row) => {
      const elimNama = (row[elimColNama] || "").toString().trim();
      return elimNama && elimNama === kualifikasiResult.nama;
    });
    if (elimRow) {
      const elimRambahanData = elimRambahanCols.map((rCol) => {
        const arrows: string[] = [];
        for (let c = rCol.startIndex; c < rCol.endIndex; c++) arrows.push(elimRow[c] || "");
        return { nomor: rCol.nomor, arrows, totalRambahan: elimRow[rCol.endIndex] || "0" };
      });
      eliminasiResult = {
        gelombang: elimColGelombang !== -1 ? elimRow[elimColGelombang] || "" : "",
        bantalan: elimColBantalan !== -1 ? elimRow[elimColBantalan] || "" : "",
        totalSkor: elimColTotalSkor !== -1 ? elimRow[elimColTotalSkor] || "0" : "0",
        rank: elimColRank !== -1 ? elimRow[elimColRank] || "-" : "-",
        rambahanData: elimRambahanData,
      };
    }
  }

  return { kualifikasi: kualifikasiResult, eliminasi: showEliminasi && eliminasiResult ? eliminasiResult : null, aduanMatches: [], showEliminasi, showAduan };
}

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
        console.log(`[collective-scores] ✅ Cache HIT — ${participants.length} peserta, sisa ${Math.round((cached.expiry - now) / 1000)}s`);
        return NextResponse.json({ success: true, data: cached.data, fromCache: true });
      }
    }

    console.log(`[collective-scores] 🔄 Mulai ambil skor — ${participants.length} peserta, force=${force ?? false}`);

    // 1. PRIORITAS 1: Database PostgreSQL VPS (100% DB-first jika ada categoriesDetail)
    const hasDbCategories = participants.some((p: any) => Array.isArray(p.categoriesDetail) && p.categoriesDetail.length > 0);
    if (hasDbCategories) {
      const result: Record<string, any[]> = {};
      for (const p of participants) {
        const scores: any[] = [];
        for (const key of (p.kategoriKeys || [])) {
          const cd = Array.isArray(p.categoriesDetail) ? p.categoriesDetail.find((c: any) => c.slug === key) : null;
          const fallbackGbt = cd?.gbt || p.gbtByCat?.[key] || "-";
          const fallbackElimGbt = cd?.gbtElim || p.gbtElimByCat?.[key] || "-";
          const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];

          if (cd) {
            const numArrowsKual = cd.arrowKualifikasi || 9;
            const numRambahanKual = cd.rambahanKualifikasi || 6;
            const numArrowsElim = cd.arrowEliminasi || 6;
            const numRambahanElim = cd.rambahanEliminasi || 6;

            scores.push({
              kategoriKey: key,
              kategoriNama: cd.name || sheet?.nama || key.toUpperCase(),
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
          }
        }
        result[p.id] = scores;
      }
      return NextResponse.json({ success: true, data: result, fromCache: false, source: "database" });
    }

    // 2. FALLBACK DARURAT: Fetch dari Google Sheets jika DB offline total
    // Kumpulkan kategori UNIK dari semua peserta
    const uniqueKeys = new Set<string>();
    for (const p of participants) {
      for (const key of (p.kategoriKeys || [])) {
        if (key) uniqueKeys.add(key);
      }
    }
    console.log(`[collective-scores] 📋 Kategori unik yang akan di-fetch: [${Array.from(uniqueKeys).join(", ")}] (${uniqueKeys.size} sheet)`);

    // Fetch setiap sheet kategori UNIK secara SEKUENSIAL agar tidak memicu 429 dari Google
    const sheetDataMap = new Map<string, string[][]>();
    for (const key of Array.from(uniqueKeys)) {
      const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];
      if (!sheet) continue;
      try {
        const googleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheet.id}/values/Input Skor!A:ZZ?key=${API_KEY}`;
        const sheetData = await fetchViaProxy(googleUrl);
        if (sheetData.values) {
          sheetDataMap.set(key, sheetData.values);
          console.log(`[collective-scores] ✅ Sheet "${sheet.nama}" berhasil diambil (${sheetData.values.length} baris)`);
        }
      } catch (err: any) {
        console.error(`[collective-scores] ❌ Gagal ambil sheet "${key}" setelah ${MAX_RETRY}x percobaan: ${err.message}`);
      }
    }

    // Jika semua sheet gagal diambil, kembalikan data stale dari cache
    if (sheetDataMap.size === 0) {
      const cached = cache.get(cacheKey);
      if (cached?.staleData) {
        console.warn(`[collective-scores] ⚠️ Semua sheet gagal diambil. Mengembalikan data lama (stale) agar halaman tetap tampil.`);
        return NextResponse.json({ success: true, data: cached.staleData, fromCache: true, isStale: true });
      }
    }

    // Proses setiap peserta dari data sheet yang sudah ada
    const result: Record<string, any[]> = {};
    for (const p of participants) {
      const scores: any[] = [];
      for (const key of (p.kategoriKeys || [])) {
        const cd = Array.isArray(p.categoriesDetail) ? p.categoriesDetail.find((c: any) => c.slug === key) : null;
        const fallbackGbt = cd?.gbt || p.gbtByCat?.[key] || "-";
        const fallbackElimGbt = cd?.gbtElim || p.gbtElimByCat?.[key] || "-";
        const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];

        // Jika database PostgreSQL memiliki skor yang sudah diinput melalui Data-Entry/Runner
        if (cd?.hasDbScores && cd.kualifikasi) {
          scores.push({
            kategoriKey: key,
            kategoriNama: cd.name || sheet?.nama || key.toUpperCase(),
            gbt: fallbackGbt,
            kualifikasi: cd.kualifikasi,
            eliminasi: cd.eliminasi,
            aduanMatches: [],
            showEliminasi: cd.showEliminasi || false,
            showAduan: cd.showAduan || false,
            isPending: false,
            arrowCount: cd.arrowKualifikasi || 9,
            arrowKualifikasi: cd.arrowKualifikasi || 9,
            rambahanKualifikasi: cd.rambahanKualifikasi || 6,
          });
          continue;
        }

        const numArrowsKual = cd?.arrowKualifikasi || 9;
        const numRambahanKual = cd?.rambahanKualifikasi || 6;
        const numArrowsElim = cd?.arrowEliminasi || 6;
        const numRambahanElim = cd?.rambahanEliminasi || 6;

        const emptyKualifikasi = cd?.kualifikasi || (fallbackGbt !== "-" ? {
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

        const emptyEliminasi = cd?.eliminasi || null;

        if (!sheet) {
          scores.push({
            kategoriKey: key,
            kategoriNama: cd?.name || key.toUpperCase(),
            gbt: fallbackGbt,
            kualifikasi: emptyKualifikasi,
            eliminasi: emptyEliminasi,
            aduanMatches: [],
            showEliminasi: cd?.showEliminasi || false,
            showAduan: cd?.showAduan || false,
            isPending: true,
            isOfficial: cd?.isOfficial ?? true,
            arrowCount: numArrowsKual,
            arrowKualifikasi: numArrowsKual,
            rambahanKualifikasi: numRambahanKual,
          });
          continue;
        }
        const rawData = sheetDataMap.get(key);
        if (!rawData) {
          scores.push({
            kategoriKey: key,
            kategoriNama: cd?.name || sheet.nama,
            gbt: fallbackGbt,
            kualifikasi: emptyKualifikasi,
            eliminasi: emptyEliminasi,
            aduanMatches: [],
            showEliminasi: cd?.showEliminasi || false,
            showAduan: cd?.showAduan || false,
            isPending: true,
            arrowCount: numArrowsKual,
            arrowKualifikasi: numArrowsKual,
            rambahanKualifikasi: numRambahanKual,
          });
          continue;
        }
        const athleteScore = parseAthleteScore(rawData, p.id);
        if (!athleteScore) {
          scores.push({
            kategoriKey: key,
            kategoriNama: cd?.name || sheet.nama,
            gbt: fallbackGbt,
            kualifikasi: emptyKualifikasi,
            eliminasi: emptyEliminasi,
            aduanMatches: [],
            showEliminasi: cd?.showEliminasi || false,
            showAduan: cd?.showAduan || false,
            isPending: true,
            arrowCount: numArrowsKual,
            arrowKualifikasi: numArrowsKual,
            rambahanKualifikasi: numRambahanKual,
          });
          continue;
        }
        const gelombang = athleteScore.kualifikasi?.gelombang || "";
        const rawBantalan = athleteScore.kualifikasi?.bantalan || "";
        const cleanBantalan = rawBantalan.includes("-")
          ? rawBantalan.split("-").slice(1).join("-")
          : rawBantalan;
        const sheetGbt = rawBantalan.includes("-")
          ? rawBantalan
          : (gelombang && cleanBantalan && `${gelombang}-${cleanBantalan}` !== "-")
            ? `${gelombang}-${cleanBantalan}`
            : "";
        const gbt = sheetGbt || fallbackGbt || "-";

        if (athleteScore.kualifikasi && (!athleteScore.kualifikasi.gelombang || !athleteScore.kualifikasi.bantalan) && fallbackGbt !== "-") {
          if (!athleteScore.kualifikasi.gelombang) athleteScore.kualifikasi.gelombang = fallbackGbt.split("-")[0] || "";
          if (!athleteScore.kualifikasi.bantalan) athleteScore.kualifikasi.bantalan = fallbackGbt.split("-").slice(1).join("-") || "";
        }

        scores.push({
          kategoriKey: key,
          kategoriNama: cd?.name || sheet.nama,
          gbt,
          isPending: false,
          ...athleteScore,
          arrowCount: numArrowsKual,
          arrowKualifikasi: numArrowsKual,
          rambahanKualifikasi: numRambahanKual,
        });
      }
      result[p.id] = scores;
    }

    // Simpan ke cache (data segar + simpan juga sebagai stale untuk fallback)
    cache.set(cacheKey, { data: result, expiry: now + CACHE_TTL_MS, staleData: result });
    console.log(`[collective-scores] 💾 Cache DISIMPAN — ${participants.length} peserta, valid ${CACHE_TTL_MS / 1000}s ke depan`);

    return NextResponse.json({ success: true, data: result, fromCache: false });
  } catch (error: any) {
    console.error(`[collective-scores] ❌ Error tidak tertangani:`, error.message);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}

