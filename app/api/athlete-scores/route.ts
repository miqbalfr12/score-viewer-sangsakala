import { NextResponse } from "next/server";
import { KUMPULAN_SHEET } from "@/lib/constants";

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const API_KEY = process.env.GOOGLE_API_KEY;
const SOCKET_URL = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
const MAX_RETRY = 3;

export const revalidate = 0;

// Fetch dengan retry + exponential backoff: 1s → 2s → 4s
async function fetchViaProxy(googleUrl: string): Promise<any> {
  const proxyUrl = `${SOCKET_URL}/proxy?url=${encodeURIComponent(googleUrl)}`;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
    try {
      const res = await fetch(proxyUrl, { cache: "no-store" });
      if (res.ok) return res.json();

      const statusText = `HTTP ${res.status} ${res.statusText}`;
      if (attempt < MAX_RETRY) {
        const delayMs = Math.pow(2, attempt - 1) * 1000;
        console.warn(`[athlete-scores] ⚠️ Google merespons ${statusText}. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s...`);
        await new Promise((r) => setTimeout(r, delayMs));
      } else {
        lastError = new Error(`Google gagal merespons setelah ${MAX_RETRY}x percobaan (${statusText})`);
      }
    } catch (err: any) {
      lastError = err;
      if (attempt < MAX_RETRY) {
        const delayMs = Math.pow(2, attempt - 1) * 1000;
        console.warn(`[athlete-scores] ⚠️ Koneksi ke proxy gagal. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s... Error: ${err.message}`);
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
  const row3 = rawData[2] || [];

  let colGelombang = -1, colBantalan = -1, colNama = -1, colKontingen = -1, colIdPeserta = -1;
  let colTotalSkor = -1, colRank = -1;
  let eliminasiStartIndex = -1, aduanStartIndex = -1;
  let elimColGelombang = -1, elimColBantalan = -1, elimColNama = -1, elimColKontingen = -1, elimColTotalSkor = -1, elimColRank = -1;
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

  // Fallback jika tidak ketemu
  if (colGelombang === -1) colGelombang = 0;
  if (colBantalan === -1) colBantalan = 1;
  if (colNama === -1) colNama = Math.max(0, colIdPeserta + 1, colBantalan + 1);
  if (colKontingen === -1) colKontingen = colNama + 1;

  // Kualifikasi Headers
  const limit = eliminasiStartIndex !== -1 ? eliminasiStartIndex : row2.length;
  for (let i = 0; i < limit; i++) {
    const cell = (row2[i] || "").toString().trim();
    if (cell === "Total Skor") colTotalSkor = i;
    if (cell === "Rank") colRank = i;
    if (cell.startsWith("Rambahan ")) {
      const num = parseInt(cell.replace("Rambahan ", ""), 10);
      if (!isNaN(num)) {
          let endIndex = i + 1;
          while (endIndex < row2.length) {
            const h3 = (row3[endIndex] || "").toString().trim().toUpperCase();
            if (h3 === "TOTAL" || h3.startsWith("TOTAL")) break;
            const h2 = (row2[endIndex] || "").toString().trim().toUpperCase();
            if (h2 !== "" && !h2.includes("RAMBAHAN")) break;
            endIndex++;
          }
          rambahanCols.push({ nomor: num, startIndex: i, endIndex });
        }
    }
  }

  // Eliminasi Headers
  if (eliminasiStartIndex !== -1) {
    const elimLimit = aduanStartIndex !== -1 ? aduanStartIndex : row2.length;
    for (let i = eliminasiStartIndex; i < elimLimit; i++) {
      const cell = (row2[i] || "").toString().trim();
      if (cell === "Gelombang") elimColGelombang = i;
      if (cell === "No. Bantalan" || cell === "Bantalan") elimColBantalan = i;
      if (cell === "Nama Peserta") elimColNama = i;
      if (cell === "Asal Kontingen" || cell === "Klub") elimColKontingen = i;
      if (cell === "Total Skor") elimColTotalSkor = i;
      if (cell === "Rank Eliminasi" || cell === "Rank") elimColRank = i;
      if (cell.startsWith("Elim Rambahan ")) {
        const num = parseInt(cell.replace("Elim Rambahan ", ""), 10);
        if (!isNaN(num)) {
          let endIndex = i + 1;
          while (endIndex < row2.length) {
            const h3 = (row3[endIndex] || "").toString().trim().toUpperCase();
            if (h3 === "TOTAL" || h3.startsWith("TOTAL")) break;
            const h2 = (row2[endIndex] || "").toString().trim().toUpperCase();
            if (h2 !== "" && !h2.includes("RAMBAHAN")) break;
            endIndex++;
          }
          elimRambahanCols.push({ nomor: num, startIndex: i, endIndex });
        }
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

  let kualifikasiResult: any = null;
  let eliminasiResult: any = null;

  const kualRow = dataRows.find((row) => {
    const rowIdPeserta = colIdPeserta !== -1 ? (row[colIdPeserta] || "").toString().trim() : "";
    return rowIdPeserta === idPesertaTarget;
  });

  if (kualRow) {
    const rambahanData = rambahanCols.map((rCol) => {
      const arrows: string[] = [];
      for (let c = rCol.startIndex; c < rCol.endIndex; c++) arrows.push(kualRow[c] || "");
      return { nomor: rCol.nomor, arrows, totalRambahan: kualRow[rCol.endIndex] || "0" };
    });
    kualifikasiResult = {
      gelombang: colGelombang !== -1 ? kualRow[colGelombang] || "" : "",
      bantalan: colBantalan !== -1 ? kualRow[colBantalan] || "" : "",
      nama: colNama !== -1 ? kualRow[colNama] || "" : "",
      kontingen: colKontingen !== -1 ? kualRow[colKontingen] || "" : "",
      totalSkor: colTotalSkor !== -1 ? kualRow[colTotalSkor] || "0" : "0",
      rank: colRank !== -1 ? kualRow[colRank] || "-" : "-",
      rambahanData,
    };
  }

  if (kualifikasiResult && eliminasiStartIndex !== -1 && elimColNama !== -1) {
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

  let aduanMatches: any[] = [];
  if (kualifikasiResult && showAduan && aduanStartIndex !== -1) {
    const roundNamesAll = ["Babak 1/32", "Babak 1/16", "Babak 1/8", "Quarter Final", "Semi Final", "Final"];
    const roundCols: {title: string; labelCol: number; nameCol: number}[] = [];
    for (let i = aduanStartIndex; i < row2.length; i++) {
      const cell = (row2[i] || "").toString().trim();
      if (roundNamesAll.includes(cell)) {
        roundCols.push({title: cell, labelCol: i, nameCol: i + 2});
      }
    }

    const startRowIdx = 4;
    const extractAduanParticipant = (rIdx: number, lCol: number, nCol: number) => {
       const nRow = rawData[rIdx] || [];
       const kRow = rawData[rIdx + 1] || [];
       const rawLabel = (nRow[lCol] || "").toString().trim();
       const rawName = (nRow[nCol] || "").toString().trim();
       if (rawLabel.includes("PEREBUTAN") || rawLabel.includes("JUARA") || rawLabel.includes("Champion")) return null;
       
       let totalScore = "0";
       let detailCol = nCol + 1;
       const details: {header: string, value: string}[] = [];
       while (detailCol < nRow.length) {
         const header = (nRow[detailCol] || "").toString().trim();
         if (!header) break;
         const val = (kRow[detailCol] || "").toString().trim();
         details.push({header, value: val});
         if (header === "SO") {
           const scoreRaw = (nRow[detailCol+1] || "").toString().trim();
           const scoreNext = (kRow[detailCol+1] || "").toString().trim();
           totalScore = scoreRaw || scoreNext || "0";
           break;
         }
         detailCol++;
       }
       return { label: rawLabel, name: rawName, totalScore, details };
    };

    let j3p1: any = null;
    let j3p2: any = null;

    roundCols.forEach((rCol) => {
      let currentP1: any = null;
      for (let rIdx = startRowIdx; rIdx < rawData.length; rIdx++) {
         const labelCell = (rawData[rIdx][rCol.labelCol] || "").toString().trim();
         if (!labelCell || labelCell.includes("PEREBUTAN") || labelCell.includes("JUARA") || labelCell.includes("Champion")) {
           continue;
         }
         const p = extractAduanParticipant(rIdx, rCol.labelCol, rCol.nameCol);
         
         if (labelCell.startsWith("J3-")) {
            if (!j3p1) j3p1 = p;
            else {
              j3p2 = p;
              if ((j3p1 && j3p1.name === kualifikasiResult.nama) || (j3p2 && j3p2.name === kualifikasiResult.nama)) {
                const isP1 = j3p1.name === kualifikasiResult.nama;
                const me = isP1 ? j3p1 : j3p2;
                const opponent = isP1 ? j3p2 : j3p1;
                const s1 = parseInt(me.totalScore) || 0;
                const s2 = parseInt(opponent.totalScore) || 0;
                let status = "DRAW";
                if (s1 > s2) status = "WIN";
                else if (s2 > s1) status = "LOSE";
                aduanMatches.push({ round: "Juara 3", matchId: "J3", me, opponent, status });
              }
            }
         } else {
           if (!currentP1) {
             currentP1 = p;
           } else {
             if ((currentP1 && currentP1.name === kualifikasiResult.nama) || (p && p.name === kualifikasiResult.nama)) {
                const isP1 = currentP1.name === kualifikasiResult.nama;
                const me = isP1 ? currentP1 : p;
                const opponent = isP1 ? p : currentP1;
                const s1 = parseInt(me.totalScore) || 0;
                const s2 = parseInt(opponent.totalScore) || 0;
                let status = "DRAW";
                if (s1 > s2) status = "WIN";
                else if (s2 > s1) status = "LOSE";
                aduanMatches.push({ round: rCol.title, matchId: currentP1?.label || "", me, opponent, status });
             }
             currentP1 = null;
           }
         }
      }
    });
  }

  if (!kualifikasiResult) return null;
  return { kualifikasi: kualifikasiResult, eliminasi: showEliminasi && eliminasiResult ? eliminasiResult : null, aduanMatches, showEliminasi, showAduan };
}

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: "ID diperlukan" }, { status: 400 });

    let kategoriKeys: string[] = [];
    let matchedPartName = "";
    let matchedPartKontingen = "";
    let matchedPartUniqueId = "";
    const gbtFallbackMap = new Map<string, string>();
    const gbtElimFallbackMap = new Map<string, string>();
    const categoryDetailMap = new Map<string, any>();

    // 1. PRIORITAS 1: Ambil data kategori langsung dari database PostgreSQL lokal via sangsakala-api
    try {
      const apiRes = await fetch(`${API_URL}/register/dashboard-data`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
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
      console.warn("[athlete-scores] Local DB lookup error, fallback ke Google Sheets:", apiErr.message);
    }

    // 2. FALLBACK: Ambil dari Google Spreadsheet Master jika belum didapat dari database
    if (kategoriKeys.length === 0) {
      const masterUrl = `https://sheets.googleapis.com/v4/spreadsheets/${MASTER_SPREADSHEET_ID}/values/Pendaftaran Event!A:ZZ?key=${API_KEY}`;
      const masterData = await fetchViaProxy(masterUrl);

      if (masterData.values && masterData.values.length >= 2) {
        const masterRows: string[][] = masterData.values;
        const masterHeaders: string[] = masterRows[0] || [];
        let colIdPeserta = -1, colKategori = -1;
        for (let i = 0; i < masterHeaders.length; i++) {
          const h = masterHeaders[i].toString().trim().toLowerCase();
          if (h === "id peserta") colIdPeserta = i;
          if (h === "kategori") colKategori = i;
        }

        const matchedRow = masterRows.slice(1).find((row) => (row[colIdPeserta] || "").toString().trim() === id);
        if (matchedRow && colKategori !== -1) {
          const kategoriRaw = (matchedRow[colKategori] || "").toString().trim();
          kategoriKeys = kategoriRaw.split(/[,;\s]+/).map((k: string) => k.trim()).filter(Boolean);
        }
      }
    }

    if (kategoriKeys.length === 0) return NextResponse.json({ success: true, data: [] });

    // 3. PRIORITAS DATABASE: Ambil data skor dari DB atau Google Sheets
    const results = [];
    for (const key of kategoriKeys) {
      const cd = categoryDetailMap.get(key);
      const fallbackGbt = cd?.gbt || gbtFallbackMap.get(key) || "-";
      const fallbackElimGbt = cd?.gbtElim || gbtElimFallbackMap.get(key) || "-";
      const sheet = KUMPULAN_SHEET[key as keyof typeof KUMPULAN_SHEET];

      // 1. JIKA ADA DATA DARI DATABASE POSTGRESQL VPS (Normal Flow - 100% DB First)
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
          kategoriNama: cd.name || sheet?.nama || key.toUpperCase(),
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
        continue;
      }

      // 2. FALLBACK DARURAT: Google Sheets (HANYA jika PostgreSQL offline / data belum termigrasi)
      const numArrowsKual = cd?.arrowKualifikasi || 9;
      const numRambahanKual = cd?.rambahanKualifikasi || 6;
      const numArrowsElim = cd?.arrowEliminasi || 6;
      const numRambahanElim = cd?.rambahanEliminasi || 6;

      const dbKualifikasi = (fallbackGbt !== "-" ? {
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

      const dbEliminasi = null;

      // Jika kategori tidak terhubung ke sheet (atau sheet tidak didefinisikan)
      if (!sheet) {
        results.push({
          kategoriKey: key,
          kategoriNama: key.toUpperCase(),
          gbt: fallbackGbt,
          kualifikasi: dbKualifikasi,
          eliminasi: dbEliminasi,
          aduanMatches: cd?.aduanMatches || [],
          showEliminasi: false,
          showAduan: false,
          isPending: true,
          uniqueId: cd?.uniqueId || "",
          juaraLabel: cd?.juaraLabel || null,
          certificateNumber: cd?.certificateNumber || null,
          isOfficial: true,
          arrowCount: numArrowsKual,
          arrowKualifikasi: numArrowsKual,
          rambahanKualifikasi: numRambahanKual,
        });
        continue;
      }

      try {
        const googleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheet.id}/values/Input Skor!A:ZZ?key=${API_KEY}`;
        const sheetData = await fetchViaProxy(googleUrl);
        
        let athleteScore = null;
        if (sheetData?.values) {
          athleteScore = parseAthleteScore(sheetData.values, id);
        }

        if (!athleteScore) {
          // Belum ada di Google Sheet -> Tampilkan template resmi dari DB VPS (9 panah)
          results.push({
            kategoriKey: key,
            kategoriNama: cd?.name || sheet.nama,
            gbt: fallbackGbt,
            kualifikasi: dbKualifikasi,
            eliminasi: dbEliminasi,
            aduanMatches: cd?.aduanMatches || [],
            showEliminasi: cd?.showEliminasi || false,
            showAduan: cd?.showAduan || false,
            isPending: true,
          uniqueId: cd?.uniqueId || "",
          juaraLabel: cd?.juaraLabel || null,
          certificateNumber: cd?.certificateNumber || null,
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
        
        results.push({
          kategoriKey: key,
          kategoriNama: cd?.name || sheet.nama,
          gbt,
          isPending: false,
          ...athleteScore,
          uniqueId: cd?.uniqueId || "",
          juaraLabel: cd?.juaraLabel || null,
          certificateNumber: cd?.certificateNumber || null,
          arrowCount: numArrowsKual,
          arrowKualifikasi: numArrowsKual,
          rambahanKualifikasi: numRambahanKual,
        });
      } catch (err: any) {
        console.error(`[athlete-scores] Gagal fetch kategori ${key}:`, err.message);
        results.push({
          kategoriKey: key,
          kategoriNama: cd?.name || sheet.nama,
          gbt: fallbackGbt,
          kualifikasi: dbKualifikasi,
          eliminasi: dbEliminasi,
          aduanMatches: cd?.aduanMatches || [],
          showEliminasi: cd?.showEliminasi || false,
          showAduan: cd?.showAduan || false,
          isPending: true,
          uniqueId: cd?.uniqueId || "",
          juaraLabel: cd?.juaraLabel || null,
          certificateNumber: cd?.certificateNumber || null,
          arrowCount: numArrowsKual,
          arrowKualifikasi: numArrowsKual,
          rambahanKualifikasi: numRambahanKual,
        });
      }
    }
    
    return NextResponse.json({ success: true, data: results });
  } catch (error: any) {
    console.error(`[athlete-scores] ❌ Error tidak tertangani:`, error.message);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
