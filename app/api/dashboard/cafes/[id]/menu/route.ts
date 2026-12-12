import { NextRequest, NextResponse } from "next/server";
import { authError, requireCafeMember } from "@/lib/authz";
import { getSupabaseAdmin } from "@/lib/supabase/admin";

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cafeId = (await params).id;
  try {
    await requireCafeMember(cafeId);
    const body = await request.json();
    if (!Array.isArray(body.categories) || body.categories.length > 100) return NextResponse.json({ error: "ساختار منو معتبر نیست." }, { status: 400 });
    const itemCount = body.categories.reduce((total: number, category: { items?: unknown[] }) => total + (Array.isArray(category.items) ? category.items.length : 0), 0);
    if (itemCount > 1000) return NextResponse.json({ error: "تعداد آیتم‌های منو بیش از حد مجاز است." }, { status: 400 });
    const admin = getSupabaseAdmin();
    if (!admin) return NextResponse.json({ error: "سرویس داده پیکربندی نشده است." }, { status: 503 });
    const { error } = await admin.rpc("replace_cafe_menu", { p_cafe_id: cafeId, p_categories: body.categories });
    if (error) throw error;
    return NextResponse.json({ ok: true });
  } catch (error) {
    const auth = authError(error);
    return NextResponse.json({ error: auth?.message ?? "ذخیره منو انجام نشد." }, { status: auth?.status ?? 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const cafeId = (await params).id;
  try {
    await requireCafeMember(cafeId);
    return await changeMenu(request, cafeId);
  } catch (error) {
    const auth = authError(error);
    return NextResponse.json({ error: auth?.message ?? "ذخیره محصول انجام نشد." }, { status: auth?.status ?? 500 });
  }
}

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function changeMenu(request: NextRequest, cafeId: string) {
  const body = await request.json().catch(() => null);
  const action = body?.action;
  const data = body?.data;
  const invalid = () => NextResponse.json({ error: "اطلاعات منو معتبر نیست." }, { status: 400 });
  if (!data || !["create", "edit", "availability", "price", "addCategory", "deleteCategory", "deleteItem"].includes(action)) return invalid();
  const validId = (value: unknown) => typeof value === "string" && uuid.test(value);
  if (action !== "addCategory" && !validId(data.id)) return invalid();
  if (action === "availability" && typeof data.available !== "boolean") return invalid();
  if (action === "addCategory" && (typeof data.categoryName !== "string" || !data.categoryName.trim())) return invalid();
  if (["create", "edit", "addCategory"].includes(action) && !validId(data.categoryId)) return invalid();
  if (action === "create" || action === "edit") {
    if (typeof data.name !== "string" || !data.name.trim() ||
      !Number.isInteger(data.price) || data.price < 0 || data.price > 2147483647 ||
      !["available", "featured", "orderable"].every((key) => typeof data[key] === "boolean") ||
      !["ingredients", "badges"].every((key) => Array.isArray(data[key]) && data[key].every((value: unknown) => typeof value === "string"))) return invalid();
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "سرویس داده پیکربندی نشده است." }, { status: 503 });
  if (action === "price") {
    if (!Number.isInteger(data.price) || data.price < 0 || data.price > 2147483647) return invalid();
    const { error } = await admin.from("menu_items").update({ price_toman: data.price })
      .eq("cafe_id", cafeId).eq("id", data.id).select("id").single();
    if (error) throw error;
    return NextResponse.json({ ok: true });
  }
  if (data.image != null) {
    const { data: asset } = await admin.from("media_assets").select("id").eq("cafe_id", cafeId)
      .eq("kind", "menu_item").eq("storage_path", data.image).limit(1).maybeSingle();
    if (!asset) return invalid();
  }

  const { error } = await admin.rpc("change_cafe_menu", { p_cafe_id: cafeId, p_action: action, p_data: data });
  if (error) throw error;
  return NextResponse.json({ ok: true });
}
