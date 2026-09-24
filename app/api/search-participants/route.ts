import { NextResponse } from "next/server";
import { verifyRole } from "@/app/lib/auth";

export const revalidate = 0;

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const pin = searchParams.get("pin");
    const q = searchParams.get("q") || "";

    if (pin) {
      const isAuthorized = await verifyRole(pin, "data-entry");
      if (!isAuthorized) {
        return NextResponse.json(
          { success: false, message: "Unauthorized: Invalid PIN" },
          { status: 401 }
        );
      }
    }

    if (!q || q.trim().length < 2) {
      return NextResponse.json({ success: true, data: [] });
    }

    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
    const targetUrl = `${API_URL}/scores/search-participants?q=${encodeURIComponent(q.trim())}`;

    const res = await fetch(targetUrl, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json({ success: true, data: [] });
    }

    const data = await res.json();
    return NextResponse.json(data);
  } catch (err: any) {
    console.error("❌ [Search Participants Error]:", err);
    return NextResponse.json({ success: true, data: [] });
  }
}
