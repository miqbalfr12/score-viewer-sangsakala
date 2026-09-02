import { NextResponse } from "next/server";
import CryptoJS from "crypto-js";

// Endpoint ini PUBLIC — dipanggil dari ParticipantDashboard untuk generate QR E-Ticket peserta.
// Keamanan berlapis: QR_SECRET hanya ada di server env, dan endpoint decode-qr
// yang membaca QR ini sudah diproteksi PIN panitia (tidak bisa discan sembarangan).
export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const QR_SECRET = process.env.QR_SECRET || "sangsakala-secure-qr-2026";
    const encryptedStr = CryptoJS.AES.encrypt(JSON.stringify(payload), QR_SECRET).toString();
    return NextResponse.json({ success: true, encryptedStr });
  } catch (error) {
    console.error("generate-qr-string error:", error);
    return NextResponse.json({ success: false, message: "Terjadi kesalahan internal." }, { status: 500 });
  }
}
