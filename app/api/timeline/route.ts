import {NextResponse} from "next/server";

export const revalidate = 60; // Cache for 60 seconds (Safe ISR)

const MASTER_SPREADSHEET_ID = "1IXJWpsUVXHJ0BOEfzyFypFzgXbssNgPBEpDVG23Gi_8";
const SOCKET_URL =
 process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
const API_KEY = process.env.GOOGLE_API_KEY;

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function getSmartStatusMapper() {
  const now = Date.now();
  const startOf19Sep = new Date("2026-09-19T00:00:00+07:00").getTime();

  // 1. Ambil Stage Locks dari API
  let stagesList: any[] = [];
  try {
    const resStages = await fetch(`${API_URL}/scores/stages`, { next: { revalidate: 15 } });
    if (resStages.ok) {
      const json = await resStages.json();
      if (json.success && Array.isArray(json.list)) {
        stagesList = json.list;
      }
    }
  } catch (err) {
    console.warn("[timeline] Could not fetch stages from API:", err);
  }

  const competitionCategories = stagesList.filter(
    (c) => !c.slug?.toLowerCase().includes("official") && !c.name?.toLowerCase().includes("official")
  );
  const nonU9Categories = competitionCategories.filter(
    (c) => !c.slug?.toLowerCase().includes("u9") && !c.name?.toLowerCase().includes("u9")
  );

  // 2. Ambil Status Acara dari Sangsakala Socket Server
  let socketState: any = {};
  try {
    const resSocket = await fetch(`${SOCKET_URL}/global-state`, { next: { revalidate: 15 } });
    if (resSocket.ok) {
      const json = await resSocket.json();
      if (json.success && json.state) {
        socketState = json.state;
      }
    }
  } catch (err) {
    console.warn("[timeline] Could not fetch global state from socket:", err);
  }

  const parseSocketState = (val: any): string => {
    if (val === "done" || val === true) return "selesai";
    if (val === "loading") return "berlangsung";
    return "akan-datang";
  };

  const statusTandingController = parseSocketState(socketState.tanding);
  const statusAduanController = parseSocketState(socketState.aduan);
  const statusUpp = parseSocketState(socketState.upp);
  const statusSertifikat = parseSocketState(socketState.sertifikat);

  const kualifikasiOpenCount = competitionCategories.filter((c) => Boolean(c.showKualifikasi)).length;
  const eliminasiOpenCount = nonU9Categories.filter((c) => Boolean(c.showEliminasi)).length;
  const aduanOpenCount = nonU9Categories.filter((c) => Boolean(c.showAduan)).length;

  let statusKualifikasi = "akan-datang";
  if (
    competitionCategories.length > 0 &&
    kualifikasiOpenCount >= competitionCategories.length &&
    (eliminasiOpenCount > 0 || aduanOpenCount > 0 || statusAduanController === "selesai")
  ) {
    statusKualifikasi = "selesai";
  } else if (kualifikasiOpenCount > 0) {
    statusKualifikasi = "berlangsung";
  }

  let statusEliminasi = "akan-datang";
  if (
    nonU9Categories.length > 0 &&
    eliminasiOpenCount >= nonU9Categories.length &&
    (aduanOpenCount > 0 || statusAduanController === "selesai")
  ) {
    statusEliminasi = "selesai";
  } else if (eliminasiOpenCount > 0) {
    statusEliminasi = "berlangsung";
  }

  let statusAduan = "akan-datang";
  if (statusAduanController === "selesai") {
    statusAduan = "selesai";
  } else if (aduanOpenCount > 0 || statusAduanController === "berlangsung") {
    statusAduan = "berlangsung";
  }

  // Status Pelaksanaan / Pertandingan: Prioritaskan langsung status dari Controller
  let statusPelaksanaan = statusTandingController;
  if (statusPelaksanaan === "akan-datang") {
    if (statusEliminasi === "selesai" && statusAduan === "selesai") {
      statusPelaksanaan = "selesai";
    } else if (statusKualifikasi === "berlangsung" || statusEliminasi === "berlangsung" || statusAduan === "berlangsung") {
      statusPelaksanaan = "berlangsung";
    }
  }

  return (judul: string, rawStatus: string): string => {
    const j = judul.toLowerCase();
    if (j.includes("pelaksanaan") || (j.includes("pertandingan") && !j.includes("hasil"))) {
      return statusPelaksanaan;
    }
    if (j.includes("kualifikasi")) {
      return statusKualifikasi;
    }
    if (j.includes("eliminasi")) {
      return statusEliminasi;
    }
    if (j.includes("aduan")) {
      return statusAduan;
    }
    if (j.includes("upp") || j.includes("upacara penerimaan piagam")) {
      return statusUpp;
    }
    if (j.includes("sertifikat")) {
      return statusSertifikat;
    }
    if (j.includes("pasca sanggah")) {
      return "selesai";
    }
    if (j.includes("technical meeting")) {
      return "selesai";
    }
    if (j.includes("pendaftaran") || j.includes("sanggah")) {
      return "selesai";
    }
    if (j.includes("pengumuman")) {
      return "selesai";
    }
    return rawStatus;
  };
}

export async function GET(request: Request) {
 try {
  const {searchParams} = new URL(request.url);
  const tampilDi = searchParams.get("tampil") || "semua";
  const applySmartStatus = await getSmartStatusMapper();

  // 1. PRIORITAS 1: Ambil dari sangsakala-api (PostgreSQL VPS < 5ms)
  try {
    const apiRes = await fetch(`${API_URL}/public/timeline`, {
      next: { revalidate: 15 },
    });
    if (apiRes.ok) {
      const json = await apiRes.json();
      if (json.success && Array.isArray(json.data)) {
        const filtered = json.data
          .filter((item: any) => {
            if (tampilDi === "semua") return true;
            const rowTampil = (item.tampilDi || "semua").toString().trim().toLowerCase();
            return rowTampil === "semua" || rowTampil === tampilDi;
          })
          .map((item: any) => ({
            ...item,
            status: applySmartStatus(item.judul || "", item.status || "akan-datang"),
          }));
        return NextResponse.json({ success: true, data: filtered, source: "database" });
      }
    }
  } catch (apiErr) {
    console.warn("[timeline] sangsakala-api error, fallback ke sheets:", apiErr);
  }

  // 2. FALLBACK DARURAT: Google Sheets
  const googleUrl = `https://sheets.googleapis.com/v4/spreadsheets/${MASTER_SPREADSHEET_ID}/values/Timeline Acara!A:Z?key=${API_KEY}`;
  const proxyUrl = `${SOCKET_URL}/proxy?url=${encodeURIComponent(googleUrl)}`;

  const res = await fetch(proxyUrl, {next: {revalidate: 15}});
  if (!res.ok) throw new Error(`Proxy error: ${res.status}`);

  const raw = await res.json();
  if (!raw.values || raw.values.length < 2) {
   return NextResponse.json({success: true, data: []});
  }

  const rows: string[][] = raw.values;
  const headers = rows[0].map((h: string) => h.toString().trim().toLowerCase());

  // Map header indices
  const col = (name: string) => headers.indexOf(name);
  const cNo = col("no");
  const cJudul = col("judul");
  const cMulai = col("tanggal mulai");
  const cSelesai = col("tanggal selesai");
  const cLink = col("link");
  const cIkon = col("ikon");
  const cStatus = col("status");
  const cTampil = col("tampil di");

  const timeline = rows
   .slice(1)
   .filter((row) => {
    if (!row[cJudul] || !row[cJudul].toString().trim()) return false;
    // Filter by tampilDi
    const rowTampil = (row[cTampil] || "semua").toString().trim().toLowerCase();
    if (tampilDi === "semua") return true;
    return rowTampil === "semua" || rowTampil === tampilDi;
   })
   .map((row) => {
    const judul = cJudul !== -1 ? (row[cJudul] || "").toString().trim() : "";

    // Smart Icon Mapping berdasarkan Judul (mencegah bug cache proxy 10 menit & tidak perlu repot isi sheet)
    let mappedIcon = "📅";
    const j = judul.toLowerCase();
    if (j.includes("pengumuman pendaftaran")) mappedIcon = "📢";
    else if (j.includes("hasil pendaftaran")) mappedIcon = "📋";
    else if (j.includes("pasca sanggah")) mappedIcon = "📜";
    else if (j.includes("pendaftaran")) mappedIcon = "📝";
    else if (j.includes("sanggah")) mappedIcon = "⚖️";
    else if (j.includes("technical meeting")) mappedIcon = "💻";
    else if (j.includes("pelaksanaan")) mappedIcon = "🏹";
    else if (j.includes("kualifikasi")) mappedIcon = "🎯";
    else if (j.includes("eliminasi")) mappedIcon = "🏹";
    else if (j.includes("aduan")) mappedIcon = "⚔️";
    else if (j.includes("upacara") || j.includes("upp")) mappedIcon = "🏆";
    else if (j.includes("sertifikat")) mappedIcon = "🏅";
    else
     mappedIcon = cIkon !== -1 ? (row[cIkon] || "📅").toString().trim() : "📅";

    const rawStatus =
     cStatus !== -1
      ? (row[cStatus] || "akan-datang").toString().trim().toLowerCase()
      : "akan-datang";

    return {
     no: cNo !== -1 ? (row[cNo] || "").toString().trim() : "",
     judul,
     tanggalMulai: cMulai !== -1 ? (row[cMulai] || "").toString().trim() : "",
     tanggalSelesai:
      cSelesai !== -1 ? (row[cSelesai] || "").toString().trim() : "",
     link: cLink !== -1 ? (row[cLink] || "").toString().trim() : "",
     ikon: mappedIcon,
     status: applySmartStatus(judul, rawStatus),
     tampilDi:
      cTampil !== -1
       ? (row[cTampil] || "semua").toString().trim().toLowerCase()
       : "semua",
    };
   });

  return NextResponse.json({success: true, data: timeline});
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
