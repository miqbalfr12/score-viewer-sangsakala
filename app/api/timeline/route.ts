import {NextResponse} from "next/server";

export const revalidate = 60; // Cache for 60 seconds (Safe ISR)

const SOCKET_URL =
 process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

async function getSmartStatusMapper(eventSlug = "indonesia-horsebow-competition-2026") {
  const now = Date.now();
  const startOf19Sep = new Date("2026-09-19T00:00:00+07:00").getTime();

  // 1. Ambil Stage Locks dari API
  let stagesList: any[] = [];
  try {
    const resStages = await fetch(`${API_URL}/scores/stages?event=${eventSlug}`, { next: { revalidate: 15 } });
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
    const resSocket = await fetch(`${SOCKET_URL}/global-state?event=${eventSlug}`, { next: { revalidate: 15 } });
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
  const eventParam = searchParams.get("event") || "";
  const host = request.headers.get("host") || "";
  const isSelekcab = host.includes("selekcab") || host.includes("scoring-day") || eventParam.includes("selekcab");
  const eventSlug = eventParam || (isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026");
  const applySmartStatus = await getSmartStatusMapper(eventSlug);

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
    console.warn("[timeline] sangsakala-api error, menggunakan fallback statis:", apiErr);
  }

  // 2. FALLBACK STATIS: Jika sangsakala-api offline
  const defaultTimeline = [
    { no: "1", judul: "Pengumuman Pendaftaran", tanggalMulai: "01/08/2026", tanggalSelesai: "", link: "", ikon: "📢", status: "selesai", tampilDi: "semua" },
    { no: "2", judul: "Pendaftaran", tanggalMulai: "01/08/2026", tanggalSelesai: "17/09/2026", link: "", ikon: "📝", status: "berlangsung", tampilDi: "semua" },
    { no: "3", judul: "Pengumuman Hasil Pendaftaran", tanggalMulai: "10/09/2026", tanggalSelesai: "", link: "https://indonesia-horsebow-competition-2026.sangsakala.com/", ikon: "📋", status: "akan-datang", tampilDi: "semua" },
    { no: "4", judul: "Masa Sanggah Pendaftaran", tanggalMulai: "10/09/2026", tanggalSelesai: "17/09/2026", link: "", ikon: "⚖️", status: "berlangsung", tampilDi: "semua" },
    { no: "5", judul: "Technical Meeting Online", tanggalMulai: "17/09/2026", tanggalSelesai: "", link: "", ikon: "💻", status: "akan-datang", tampilDi: "semua" },
    { no: "6", judul: "Pengumuman Pasca Sanggah", tanggalMulai: "18/09/2026", tanggalSelesai: "", link: "", ikon: "📜", status: "akan-datang", tampilDi: "semua" },
    { no: "7", judul: "Pelaksanaan", tanggalMulai: "19/09/2026", tanggalSelesai: "", link: "", ikon: "🏹", status: "akan-datang", tampilDi: "semua" },
    { no: "8", judul: "Kualifikasi", tanggalMulai: "19/09/2026", tanggalSelesai: "", link: "", ikon: "🎯", status: "akan-datang", tampilDi: "semua" },
    { no: "9", judul: "Eliminasi", tanggalMulai: "19/09/2026", tanggalSelesai: "", link: "", ikon: "🏹", status: "akan-datang", tampilDi: "semua" },
    { no: "10", judul: "Aduan", tanggalMulai: "19/09/2026", tanggalSelesai: "", link: "", ikon: "⚔️", status: "akan-datang", tampilDi: "semua" },
    { no: "11", judul: "Upacara Penerimaan Piagam (UPP)", tanggalMulai: "19/09/2026", tanggalSelesai: "", link: "", ikon: "🏆", status: "akan-datang", tampilDi: "semua" },
    { no: "12", judul: "Sertifikat", tanggalMulai: "20/09/2026", tanggalSelesai: "", link: "", ikon: "🏅", status: "akan-datang", tampilDi: "semua" }
  ];

  const filtered = defaultTimeline
    .filter((item) => {
      if (tampilDi === "semua") return true;
      const rowTampil = (item.tampilDi || "semua").toString().trim().toLowerCase();
      return rowTampil === "semua" || rowTampil === tampilDi;
    })
    .map((item) => ({
      ...item,
      status: applySmartStatus(item.judul, item.status),
    }));

  return NextResponse.json({ success: true, data: filtered, source: "default" });
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
