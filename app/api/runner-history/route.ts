import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export const revalidate = 0; // Disable cache to always get fresh data

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin");

    // VERIFY PIN (Runner or Data Entry)
    const isRunner = await verifyRole(pin || "", "runner");
    const isDataEntry = await verifyRole(pin || "", "data-entry");
    if (!isRunner && !isDataEntry) {
      return NextResponse.json(
        { success: false, message: "Unauthorized: Invalid PIN" },
        { status: 401 }
      );
    }

    // Ambil history langsung dari sangsakala-api (PostgreSQL SSOT)
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
    const apiRes = await fetch(`${API_URL}/queue?status=ALL`, { cache: "no-store" });
    if (!apiRes.ok) {
      return NextResponse.json(
        { success: false, message: `sangsakala-api error: HTTP ${apiRes.status}` },
        { status: apiRes.status }
      );
    }

    const apiData = await apiRes.json();
    const historyList = (apiData.data || []).map((item: any) => {
      let photoUrl = item["URL Foto"] || item.photoUrl || "";
      if (photoUrl.includes("/uploads/")) {
        const idx = photoUrl.indexOf("/uploads/");
        photoUrl = photoUrl.substring(idx);
      }
      return {
        ...item,
        "URL Foto": photoUrl,
        photoUrl: photoUrl,
      };
    });

    // Sort descending by createdAt
    historyList.reverse();
    return NextResponse.json({ success: true, data: historyList });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
