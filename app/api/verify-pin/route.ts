import {NextResponse} from "next/server";

export async function POST(req: Request) {
 try {
  const {pin} = await req.json();
  const SERVER_PIN = process.env.ADMIN_PIN || "123456";

  if (pin === SERVER_PIN) {
   return NextResponse.json({success: true});
  }
  return NextResponse.json(
   {success: false, message: "PIN salah"},
   {status: 401},
  );
 } catch (err) {
  return NextResponse.json({success: false}, {status: 500});
 }
}
