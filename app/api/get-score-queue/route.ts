import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export const revalidate = 0; // Disable cache to always get fresh data

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin");

    // VERIFY PIN
    const isAuthorized = await verifyRole(pin || "", "data-entry");
    if (!isAuthorized) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid PIN" },
        { status: 401 }
      );
    }

    // Ambil antrean langsung dari sangsakala-api (PostgreSQL SSOT)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const host = req.headers.get("host") || "";
    const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
    const defaultEvent = isSelekcab
      ? "scoring-day-selekcab-garut-2026"
      : "indonesia-horsebow-competition-2026";
    const eventParam = searchParams.get("event") || searchParams.get("eventSlug") || defaultEvent;

    const apiRes = await fetch(`${API_URL}/queue?status=PENDING&event=${encodeURIComponent(eventParam)}&_t=${Date.now()}`, { cache: "no-store" });
    if (!apiRes.ok) {
      return NextResponse.json(
        { success: false, message: `sangsakala-api error: HTTP ${apiRes.status}` },
        { status: apiRes.status }
      );
    }

    const apiData = await apiRes.json();
    const items = (apiData.data || []).map((item: any) => {
      let photoUrl = item["URL Foto"] || item.photoUrl || "";
      if (photoUrl.includes("/uploads/")) {
        const idx = photoUrl.indexOf("/uploads/");
        photoUrl = photoUrl.substring(idx);
      }
      return {
        ...item,
        "URL Foto": photoUrl,
        photoUrl: photoUrl,
        queueId: item.queueId || item.id,
      };
    });

    return NextResponse.json({ success: true, data: items });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

