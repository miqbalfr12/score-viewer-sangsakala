import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export const revalidate = 0;

export async function GET(request: Request) {
  // ── Auth: PIN dikirim via header x-pin ──
  const pin = request.headers.get("x-pin") || "";
  const authorized = await verifyRole(pin, "validasi");
  if (!authorized) {
    return NextResponse.json(
      { success: false, message: "Akses ditolak. PIN tidak valid." },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(request.url);
  const host = request.headers.get("host") || "";
  const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
  const eventSlug = searchParams.get("event") || searchParams.get("eventSlug") || (isSelekcab ? "scoring-day-selekcab-garut-2026" : "indonesia-horsebow-competition-2026");

  try {
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const apiRes = await fetch(`${API_URL}/payments/pending?event=${eventSlug}`, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "x-pin": pin,
      },
      cache: "no-store",
    });

    if (apiRes.ok) {
      const apiData = await apiRes.json();
      return NextResponse.json(apiData);
    }

    const errData = await apiRes.json().catch(() => ({}));
    return NextResponse.json(
      { success: false, message: errData.message || "Gagal mengambil data pembayaran dari server." },
      { status: apiRes.status || 500 }
    );
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message || "Terjadi kesalahan internal server." },
      { status: 500 }
    );
  }
}
