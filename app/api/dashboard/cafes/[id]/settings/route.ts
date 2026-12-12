import { budgets, moods } from "@/lib/guide";
import { NextRequest, NextResponse } from "next/server";
import { authError, requireCafeMember } from "@/lib/authz";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { contrastWithWhite, sanitizeTheme } from "@/lib/themes";

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cafeId = (await params).id;
  try {
    await requireCafeMember(cafeId);
    const body = await request.json();
    const theme = sanitizeTheme(body.theme);
    if (body.theme?.primaryColor && contrastWithWhite(body.theme.primaryColor) < 4.5) return NextResponse.json({ error: "رنگ اصلی برای نوشته سفید کنتراست کافی ندارد." }, { status: 400 });
    const prep = Math.max(15, Math.min(180, Number(body.orderSettings?.minimumPrepMinutes ?? 15)));
    const interval = [15, 30, 60].includes(Number(body.orderSettings?.slotIntervalMinutes)) ? Number(body.orderSettings.slotIntervalMinutes) : 15;
    const capacity = Math.max(1, Math.min(100, Number(body.orderSettings?.capacityPerSlot ?? 5)));
    const admin = getSupabaseAdmin();
    if (!admin) return NextResponse.json({ error: "سرویس داده پیکربندی نشده است." }, { status: 503 });
    const optionalText = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max) || null;
    const { atmosphere, amenities, budget, hours } = body;
    const validTime = (time: unknown) => typeof time==="string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
    if ((budget!==undefined && budget!=="" && !budgets.includes(budget)) ||
        (atmosphere!==undefined && (!Array.isArray(atmosphere) || atmosphere.length>moods.length || atmosphere.some(m=>!moods.includes(m)))) ||
        (amenities!==undefined && (!Array.isArray(amenities) || amenities.length>50 || amenities.some(a=>typeof a!=="string" || a.length>100))) ||
        (hours!==undefined && (!Array.isArray(hours) || hours.length>7 || new Set(hours.map(h=>h?.day)).size!==hours.length ||
          hours.some(h=>!Number.isInteger(h?.day) || h.day<0 || h.day>6 || typeof h.closed!=="boolean" ||
            (h.closed ? h.opensAt!==null || h.closesAt!==null : !validTime(h.opensAt) || !validTime(h.closesAt)))))) {
      return NextResponse.json({error:"ساعت کاری، امکانات یا سطح قیمت معتبر نیست."},{status:400});
    }
    const cafeUpdate = {
      ...(atmosphere!==undefined && {atmosphere:[...new Set(atmosphere)]}),
      ...(amenities!==undefined && {amenities:[...new Set(amenities)]}),
      ...(budget!==undefined && {price_range:budget||null}),
      name: optionalText(body.profile?.name, 100), short_description: optionalText(body.profile?.shortDescription, 240), address: optionalText(body.profile?.address, 500), phone: optionalText(body.profile?.phone, 30), neighborhood: optionalText(body.profile?.neighborhood, 100) };
    const [{ error: cafeError }, { error: themeError }, { error: settingsError }] = await Promise.all([
      admin.from("cafes").update(cafeUpdate).eq("id", cafeId),
      admin.from("cafe_themes").upsert({ cafe_id: cafeId, preset: theme.preset, primary_color: theme.primaryColor, accent_color: theme.accentColor, mode: theme.mode, font: theme.font, tier: theme.tier }),
      admin.from("order_settings").upsert({ cafe_id: cafeId, enabled: Boolean(body.orderSettings?.enabled), minimum_prep_minutes: prep, slot_interval_minutes: interval, capacity_per_slot: capacity, acceptance_timeout_minutes: 5, order_opens_at: /^\d{2}:\d{2}$/.test(body.orderSettings?.opensAt) ? body.orderSettings.opensAt : "08:00", order_closes_at: /^\d{2}:\d{2}$/.test(body.orderSettings?.closesAt) ? body.orderSettings.closesAt : "22:30" }),
    ]);
    if (cafeError || themeError || settingsError) throw cafeError ?? themeError ?? settingsError;
    if(hours!==undefined){
      const {error} = await admin.rpc("set_cafe_hours",{p_id:cafeId,p_hours:hours});
      if(error) throw error;
    }
    return NextResponse.json({ ok: true, theme, orderSettings: { ...body.orderSettings, minimumPrepMinutes: prep, slotIntervalMinutes: interval, capacityPerSlot: capacity } });
  } catch (error) {
    const auth = authError(error);
    return NextResponse.json({ error: auth?.message ?? "ذخیره تنظیمات انجام نشد." }, { status: auth?.status ?? 500 });
  }
}
