import { NextResponse } from 'next/server';
import { verifyRole } from '@/app/lib/auth';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { pin, queueId, dataEntryName, reason } = body;

    const isAuthorized = await verifyRole(pin, "data-entry");
    if (!isAuthorized) {
      return NextResponse.json({ success: false, message: "Unauthorized: Invalid PIN" }, { status: 401 });
    }

    if (!queueId) {
      return NextResponse.json({ success: false, message: "Parameter queueId wajib diisi" }, { status: 400 });
    }

    const API_URL = process.env.SANGSAKALA_API_URL || "http://localhost:4000";
    const apiRes = await fetch(`${API_URL}/queue/${queueId}/skip`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin, dataEntryName, reason }),
    });

    const apiData = await apiRes.json();
    return NextResponse.json(apiData, { status: apiRes.status });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}
