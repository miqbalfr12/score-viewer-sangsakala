import Link from "next/link";
import FadeIn from "./components/FadeIn";
import LiveScoreSocket from "./components/LiveScoreSocket";
import {KUMPULAN_SHEET} from "@/lib/constants";
import ScoreTable, {PesertaData, RambahanData} from "./components/ScoreTable";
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

type Props = {
 searchParams: Promise<{[key: string]: string | string[] | undefined}>;
};
type KategoriKey = keyof typeof KUMPULAN_SHEET;
type TabKey = "daftarpeserta" | "kualifikasi" | "eliminasi" | "aduan";

export default async function Home({searchParams}: Props) {
 const params = await searchParams;
 const kategoriAktif = (params.kategori as KategoriKey) || "u9-pa";
 let showKualifikasi = true;
 let tabAktif = (params.tab as TabKey) || undefined;
 const sheetPilihan = KUMPULAN_SHEET[kategoriAktif];

 if (!sheetPilihan) {
  return <div className="p-8 text-center">Kategori tidak ditemukan.</div>;
 }

 const SHEET_NAME = "Input Skor!A:ZZ";
 const API_KEY = process.env.GOOGLE_API_KEY;
 const targetGoogleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${sheetPilihan.id}/values/${SHEET_NAME}?key=${API_KEY}`;
 
 const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
 const proxyUrl = `${SOCKET_URL}/proxy?url=${encodeURIComponent(targetGoogleUrl)}`;

 let parsedPesertaData: PesertaData[] = [];
 let parsedPendaftarData: PendaftarData[] = [];
 let parsedEliminasiData: PesertaData[] = [];
 let parsedAduanData: BracketData | null = null;
 let showEliminasi = false;
 let showAduan = false;

 try {
  const res = await fetch(proxyUrl, {cache: "no-store"});
  const data = await res.json();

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

   // --- BACA FEATURE FLAG DARI KOLOM GAP ---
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
     const s1 = parseInt(participants[0].totalScore, 10) || 0;
     const s2 = parseInt(participants[1].totalScore, 10) || 0;
     if (s1 > s2) participants[0].isWinner = true;
     else if (s2 > s1) participants[1].isWinner = true;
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
     juara2Kontingen = "";
    const finalRound = rounds.find((r) => r.title === "Final");
    if (finalRound && finalRound.matches[0]) {
     const winner = finalRound.matches[0].participants.find((p) => p.isWinner);
     const loser = finalRound.matches[0].participants.find((p) => !p.isWinner);
     if (winner) {
      championName = winner.name;
      championKontingen = winner.kontingen;
     }
     if (loser && loser.name) {
      juara2Name = loser.name;
      juara2Kontingen = loser.kontingen;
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
    };
   }

   // --- EXTRACT DATA BARIS KUALIFIKASI & ELIMINASI ---
   const dataRows = rawData.slice(3);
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
    const proxyPendaftar = `${SOCKET_URL}/proxy?url=${encodeURIComponent(urlPendaftarTarget)}`;
    const resPend = await fetch(proxyPendaftar, {cache: "no-store"});
    const dataPend = await resPend.json();

    if (dataPend.values && dataPend.values.length > 1) {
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
       if (ban || tgt) {
        bt = `${ban}-${tgt}`;
       }
       parsedPendaftarData.push({
        originalIndex: i,
        noUrut: cUrut !== -1 ? row[cUrut] || "" : "",
        nama,
        kontingen: cKontingen !== -1 ? row[cKontingen] || "" : "",
        sekolah: cSekolah !== -1 ? row[cSekolah] || "" : "",
        gelombang,
        bt,
       });
      }
     }
    }
   }
  }
 } catch (error) {
  console.error("Gagal mengambil data:", error);
 }

 return (
  <main className="font-sans min-h-screen bg-gray-100 pb-12">
   {/* HEADER */}
   <header className="bg-black text-white px-8 py-6 flex flex-col md:flex-row justify-between items-center gap-6 border-b-4 border-red-600">
    <div className="flex-1 text-center md:text-left">
     <h1 className="text-2xl md:text-3xl font-bold mb-2">
      {sheetPilihan.nama} - Indonesia Horsebow Competition 2026
     </h1>
     <p className="text-sm md:text-base font-semibold">19 September 2026</p>
     <p className="text-sm md:text-base">
      Stadion Sepakbola Jayaraga, Kabupaten Garut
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
     <img
      src="/indonesia-horsebow-competition-2026.png"
      alt="Logo Indonesia Horsebow Competition 2026"
      className="h-20 md:h-24 object-contain"
     />
    </div>
   </header>

   <div className="max-w-7xl mx-auto px-4 mt-6">
    {/* TOMBOL KATEGORI */}
    <div className="flex flex-wrap gap-2 justify-center bg-white p-4 rounded-t-lg shadow-sm border border-gray-200 border-b-0">
     {Object.entries(KUMPULAN_SHEET).map(([kunci, info]) => {
      const isActive = kategoriAktif === kunci;
      return (
       <Link
        key={kunci}
        href={`/?kategori=${kunci}&tab=${tabAktif}`}
        className={`px-4 py-2 rounded-md font-semibold transition-colors text-sm ${
         isActive
          ? "bg-red-600 text-white shadow-md"
          : "bg-gray-100 text-gray-700 hover:bg-red-100 hover:text-red-700"
        }`}>
        {info.nama}
       </Link>
      );
     })}
    </div>

    {/* MENU TAB */}
    <div className="flex flex-wrap gap-2 mb-6 justify-center bg-white p-4 rounded-b-lg shadow-sm border border-gray-200 border-t border-gray-100 bg-gray-50">
     {!showKualifikasi && (
      <Link
       href={`/?kategori=${kategoriAktif}&tab=daftarpeserta`}
       className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
        tabAktif === "daftarpeserta"
         ? "border-red-600 bg-red-600 text-white shadow-md"
         : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
       }`}>
       Daftar Peserta
      </Link>
     )}
     {showKualifikasi ? (
      <Link
       href={`/?kategori=${kategoriAktif}&tab=kualifikasi`}
       className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
        tabAktif === "kualifikasi"
         ? "border-red-600 bg-red-600 text-white shadow-md"
         : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
       }`}>
       Kualifikasi
      </Link>
     ) : (
      <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
       🔒 Kualifikasi
      </span>
     )}
     {showEliminasi ? (
      <Link
       href={`/?kategori=${kategoriAktif}&tab=eliminasi`}
       className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
        tabAktif === "eliminasi"
         ? "border-red-600 bg-red-600 text-white shadow-md"
         : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
       }`}>
       Eliminasi
      </Link>
     ) : (
      <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
       🔒 Eliminasi
      </span>
     )}
     {showAduan ? (
      <Link
       href={`/?kategori=${kategoriAktif}&tab=aduan`}
       className={`px-6 py-2 rounded-full font-bold transition-all text-sm border-2 ${
        tabAktif === "aduan"
         ? "border-red-600 bg-red-600 text-white shadow-md"
         : "border-gray-300 bg-white text-gray-600 hover:border-red-400 hover:text-red-600"
       }`}>
       Aduan (Bagan)
      </Link>
     ) : (
      <span className="px-6 py-2 rounded-full font-bold text-sm border-2 border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed flex items-center gap-1.5 select-none">
       🔒 Aduan (Bagan)
      </span>
     )}
    </div>

    {/* RENDER KONTEN TAB */}
    <FadeIn animationKey={`${kategoriAktif}-${tabAktif}`}>
     {tabAktif === "daftarpeserta" ? (
      <DaftarPesertaTable data={parsedPendaftarData} />
     ) : tabAktif === "kualifikasi" && !showKualifikasi ? (
      <LockedSection label="Kualifikasi" />
     ) : tabAktif === "aduan" && showAduan ? (
      <TournamentBracket data={parsedAduanData} />
     ) : tabAktif === "aduan" && !showAduan ? (
      <LockedSection label="Aduan (Bagan)" />
     ) : tabAktif === "eliminasi" && !showEliminasi ? (
      <LockedSection label="Eliminasi" />
     ) : tabAktif === "eliminasi" && parsedEliminasiData.length === 0 ? (
      <div className="p-8 text-center text-gray-500 font-medium bg-white shadow-lg border border-gray-300 rounded-lg">
       Data Eliminasi belum tersedia atau belum digenerate di Spreadsheet.
      </div>
     ) : (
      <>
       <ScoreTable
        data={
         tabAktif === "eliminasi" ? parsedEliminasiData : parsedPesertaData
        }
        title={tabAktif === "eliminasi" ? "Eliminasi" : "Kualifikasi"}
       />
      </>
     )}
    </FadeIn>
   </div>
   <LiveScoreSocket />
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
