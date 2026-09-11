import { NextRequest, NextResponse } from "next/server";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  try {
    const { path } = await params;
    if (!path || path.length === 0) {
      return new NextResponse("File path is required", { status: 400 });
    }

    const filePath = path.join("/");
    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";

    const targetUrl = `${API_URL}/uploads/${filePath}`;
    const res = await fetch(targetUrl, {
      cache: "no-store",
    });

    if (!res.ok) {
      return new NextResponse("File tidak ditemukan", { status: res.status });
    }

    const contentType = res.headers.get("content-type") || "image/jpeg";
    const arrayBuffer = await res.arrayBuffer();

    return new NextResponse(arrayBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=86400, stale-while-revalidate=43200",
      },
    });
  } catch (error: any) {
    console.error("[Uploads Proxy Error]:", error);
    return new NextResponse("Gagal memuat gambar dari server", { status: 500 });
  }
}
