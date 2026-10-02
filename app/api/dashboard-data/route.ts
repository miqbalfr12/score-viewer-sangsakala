import { NextResponse } from 'next/server';

const API_URL = process.env.SANGSAKALA_API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export const revalidate = 0;

export async function POST(request: Request) {
  try {
    const { id, eventSlug: bodySlug } = await request.json();
    if (!id) return NextResponse.json({ success: false, message: 'ID diperlukan' }, { status: 400 });

    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || "";
    const isSelekcab = host.toLowerCase().includes("selekcab") || host.toLowerCase().includes("scoring-day");
    const isIhc = host.toLowerCase().includes("indonesia-horsebow-competition") || host.toLowerCase().includes("ihc");
    const detectedSlug = bodySlug || (isSelekcab ? "scoring-day-selekcab-garut-2026" : (isIhc ? "indonesia-horsebow-competition-2026" : (host.includes(".") ? host.split(".")[0] : "")));

    const apiRes = await fetch(`${API_URL}/register/dashboard-data`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(detectedSlug ? { "x-event-slug": detectedSlug } : {}),
      },
      body: JSON.stringify({ id, eventSlug: detectedSlug }),
      cache: "no-store",
    });

    if (apiRes.ok) {
      const json = await apiRes.json();
      return NextResponse.json(json);
    }

    const errJson = await apiRes.json().catch(() => ({}));
    return NextResponse.json(
      { success: false, message: errJson.message || 'Data tidak ditemukan di database.' },
      { status: apiRes.status || 404 }
    );
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
