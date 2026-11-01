import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

const messages: Record<string, string> = {
  CLAIM_LIMIT: "برای این پیشنهاد در ۲۴ ساعت گذشته کد گرفته‌اید.", DAILY_CAP: "ظرفیت امروز این پیشنهاد تکمیل شده است.", OFFER_EXPIRED: "زمان این پیشنهاد به پایان رسیده است.",
};

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { anonymousId } = await request.json().catch(() => ({}));
  if (typeof anonymousId !== "string" || anonymousId.length < 16 || anonymousId.length > 100) return NextResponse.json({ error: "شناسه دستگاه معتبر نیست." }, { status: 400 });
  const offerId = (await params).id;
  try {
    const supabase = getSupabaseAdmin();
    if (!supabase) return NextResponse.json({ error: "سرویس پیشنهادها پیکربندی نشده است." }, { status: 503 });
    const { data, error } = await supabase.rpc("claim_offer", { p_offer_id: offerId, p_anonymous_id: anonymousId });
    if (error) throw error;
    const claim = Array.isArray(data) ? data[0] : data;
    return NextResponse.json({ claim });
  } catch (error) {
    const code = error instanceof Error ? error.message : typeof error === "object" && error && "message" in error ? String(error.message) : "UNKNOWN";
    const message = Object.entries(messages).find(([key]) => code.includes(key))?.[1];
    return NextResponse.json({ error: message ?? "امکان ساخت کد وجود ندارد. دوباره تلاش کنید." }, { status: 409 });
  }
}
