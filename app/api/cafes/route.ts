import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const clean = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return NextResponse.json({ error: "سرویس ثبت کافه پیکربندی نشده است." }, { status: 503 });
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "برای ثبت کافه ابتدا وارد حساب مدیر شوید." }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const name = clean(body.name, 100);
  const requestedSlug = clean(body.slug, 80).toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");
  const slug = requestedSlug || `cafe-${randomUUID()}`;
  const neighborhood = clean(body.neighborhood, 100);
  const address = clean(body.address, 500);
  const phone = clean(body.phone, 30);
  const type = clean(body.type, 100);
  const shortDescription = clean(body.shortDescription, 240);
  const instagram = clean(body.instagram, 300);
  const { data: cafeId, error } = await supabase.rpc("submit_cafe", {
    p_name: name || null,
    p_slug: slug,
    p_neighborhood: neighborhood || null,
    p_address: address || null,
    p_phone: phone || null,
    p_type: type || null,
    p_short_description: shortDescription || null,
  });
  if (error || !cafeId) return NextResponse.json({ error: error?.message.includes("duplicate") ? "این شناسه قبلاً استفاده شده است." : "ثبت کافه انجام نشد." }, { status: 400 });
  await Promise.all([
    supabase.from("cafe_themes").upsert({ cafe_id: cafeId }),
    supabase.from("order_settings").upsert({ cafe_id: cafeId }),
  ]);
  if (instagram) await supabase.from("cafes").update({ instagram_url: instagram }).eq("id", cafeId);
  return NextResponse.json({ cafeId }, { status: 201 });
}
