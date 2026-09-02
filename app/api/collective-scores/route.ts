import { NextResponse } from "next/server";
import { KUMPULAN_SHEET } from "@/lib/constants";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
const API_KEY = process.env.GOOGLE_API_KEY;

// In-memory cache: { cacheKey -> { data, expiry } }
const cache = new Map<string, { data: any; expiry: number }>();
const CACHE_TTL_MS = 30 * 1000; // 30 detik

async function fetchViaProxy(googleUrl: string) {
  const proxyUrl = `${SOCKET_URL}/proxy?url=${encodeURIComponent(googleUrl)}`;
  const res = await fetch(proxyUrl, { cache: "no-store" });
  if (!res.ok) throw new Error("Gagal mengambil data dari proxy");
  return res.json();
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

  const dataRows = rawData.slice(3);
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

    // Cache key berdasarkan semua participant IDs
    const cacheKey = participants.map((p: any) => p.id).sort().join(",");
    const now = Date.now();

    // Cek cache (skip kalau force=true)
    if (!force) {
      const cached = cache.get(cacheKey);
      if (cached && cached.expiry > now) {
        return NextResponse.json({ success: true, data: cached.data, fromCache: true });
      }
    }

    // Kumpulkan semua kategori UNIK dari semua peserta
    const uniqueKeys = new Set<string>();
    for (const p of participants) {
      for (const key of (p.kategoriKeys || [])) {
        if (key) uniqueKeys.add(key);
      }
    }

    // Fetch setiap sheet kategori unik SEKALI secara paralel
    const sheetDataMap = new Map<string, string[][]>();
    await Promise.all(
      Array.from(uniqueKeys).map(async (key) => {
        const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];
        if (!sheet) return;
        try {
          const googleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheet.id}/values/Input Skor!A:ZZ?key=${API_KEY}`;
          const sheetData = await fetchViaProxy(googleUrl);
          if (sheetData.values) sheetDataMap.set(key, sheetData.values);
        } catch (err: any) {
          console.error(`[collective-scores] Gagal fetch sheet ${key}:`, err.message);
        }
      })
    );

    // Proses setiap peserta dari data sheet yang sudah ada
    const result: Record<string, any[]> = {};
    for (const p of participants) {
      const scores: any[] = [];
      for (const key of (p.kategoriKeys || [])) {
        const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];
        if (!sheet) {
          scores.push({ kategoriKey: key, kategoriNama: key.toUpperCase(), gbt: "-", kualifikasi: null, isPending: true, isOfficial: true });
          continue;
        }
        const rawData = sheetDataMap.get(key);
        if (!rawData) {
          scores.push({ kategoriKey: key, kategoriNama: sheet.nama, gbt: "-", kualifikasi: null, isPending: true });
          continue;
        }
        const athleteScore = parseAthleteScore(rawData, p.id);
        if (!athleteScore) {
          scores.push({ kategoriKey: key, kategoriNama: sheet.nama, gbt: "-", kualifikasi: null, isPending: true });
          continue;
        }
        const gelombang = athleteScore.kualifikasi?.gelombang || "";
        const bantalan = (athleteScore.kualifikasi?.bantalan || "").replace(/-/g, "");
        const gbt = gelombang && bantalan ? `${gelombang}-${bantalan}` : "-";
        scores.push({ kategoriKey: key, kategoriNama: sheet.nama, gbt, isPending: false, ...athleteScore });
      }
      result[p.id] = scores;
    }

    // Simpan ke cache
    cache.set(cacheKey, { data: result, expiry: now + CACHE_TTL_MS });

    return NextResponse.json({ success: true, data: result, fromCache: false });
  } catch (error: any) {
    console.error("[collective-scores] Error:", error);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
