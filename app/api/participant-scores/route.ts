import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";
import { POST as athleteScoresPOST } from "../athlete-scores/route";

export const revalidate = 0;

export { athleteScoresPOST as POST };

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin");
    const idPeserta = searchParams.get("idPeserta") || "";
    const kategori = searchParams.get("kategori") || "";
    const tahapan = searchParams.get("tahapan") || searchParams.get("tahap") || "KUALIFIKASI";
    const eventParam = searchParams.get("event") || searchParams.get("eventSlug") || "";
    const hostHeader = req.headers.get("x-forwarded-host") || req.headers.get("host") || "";

    // Verify access
    if (pin) {
      const isAuthorized = await verifyRole(pin, "data-entry");
      if (!isAuthorized) {
        return NextResponse.json(
          { success: false, message: "Unauthorized: Invalid PIN" },
          { status: 401 }
        );
      }
    }

    if (!idPeserta) {
      return NextResponse.json(
        { success: false, message: "idPeserta wajib diisi" },
        { status: 400 }
      );
    }

    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
    let targetUrl = `${API_URL}/scores/participant?idPeserta=${encodeURIComponent(
      idPeserta
    )}&kategori=${encodeURIComponent(kategori)}&tahapan=${encodeURIComponent(tahapan)}`;
    if (eventParam) {
      targetUrl += `&event=${encodeURIComponent(eventParam)}`;
    }

    const res = await fetch(targetUrl, {
      cache: "no-store",
      headers: {
        "x-forwarded-host": hostHeader,
      },
    });
    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      return NextResponse.json(
        { success: false, message: errorData.message || "Gagal mengambil skor peserta" },
        { status: res.status }
      );
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("❌ [API Participant Scores Error]:", err);
    return NextResponse.json(
      { success: false, message: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}
