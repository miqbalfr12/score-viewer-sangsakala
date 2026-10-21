import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const host = request.headers.get("host") || "";
    const isSelekcab = host.includes("selekcab") || host.includes("scoring-day");
    const defaultEvent = isSelekcab
      ? "scoring-day-selekcab-garut-2026"
      : "indonesia-horsebow-competition-2026";
    const eventSlug = searchParams.get("event") || defaultEvent;

    const socketUrl =
      process.env.NEXT_PUBLIC_SOCKET_URL || "https://socket.sangsakala.com";
    const res = await fetch(`${socketUrl}/global-state?event=${eventSlug}`, {
      cache: "no-store",
    });

    if (res.ok) {
      const json = await res.json().catch(() => ({}));
      return NextResponse.json({
        success: true,
        data: json.state || {},
      });
    }

    return NextResponse.json(
      { success: false, data: {} },
      { status: res.status }
    );
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}
