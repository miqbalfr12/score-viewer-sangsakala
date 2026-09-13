import {NextResponse} from "next/server";
import CryptoJS from "crypto-js";
import { verifyRole } from "@/app/lib/auth";

export async function POST(req: Request) {
 try {
  const {encryptedData, pin} = await req.json();

  // 1. Verify PIN
  const isAuthorized = await verifyRole(pin, "absen");
  if (!isAuthorized) {
   return NextResponse.json(
    {success: false, message: "PIN Panitia tidak valid"},
    {status: 401},
   );
  }

  if (!encryptedData) {
   return NextResponse.json(
    {success: false, message: "Data QR tidak valid"},
    {status: 400},
   );
  }

  // 2. Decode QR Securely (dukung format AES terenkripsi maupun ID langsung)
  const QR_SECRET = process.env.QR_SECRET || "sangsakala-secure-qr-2026";
  let payload: any = null;

  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, QR_SECRET);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    if (decryptedString) {
      payload = JSON.parse(decryptedString);
    }
  } catch (e) {
    // bukan AES
  }

  // Fallback 1: Jika payload berupa JSON polos
  if (!payload) {
    try {
      const parsed = JSON.parse(encryptedData);
      if (parsed && (parsed.id || parsed.ID)) {
        payload = { id: parsed.id || parsed.ID, ...parsed };
      }
    } catch (e) {
      // bukan JSON polos
    }
  }

  // Fallback 2: Jika QR berisi teks ID polos (misal P-XXXXX)
  if (!payload && typeof encryptedData === "string" && encryptedData.trim().length > 0) {
    const cleanId = encryptedData.trim();
    if (cleanId.startsWith("P-") || cleanId.startsWith("ORD-") || cleanId.length >= 3) {
      payload = { id: cleanId };
    }
  }

  if (!payload || !payload.id) {
    return NextResponse.json(
      { success: false, message: "QR Code tidak valid atau format tidak dikenali." },
      { status: 400 }
    );
  }

  return NextResponse.json({ success: true, payload });
 } catch (error) {
  console.error("Failed to decode QR:", error);
  return NextResponse.json(
   { success: false, message: "Gagal memproses QR Code" },
   { status: 500 }
  );
 }
}
