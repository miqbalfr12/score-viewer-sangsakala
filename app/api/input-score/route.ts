import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin } = body;
    
    // VERIFY PIN
    const isAuthorized = await verifyRole(pin, "data-entry");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    const host = request.headers.get("host") || "";
    const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
    const defaultEvent = isSelekcab
      ? "scoring-day-selekcab-garut-2026"
      : "indonesia-horsebow-competition-2026";
    if (!body.eventSlug) {
      body.eventSlug = defaultEvent;
    }

    const clientIp =
      request.headers.get("x-forwarded-for") ||
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-real-ip") ||
      "";

    const apiRes = await fetch(`${API_URL}/scores/input`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(clientIp ? { "x-forwarded-for": clientIp } : {}),
      },
      body: JSON.stringify(body),
    });

    const apiData = await apiRes.json().catch(() => ({}));
    if (apiRes.ok) {
      return NextResponse.json({ success: true, message: apiData.message || "Skor berhasil dicatat!" });
    }

    return NextResponse.json(
      { success: false, message: apiData.message || "Gagal mencatat skor ke server." },
      { status: apiRes.status || 400 }
    );
  } catch (error: any) {
    console.error(`[input-score] ❌ Error:`, error.message);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
