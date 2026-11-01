import { NextRequest, NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const code = (await params).code.toUpperCase();
  const token = request.nextUrl.searchParams.get("token") ?? "";
  if (!token) return NextResponse.json({ error: "لینک خصوصی سفارش کامل نیست." }, { status: 403 });
  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "سرویس سفارش پیکربندی نشده است." }, { status: 503 });
  const { data, error } = await admin.rpc("get_pickup_order", { p_code: code, p_access_token: token });
  if (error || !data) return NextResponse.json({ error: "سفارش پیدا نشد." }, { status: 404 });
  return NextResponse.json({ order: { ...data, accessToken: token } });
}
