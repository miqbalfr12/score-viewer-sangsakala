import Link from "next/link";
import { headers } from "next/headers";
import FadeIn from "./components/FadeIn";
import LiveScoreSocket from "./components/LiveScoreSocket";
import {KUMPULAN_SHEET} from "@/lib/constants";
import ScoreTable, {PesertaData, RambahanData} from "./components/ScoreTable";
import TabContainer from "./components/TabContainer";
import CategorySwitcher from "./components/CategorySwitcher";
import EventTimeline from "./components/EventTimeline";
import SponsorMarquee from "./components/SponsorMarquee";
import DaftarPesertaTable, {
 PendaftarData,
} from "./components/DaftarPesertaTable";
import TournamentBracket, {
 BracketData,
 BracketRound,
 BracketMatch,
 BracketParticipant,
 ArrowDetail,
} from "./components/TournamentBracket";

// ── Server-side in-memory cache ──
const pageCache = new Map<string, {data: any; expiry: number; staleData?: any}>();
const PAGE_CACHE_TTL = 10 * 1000; // 10 detik
const MAX_RETRY = 1; // 🚀 Direct API diutamakan, retry ke Google max 1x tanpa penundaan lama

const SOCKET_URL_SERVER = process.env.INTERNAL_SOCKET_URL || process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";

// Fetch dengan retry + exponential backoff: 1s → 2s → 4s
async function fetchWithRetry(url: string, cacheKey: string): Promise<any> {
 // Cek cache segar
 const now = Date.now();
 const cached = pageCache.get(cacheKey);
 if (cached && cached.expiry > now) {
  console.log(`[page] ✅ Cache HIT "${cacheKey}", sisa ${Math.round((cached.expiry - now) / 1000)}s`);
  return cached.data;
 }

 const proxyUrl = `${SOCKET_URL_SERVER}/proxy?url=${encodeURIComponent(url)}`;
 let lastError: Error | null = null;

 for (let attempt = 1; attempt <= MAX_RETRY; attempt++) {
  try {
   const res = await fetch(proxyUrl, {cache: "no-store"});
   if (res.ok) {
    const data = await res.json();
    // Simpan ke cache + simpan sebagai stale fallback
    pageCache.set(cacheKey, {data, expiry: now + PAGE_CACHE_TTL, staleData: data});
    console.log(`[page] 💾 Cache DISIMPAN "${cacheKey}", valid ${PAGE_CACHE_TTL / 1000}s`);
    return data;
   }
   const statusText = `HTTP ${res.status} ${res.statusText}`;
   if (attempt < MAX_RETRY) {
    const delayMs = Math.pow(2, attempt - 1) * 1000;
    console.warn(`[page] ⚠️ Google merespons ${statusText}. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s...`);
    await new Promise((r) => setTimeout(r, delayMs));
   } else {
    lastError = new Error(`Google gagal merespons setelah ${MAX_RETRY}x (${statusText})`);
   }
  } catch (err: any) {
   lastError = err;
   if (attempt < MAX_RETRY) {
    const delayMs = Math.pow(2, attempt - 1) * 1000;
    console.warn(`[page] ⚠️ Koneksi gagal. Percobaan ${attempt}/${MAX_RETRY}, coba lagi dalam ${delayMs / 1000}s... Error: ${err.message}`);
    await new Promise((r) => setTimeout(r, delayMs));
   }
  }
 }

 // Semua percobaan gagal — coba kembalikan data stale
 if (cached?.staleData) {
  console.warn(`[page] ⚠️ Semua fetch gagal. Mengembalikan data lama (stale) untuk "${cacheKey}". Error: ${lastError?.message}`);
  return cached.staleData;
 }

 console.error(`[page] ❌ Fetch gagal total untuk "${cacheKey}": ${lastError?.message}`);
 return null;
}

type Props = {
 searchParams: Promise<{[key: string]: string | string[] | undefined}>;
};
type KategoriKey = keyof typeof KUMPULAN_SHEET;
type TabKey = "daftarpeserta" | "kualifikasi" | "eliminasi" | "aduan";

export default async function Home({searchParams}: Props) {
 const params = await searchParams;
 const reqHeaders = await headers();
 const host = reqHeaders.get("host") || "";
 const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
 const isIhc = host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc");

 const queryEvent = (params.event as string) || (params.eventSlug as string);
 const currentEventSlug = queryEvent || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : ""));

 let currentEventName = isSelekcab ? "Scoring Day & SELEKCAB FESPATI Garut 2026" : "Indonesia Horsebow Competition 2026";
 let currentEventDate = isSelekcab ? "17 Oktober 2026" : "19 September 2026";
 let currentEventLocation = isSelekcab ? "SOR Raa Adiwidjaya, Kabupaten Garut" : "Stadion Sepakbola Jayaraga, Kabupaten Garut";

 const kategoriAktif = (params.kategori as KategoriKey) || "u9-pa";
 let showKualifikasi = true;
 let tabAktif = (params.tab as TabKey) || undefined;
 const sheetPilihan = KUMPULAN_SHEET[kategoriAktif] || { nama: kategoriAktif.toUpperCase(), id: "" };
 let currentCategoryName = sheetPilihan.nama;

 const SHEET_NAME = "Input Skor!A:ZZ";
 const API_KEY = process.env.GOOGLE_API_KEY;
 const targetGoogleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetPilihan.id}/values/${SHEET_NAME}?key=${API_KEY}`;

 let parsedPesertaData: PesertaData[] = [];
 let parsedPendaftarData: PendaftarData[] = [];
 let parsedEliminasiData: PesertaData[] = [];
 let parsedAduanData: BracketData | null = null;
 let showEliminasi = false;
 let showAduan = false;

  const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
  let vpsStageConfig: { showKualifikasi: boolean; showEliminasi: boolean; showAduan: boolean } | null = null;
  let dynamicCategories: Array<{ slug: string; name: string }> = [];
  let localDataLoaded = false;

  // 🚀 PRIORITAS 1: Ambil data langsung dari sangsakala-api (PostgreSQL VPS Single Source of Truth)
  try {
   const eventParam = currentEventSlug ? `?event=${encodeURIComponent(currentEventSlug)}` : "";
   const res = await fetch(`${API_URL}/scores/viewer/${kategoriAktif}${eventParam}`, {
    cache: "no-store",
   });
   if (res.ok) {
    const json = await res.json();
    if (json.success) {
     parsedPendaftarData = json.parsedPendaftarData || [];
     parsedPesertaData = json.parsedPesertaData || [];
     parsedEliminasiData = json.parsedEliminasiData || [];
     parsedAduanData = json.parsedAduanData || null;
     showKualifikasi = Boolean(json.category.showKualifikasi);
     showEliminasi = Boolean(json.category.showEliminasi);
     showAduan = Boolean(json.category.showAduan);
     vpsStageConfig = { showKualifikasi, showEliminasi, showAduan };
     if (Array.isArray(json.categories) && json.categories.length > 0) {
      dynamicCategories = json.categories.map((c: any) => ({ slug: c.slug, name: c.name }));
     }
     if (json.category?.name) {
      currentCategoryName = json.category.name;
     } else {
      const foundInDyn = dynamicCategories.find((c: any) => c.slug === kategoriAktif);
      if (foundInDyn) currentCategoryName = foundInDyn.name;
     }
     if (json.event) {
      if (json.event.name) currentEventName = json.event.name;
      if (json.event.venue) currentEventLocation = json.event.venue;
      if (json.event.dateStart) currentEventDate = json.event.dateStart;
     }
     localDataLoaded = true;
    }
   }
  } catch (err: any) {
   console.warn(`[score-viewer] ⚠️ Local API error (${err.message}), beralih ke fallback Google Sheets...`);
  }

 if (!localDataLoaded) {
  try {
   const cacheKey = `skor-${kategoriAktif}`;
   const data = await fetchWithRetry(targetGoogleUrl, cacheKey);


  if (data.values && data.values.length > 3) {
   const rawData = data.values;
   const row1 = rawData[0] || [];
   const row2 = rawData[1] || [];

   // --- KUALIFIKASI & ELIMINASI ---
   let colGelombang = -1,
    colBantalan = -1,
    colNama = -1,
    colKontingen = -1,
    colIdPeserta = -1;

   // Cari kolom statis Kualifikasi di Baris 2 (atau Baris 1)
   for (let i = 0; i < 10; i++) {
    const cell1 = row1[i] ? row1[i].toString().trim() : "";
    const cell2 = row2[i] ? row2[i].toString().trim() : "";
    const cell = cell2 || cell1;

    if (cell === "Gelombang") colGelombang = i;
    if (
     cell === "Bantalan" ||
     cell === "No Bantalan" ||
     cell === "No. Bantalan"
    )
     colBantalan = i;
    if (cell === "Nama Peserta") colNama = i;
    if (cell === "Asal Kontingen" || cell === "Klub") colKontingen = i;
    if (cell === "ID Peserta") colIdPeserta = i;
   }

   // Fallback jika tidak ketemu
   if (colGelombang === -1) colGelombang = 0;
   if (colBantalan === -1) colBantalan = 1;
   if (colNama === -1) colNama = Math.max(0, colIdPeserta + 1, colBantalan + 1);
   if (colKontingen === -1) colKontingen = colNama + 1;

   let colTotalSkor = -1,
    colRank = -1;
   const rambahanCols: {startIndex: number; endIndex: number; nomor: number}[] =
    [];
   let currentRambahan = -1,
    currentStartIndex = -1;

   let elimColGelombang = -1,
    elimColBantalan = -1,
    elimColNama = -1,
    elimColKontingen = -1;
   let elimColTotalSkor = -1,
    elimColRank = -1;
   const elimRambahanCols: {
    startIndex: number;
    endIndex: number;
    nomor: number;
   }[] = [];
   let elimCurrentRambahan = -1,
    elimCurrentStartIndex = -1;
   let eliminasiStartIndex = -1;
   let aduanStartIndex = -1;
   let baganSize = 0;

   // Deteksi posisi Eliminasi dan Aduan di baris 1
   for (let i = 0; i < row1.length; i++) {
    const cell = row1[i] ? row1[i].toString().trim() : "";
    if (cell === "ELIMINASI") eliminasiStartIndex = i;
    if (cell.startsWith("ADUAN BAGAN ")) {
     aduanStartIndex = i;
     baganSize = parseInt(cell.replace("ADUAN BAGAN ", ""), 10);
    }
   }

   // --- BACA FEATURE FLAG DARI KOLOM GAP (FALLBACK JIKA VPS OFFLINE) ---
   if (!vpsStageConfig) {
    const isTrue = (v: unknown) =>
     v === true || String(v).toUpperCase() === "TRUE" || v === 1 || v === "1";

    const isZero = (v: unknown) =>
     v === 0 || String(v).toUpperCase() === "FALSE" || v === "0";

    if (eliminasiStartIndex > 0) {
     const gapIdx = eliminasiStartIndex - 1;
     for (let r = 0; r < 3; r++) {
      if (isTrue(rawData[r]?.[gapIdx])) {
       showEliminasi = true;
       break;
      }
      if (isZero(rawData[r]?.[gapIdx])) {
       showKualifikasi = false;
       console.log(showKualifikasi);
       break;
      }
     }
    }
    if (aduanStartIndex > 0) {
     const gapIdx = aduanStartIndex - 1;
     for (let r = 0; r < 3; r++) {
      if (isTrue(rawData[r]?.[gapIdx])) {
       showAduan = true;
       break;
      }
     }
    }
   }

   // Parsing Row 2 Kualifikasi
   for (let i = 0; i < row2.length; i++) {
    const cell = row2[i] ? row2[i].toString().trim() : "";
    if (cell === "Total Skor" && colTotalSkor === -1) colTotalSkor = i;
    if (cell === "Rank" && colRank === -1) colRank = i;
    if (cell.startsWith("Rambahan ")) {
     const num = parseInt(cell.replace("Rambahan ", ""), 10);
     if (!isNaN(num)) {
      currentRambahan = num;
      currentStartIndex = i;
     }
    } else if (cell.startsWith("Total R") && currentRambahan !== -1) {
     const num = parseInt(cell.replace("Total R", ""), 10);
     if (num === currentRambahan) {
      rambahanCols.push({
       nomor: currentRambahan,
       startIndex: currentStartIndex,
       endIndex: i,
      });
      currentRambahan = -1;
     }
    }
   }

   // Parsing Row 2 Eliminasi
   if (eliminasiStartIndex !== -1) {
    for (let i = eliminasiStartIndex; i < row2.length; i++) {
     const cell = row2[i] ? row2[i].toString().trim() : "";
     if (cell === "Gelombang" && elimColGelombang === -1) elimColGelombang = i;
     if (cell === "No. Bantalan" && elimColBantalan === -1) elimColBantalan = i;
     if (cell === "Nama Peserta" && elimColNama === -1) elimColNama = i;
     if (cell === "Asal Kontingen" && elimColKontingen === -1)
      elimColKontingen = i;
     if (cell === "Total Skor" && elimColTotalSkor === -1) elimColTotalSkor = i;
     if (cell === "Rank Eliminasi" && elimColRank === -1) elimColRank = i;
     if (cell.startsWith("Elim Rambahan ")) {
      const num = parseInt(cell.replace("Elim Rambahan ", ""), 10);
      if (!isNaN(num)) {
       elimCurrentRambahan = num;
       elimCurrentStartIndex = i;
      }
     } else if (cell.startsWith("Total R") && elimCurrentRambahan !== -1) {
      const num = parseInt(cell.replace("Total R", ""), 10);
      if (num === elimCurrentRambahan) {
       elimRambahanCols.push({
        nomor: elimCurrentRambahan,
        startIndex: elimCurrentStartIndex,
        endIndex: i,
       });
       elimCurrentRambahan = -1;
      }
     }
    }
   }

   // --- ADUAN PARSING ---
   if (aduanStartIndex !== -1 && !isNaN(baganSize) && baganSize > 0) {
    const roundNamesAll = [
     "Babak 1/32",
     "Babak 1/16",
     "Babak 1/8",
     "Quarter Final",
     "Semi Final",
     "Final",
    ];
    const rounds: BracketRound[] = [];
    let juara3Match: BracketMatch | undefined;

    const roundCols: {title: string; labelCol: number; nameCol: number}[] = [];
    for (let i = aduanStartIndex; i < row2.length; i++) {
     const cell = row2[i] ? row2[i].toString().trim() : "";
     if (roundNamesAll.includes(cell)) {
      roundCols.push({title: cell, labelCol: i, nameCol: i + 2});
     }
    }

    const allRows = rawData;
    const startRowIdx = 4;

    const extractParticipant = (
     nameRowIdx: number,
     labelCol: number,
     nameCol: number,
    ): BracketParticipant | null => {
     const nameRow = allRows[nameRowIdx] || [];
     const kontingenRow = allRows[nameRowIdx + 1] || [];
     const rawLabel = nameRow[labelCol]
      ? nameRow[labelCol].toString().trim()
      : "";
     const rawName = nameRow[nameCol] ? nameRow[nameCol].toString().trim() : "";
     if (rawLabel.includes("PEREBUTAN") || rawLabel.includes("JUARA"))
      return null;
     const kontingen = kontingenRow[nameCol]
      ? kontingenRow[nameCol].toString().trim()
      : "";
     const details: ArrowDetail[] = [];
     let totalScore = "0";
     let detailCol = nameCol + 1;
     while (detailCol < nameRow.length) {
      const header = nameRow[detailCol]
       ? nameRow[detailCol].toString().trim()
       : "";
      if (!header) break;
      const val = kontingenRow[detailCol]
       ? kontingenRow[detailCol].toString().trim()
       : "";
      details.push({header, value: val});
      if (header === "SO") {
       const scoreRaw = nameRow[detailCol + 1]
        ? nameRow[detailCol + 1].toString().trim()
        : "";
       const scoreFromNext = kontingenRow[detailCol + 1]
        ? kontingenRow[detailCol + 1].toString().trim()
        : "";
       totalScore = scoreRaw || scoreFromNext || "0";
       break;
      }
      detailCol++;
     }
     return {
      label: rawLabel,
      name: rawName,
      kontingen,
      totalScore,
      details,
      isWinner: false,
     };
    };

    const determineWinner = (
     p1: BracketParticipant,
     p2: BracketParticipant,
    ): number => {
     const n1 = p1.name?.trim() || "";
     const n2 = p2.name?.trim() || "";

     // 1. Cek BYE
     if (n1 === "BYE" && n2 && n2 !== "BYE") return 1;
     if (n2 === "BYE" && n1 && n1 !== "BYE") return 0;
     if (!n1 || !n2 || n1 === "BYE" || n2 === "BYE") return -1;

     const s1 = parseInt(p1.totalScore, 10) || 0;
     const s2 = parseInt(p2.totalScore, 10) || 0;

     // 2. Skor dua-duanya 0 -> match belum jalan
     if (s1 === 0 && s2 === 0) return -1;

     // 3. Bandingkan Total Skor
     if (s1 > s2) return 0;
     if (s2 > s1) return 1;

     // 4. Head to Head tie-breaker 1: Jumlah "+" (X/10+)
     const countPlus = (p: BracketParticipant) =>
      p.details.filter(
       (d) =>
        d.header !== "SO" &&
        !d.header.startsWith("R") &&
        (d.value.trim() === "+" || d.value.trim().toUpperCase() === "X"),
      ).length;
     const plus1 = countPlus(p1);
     const plus2 = countPlus(p2);
     if (plus1 > plus2) return 0;
     if (plus2 > plus1) return 1;

     // 5. Head to Head tie-breaker 2: Jumlah 6
     const countVal = (p: BracketParticipant, target: string) =>
      p.details.filter(
       (d) =>
        d.header !== "SO" &&
        !d.header.startsWith("R") &&
        d.value.trim() === target,
      ).length;
     const c6_1 = countVal(p1, "6");
     const c6_2 = countVal(p2, "6");
     if (c6_1 > c6_2) return 0;
     if (c6_2 > c6_1) return 1;

     // 6. Head to Head tie-breaker 3: Jumlah 5
     const c5_1 = countVal(p1, "5");
     const c5_2 = countVal(p2, "5");
     if (c5_1 > c5_2) return 0;
     if (c5_2 > c5_1) return 1;

     // 7. Head to Head tie-breaker 4: Shoot-Off (SO)
     const getSO = (p: BracketParticipant) => {
      const soDetail = p.details.find((d) => d.header === "SO");
      if (!soDetail) return 0;
      if (
       soDetail.value.trim() === "+" ||
       soDetail.value.trim().toUpperCase() === "X"
      )
       return 10;
      return parseInt(soDetail.value, 10) || 0;
     };
     const so1 = getSO(p1);
     const so2 = getSO(p2);
     if (so1 > so2) return 0;
     if (so2 > so1) return 1;

     return -1;
    };

    const makeMatch = (
     p1: BracketParticipant | null,
     p2: BracketParticipant | null,
     id: string,
    ): BracketMatch => {
     const participants: BracketParticipant[] = [
      p1 || {
       label: "",
       name: "",
       kontingen: "",
       totalScore: "0",
       details: [],
       isWinner: false,
      },
      p2 || {
       label: "",
       name: "",
       kontingen: "",
       totalScore: "0",
       details: [],
       isWinner: false,
      },
     ];
     return {id, participants};
    };

    let j3p1: BracketParticipant | null = null;
    let j3p2: BracketParticipant | null = null;

    roundCols.forEach((rCol) => {
     const matches: BracketMatch[] = [];
     let currentP1: BracketParticipant | null = null;

     for (let rIdx = startRowIdx; rIdx < allRows.length; rIdx++) {
      const labelCell = allRows[rIdx][rCol.labelCol]
       ? allRows[rIdx][rCol.labelCol].toString().trim()
       : "";

      // Skip header/empty labels or display boxes
      if (
       !labelCell ||
       labelCell.includes("PEREBUTAN") ||
       labelCell.includes("JUARA") ||
       labelCell.includes("Champion")
      ) {
       continue;
      }

      const p = extractParticipant(rIdx, rCol.labelCol, rCol.nameCol);

      if (labelCell.startsWith("J3-")) {
       // It's the Juara 3 match!
       if (!j3p1) j3p1 = p;
       else j3p2 = p;
      } else {
       // Regular Match
       if (!currentP1) {
        currentP1 = p;
       } else {
        matches.push(
         makeMatch(currentP1, p, `${rCol.title}-${matches.length}`),
        );
        currentP1 = null;
       }
      }

      // Skip the kontingen row so we don't parse it as a label by mistake
      rIdx++;
     }

     if (matches.length > 0 || rCol.title === "Final") {
      rounds.push({title: rCol.title, matches});
     }
    });

    if (j3p1 || j3p2) {
     juara3Match = makeMatch(j3p1, j3p2, "juara3");
    }

    let championName = "",
     championKontingen = "",
     juara2Name = "",
     juara2Kontingen = "",
     juara3Name = "",
     juara3Kontingen = "";

    // Scan box JUARA 1, JUARA 2, JUARA 3 dari spreadsheet
    for (let r = 0; r < allRows.length; r++) {
     const row = allRows[r] || [];
     for (let c = aduanStartIndex; c < row.length; c++) {
      const val = row[c] ? row[c].toString().trim().toUpperCase() : "";
      if (val === "JUARA 1" || val === "CHAMPION" || val === "JUARA I") {
       const n =
        allRows[r + 1]?.[c + 1]?.toString().trim() ||
        allRows[r + 1]?.[c]?.toString().trim() ||
        "";
       const k =
        allRows[r + 2]?.[c + 1]?.toString().trim() ||
        allRows[r + 2]?.[c]?.toString().trim() ||
        "";
       if (n && n !== "—" && n !== "BYE" && !n.includes("JUARA")) {
        championName = n;
        championKontingen = k;
       }
      } else if (val === "JUARA 2" || val === "JUARA II") {
       const n =
        allRows[r + 1]?.[c + 1]?.toString().trim() ||
        allRows[r + 1]?.[c]?.toString().trim() ||
        "";
       const k =
        allRows[r + 2]?.[c + 1]?.toString().trim() ||
        allRows[r + 2]?.[c]?.toString().trim() ||
        "";
       if (n && n !== "—" && n !== "BYE" && !n.includes("JUARA")) {
        juara2Name = n;
        juara2Kontingen = k;
       }
      } else if (val === "JUARA 3" || val === "JUARA III") {
       const n =
        allRows[r + 1]?.[c + 1]?.toString().trim() ||
        allRows[r + 1]?.[c]?.toString().trim() ||
        "";
       const k =
        allRows[r + 2]?.[c + 1]?.toString().trim() ||
        allRows[r + 2]?.[c]?.toString().trim() ||
        "";
       if (n && n !== "—" && n !== "BYE" && !n.includes("JUARA")) {
        juara3Name = n;
        juara3Kontingen = k;
       }
      }
     }
    }

    // POST-PROCESSING: Tentukan isWinner untuk setiap match
    // Memprioritaskan data siapa yang lolos di babak selanjutnya dari Spreadsheet,
    // dengan fallback ke rumus Head to Head (+, 6, 5, SO).
    rounds.forEach((round, rIdx) => {
     round.matches.forEach((match, mIdx) => {
      const [p1, p2] = match.participants;
      let winnerDetermined = false;

      // 1. Cek siapa yang maju ke babak berikutnya di spreadsheet
      if (rIdx < rounds.length - 1) {
       const nextRoundMatch = rounds[rIdx + 1]?.matches[Math.floor(mIdx / 2)];
       const advancedParticipant = nextRoundMatch?.participants[mIdx % 2];
       const advancedName = advancedParticipant?.name?.trim();
       if (advancedName && advancedName !== "BYE") {
        if (p1.name?.trim() === advancedName) {
         p1.isWinner = true;
         p2.isWinner = false;
         winnerDetermined = true;
        } else if (p2.name?.trim() === advancedName) {
         p2.isWinner = true;
         p1.isWinner = false;
         winnerDetermined = true;
        }
       }
      } else {
       // Babak Final: Cocokkan dengan Juara 1 dari spreadsheet
       if (championName) {
        if (p1.name?.trim() === championName.trim()) {
         p1.isWinner = true;
         p2.isWinner = false;
         winnerDetermined = true;
        } else if (p2.name?.trim() === championName.trim()) {
         p2.isWinner = true;
         p1.isWinner = false;
         winnerDetermined = true;
        }
       }
      }

      // 2. Fallback evaluasi rumus Head to Head spreadsheet jika belum ditentukan
      if (!winnerDetermined) {
       const winIdx = determineWinner(p1, p2);
       if (winIdx === 0) {
        p1.isWinner = true;
        p2.isWinner = false;
        if (rIdx === rounds.length - 1 && !championName) {
         championName = p1.name;
         championKontingen = p1.kontingen;
         juara2Name = p2.name;
         juara2Kontingen = p2.kontingen;
        }
       } else if (winIdx === 1) {
        p2.isWinner = true;
        p1.isWinner = false;
        if (rIdx === rounds.length - 1 && !championName) {
         championName = p2.name;
         championKontingen = p2.kontingen;
         juara2Name = p1.name;
         juara2Kontingen = p1.kontingen;
        }
       }
      }
     });
    });

    // Tentukan pemenang Perebutan Juara 3
    if (juara3Match) {
     let j3Determined = false;
     if (juara3Name) {
      if (juara3Match.participants[0].name?.trim() === juara3Name.trim()) {
       juara3Match.participants[0].isWinner = true;
       juara3Match.participants[1].isWinner = false;
       j3Determined = true;
      } else if (juara3Match.participants[1].name?.trim() === juara3Name.trim()) {
       juara3Match.participants[1].isWinner = true;
       juara3Match.participants[0].isWinner = false;
       j3Determined = true;
      }
     }
     if (!j3Determined) {
      const winIdx = determineWinner(
       juara3Match.participants[0],
       juara3Match.participants[1],
      );
      if (winIdx === 0) {
       juara3Match.participants[0].isWinner = true;
       juara3Match.participants[1].isWinner = false;
       if (!juara3Name) {
        juara3Name = juara3Match.participants[0].name;
        juara3Kontingen = juara3Match.participants[0].kontingen;
       }
      } else if (winIdx === 1) {
       juara3Match.participants[1].isWinner = true;
       juara3Match.participants[0].isWinner = false;
       if (!juara3Name) {
        juara3Name = juara3Match.participants[1].name;
        juara3Kontingen = juara3Match.participants[1].kontingen;
       }
      }
     }
    }

    parsedAduanData = {
     baganSize,
     rounds,
     juara3Match,
     championName,
     championKontingen,
     juara2Name,
     juara2Kontingen,
     juara3Name,
     juara3Kontingen,
    };
   }

   // --- EXTRACT DATA BARIS KUALIFIKASI & ELIMINASI ---
   
     let dataStartIndex = 2;
     for (let r = 1; r < 5; r++) {
       const rowId = rawData[r] && rawData[r][colIdPeserta] ? rawData[r][colIdPeserta].toString().trim() : "";
       if (rowId.startsWith("P-") || (rowId !== "" && rowId !== "ID Peserta")) {
         dataStartIndex = r;
         break;
       }
     }
     const dataRows = rawData.slice(dataStartIndex);

   for (let i = 0; i < dataRows.length; i++) {
    const row = dataRows[i];
    const nama = row[colNama] ? row[colNama].toString().trim() : "";
    if (nama && nama !== "-") {
     const rambahanData: RambahanData[] = rambahanCols.map((rCol) => {
      const arrows = [];
      for (let c = rCol.startIndex; c < rCol.endIndex; c++)
       arrows.push(row[c] || "");
      return {
       nomor: rCol.nomor,
       arrows,
       totalRambahan: row[rCol.endIndex] || "0",
      };
     });
     parsedPesertaData.push({
      gelombang: row[colGelombang] || "",
      bantalan: row[colBantalan] || "",
      nama: nama,
      kontingen: row[colKontingen] || "",
      totalSkor: colTotalSkor !== -1 ? row[colTotalSkor] || "0" : "0",
      rank: colRank !== -1 ? row[colRank] || "-" : "-",
      rambahanData,
     });
    }

    if (eliminasiStartIndex !== -1 && elimColNama !== -1) {
     const elimNama = row[elimColNama]
      ? row[elimColNama].toString().trim()
      : "";
     if (elimNama && elimNama !== "-") {
      const elimRambahanData: RambahanData[] = elimRambahanCols.map((rCol) => {
       const arrows = [];
       for (let c = rCol.startIndex; c < rCol.endIndex; c++)
        arrows.push(row[c] || "");
       return {
        nomor: rCol.nomor,
        arrows,
        totalRambahan: row[rCol.endIndex] || "0",
       };
      });
      parsedEliminasiData.push({
       gelombang: elimColGelombang !== -1 ? row[elimColGelombang] || "" : "",
       bantalan: elimColBantalan !== -1 ? row[elimColBantalan] || "" : "",
       nama: elimNama,
       kontingen: elimColKontingen !== -1 ? row[elimColKontingen] || "" : "",
       totalSkor: elimColTotalSkor !== -1 ? row[elimColTotalSkor] || "0" : "0",
       rank: elimColRank !== -1 ? row[elimColRank] || "-" : "-",
       rambahanData: elimRambahanData,
      });
     }
    }
   }
   // --- TAMBAHAN LOGIKA CEK RANK SAMA (TIE CHECK) ---
   const checkAndFormatRank = (data: PesertaData[]) => {
    const rankCounts: Record<string, number> = {};

    // 1. Hitung frekuensi kemunculan tiap angka rank
    data.forEach((p) => {
     if (p.rank && p.rank !== "-" && p.rank !== "") {
      rankCounts[p.rank] = (rankCounts[p.rank] || 0) + 1;
     }
    });

    // 2. Ubah teks rank jika frekuensinya lebih dari 1
    return data.map((p) => {
     if (p.rank && p.rank !== "-" && p.rank !== "" && rankCounts[p.rank] > 1) {
      return {...p, rank: "⏳"}; // Teks ini bisa kamu ubah sesuai selera (misal: "TBD" atau "Belum ditentukan")
     }
     return p;
    });
   };

   // Terapkan fungsi ke data Kualifikasi dan Eliminasi
   parsedPesertaData = checkAndFormatRank(parsedPesertaData);
   if (parsedEliminasiData.length > 0) {
    parsedEliminasiData = checkAndFormatRank(parsedEliminasiData);
   }
   // ------------------------------------------------

   // Tentukan tab aktif setelah mengetahui status showKualifikasi
   if (!tabAktif) {
    tabAktif = showKualifikasi ? "kualifikasi" : "daftarpeserta";
   }

   // --- FETCH DATA PENDAFTAR JIKA TAB AKTIF ---
   if (tabAktif === "daftarpeserta") {
    const urlPendaftarTarget = `https://sheets.googleapis.com/v4/spreadsheets/${sheetPilihan.id}/values/Data Pendaftar!A:Z?key=${API_KEY}`;
    const pendaftarCacheKey = `pendaftar-${kategoriAktif}`;
    const dataPend = await fetchWithRetry(urlPendaftarTarget, pendaftarCacheKey);

    if (dataPend && dataPend.values && dataPend.values.length > 1) {
     const rawPend = dataPend.values;
     const headers = rawPend[0] || [];

     let cUrut = -1,
      cNama = -1,
      cKontingen = -1,
      cSekolah = -1,
      cGel = -1,
      cBan = -1,
      cTgt = -1;
     for (let i = 0; i < headers.length; i++) {
      const h = headers[i]?.toString().trim().toLowerCase() || "";
      if (h.includes("no. urut") || h.includes("no urut")) cUrut = i;
      if (h === "name" || h.includes("nama atlet") || h === "nama") cNama = i;
      if (h.includes("asal kontingen") || h === "klub") cKontingen = i;
      if (h.includes("asal sekolah")) cSekolah = i;
      if (h === "gelombang") cGel = i;
      if (h.includes("no bantalan") || h === "bantalan") cBan = i;
      if (h.includes("face target") || h === "target") cTgt = i;
     }

     const dataRowsPend = rawPend.slice(1);
     for (let i = 0; i < dataRowsPend.length; i++) {
      const row = dataRowsPend[i];
      const nama = row[cNama] ? row[cNama].toString().trim() : "";
      if (nama && nama !== "-") {
       const gelombang = cGel !== -1 ? row[cGel] || "" : "";
       const ban = cBan !== -1 ? row[cBan] || "" : "";
       const tgt = cTgt !== -1 ? row[cTgt] || "" : "";
        let bt = "";
        let gbt = "";
        if (ban && tgt) {
         bt = `${ban}${tgt}`;
        } else if (ban) {
         bt = ban;
        }
        if (gelombang && bt) {
         gbt = `${gelombang}-${bt}`;
        }
        parsedPendaftarData.push({
         originalIndex: i,
         noUrut: cUrut !== -1 ? row[cUrut] || "" : "",
         nama,
         kontingen: cKontingen !== -1 ? row[cKontingen] || "" : "",
         sekolah: cSekolah !== -1 ? row[cSekolah] || "" : "",
         gelombang,
         bt,
         gbt,
        });
      }
     }
    }
   }
   }
  } catch (error) {
   console.error("Gagal mengambil data:", error);
  }
 }

 if (!tabAktif) {
  tabAktif = showKualifikasi ? "kualifikasi" : "daftarpeserta";
 }

 return (
  <main className="font-sans min-h-screen bg-gray-100 pb-12">
   {/* HEADER */}
   <header className="bg-black text-white px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-6 border-b-4 border-red-600">
    <div className="flex-1 text-center md:text-left">
     <h1 className="text-2xl md:text-3xl font-bold mb-2">
      {currentCategoryName} - {currentEventName}
     </h1>
     <p className="text-sm md:text-base font-semibold">{currentEventDate}</p>
     <p className="text-sm md:text-base">
      {currentEventLocation}
     </p>
    </div>

    {/* LOGO */}
    <div className="flex items-center gap-4">
     <img
      src="/kormi.png"
      alt="Logo KORMI"
      className="h-16 md:h-20 object-contain"
     />
     <img
      src="/fespatigarut.png"
      alt="Logo Fespati"
      className="h-16 md:h-20 object-contain"
     />
     {!currentEventName.toLowerCase().includes("selekcab") && !currentEventName.toLowerCase().includes("scoring day") && (
      <img
       src="/indonesia-horsebow-competition-2026.png"
       alt="Logo Indonesia Horsebow Competition 2026"
       className="h-20 md:h-24 object-contain"
      />
     )}
    </div>
   </header>

   <div className="max-w-7xl mx-auto px-4 mt-6">
    {/* SPONSOR */}
    {!isSelekcab && <SponsorMarquee />}

    {/* TOMBOL KATEGORI & TABEL SCORE */}
    {(() => {
      const rightMostUnlockedTab = showAduan ? "aduan" : (showEliminasi ? "eliminasi" : (showKualifikasi ? "kualifikasi" : "daftarpeserta"));
      return (
        <>
          <CategorySwitcher
            activeKategori={kategoriAktif}
            activeTab={tabAktif || rightMostUnlockedTab}
            categories={dynamicCategories}
          />
          <TabContainer
           kategoriAktif={kategoriAktif}
           initialTab={tabAktif || rightMostUnlockedTab}
           showKualifikasi={showKualifikasi}
           showEliminasi={showEliminasi}
           showAduan={showAduan}
           parsedPendaftarData={parsedPendaftarData}
           parsedPesertaData={parsedPesertaData}
           parsedEliminasiData={parsedEliminasiData}
           parsedAduanData={parsedAduanData}
          />
        </>
      );
    })()}

    {/* RANGKAIAN ACARA (DISEMBUNYIKAN SEMENTARA) */}
    {/* {!isSelekcab && (
     <div className="mt-10 mb-8">
      <EventTimeline title={currentEventName} />
     </div>
    )} */}
   </div>
   <LiveScoreSocket activeKategori={kategoriAktif} />
  </main>
 );
}

function LockedSection({label}: {label: string}) {
 return (
  <div className="p-12 flex flex-col items-center justify-center gap-4 bg-white shadow-lg border border-gray-200 rounded-lg">
   <div className="text-6xl">🔒</div>
   <h2 className="text-xl font-bold text-gray-700">{label} Belum Dibuka</h2>
   <p className="text-gray-500 text-sm text-center max-w-sm">
    Tahap ini belum dapat diakses publik. Silakan pantau terus untuk update
    hasil pertandingan.
   </p>
  </div>
 );
}
