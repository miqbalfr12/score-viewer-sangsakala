import {NextResponse} from "next/server";

const GAS_URL = process.env.SCORE_VIEWER_GAS_URL || "";

export const revalidate = 5;

export async function GET(req: Request) {
 try {
  const {searchParams} = new URL(req.url);
  const pin = searchParams.get("pin");

  // VERIFY PIN
  const SERVER_PIN = process.env.ADMIN_PIN || "123456";
  if (pin !== SERVER_PIN) {
   return NextResponse.json(
    {success: false, message: "Unauthorized: Invalid PIN"},
    {status: 401},
   );
  }

  const response = await fetch(GAS_URL, {
   method: "POST",
   headers: {"Content-Type": "application/json"},
   body: JSON.stringify({action: "get-score-queue"}),
  });

  const data = await response.json();
  if (data.status === "success") {
   return NextResponse.json({success: true, data: data.data});
  } else {
   return NextResponse.json(
    {success: false, message: data.message},
    {status: 400},
   );
  }
 } catch (error: any) {
  return NextResponse.json(
   {success: false, message: error.message},
   {status: 500},
  );
 }
}
