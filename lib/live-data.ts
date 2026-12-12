import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeTheme } from "@/lib/themes";
import type { AnalyticsSummary, BusinessHours, Cafe, CafeTheme, MenuCategory, Offer, PriceRange, Promotion } from "@/lib/types";
import { redirect } from "next/navigation";

const cafeRelations = "*, business_hours(*), menu_categories(*, menu_items(*)), cafe_themes(*), order_settings(*), media_assets(*)";
const dayLabels = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
const emptyAnalytics: AnalyticsSummary = { profileViews: 0, menuViews: 0, directionClicks: 0, offerClaims: 0, redemptions: 0 };

function firstRelation(value: unknown): Record<string, unknown> | undefined {
  if (Array.isArray(value)) return value[0] as Record<string, unknown> | undefined;
  return value && typeof value === "object" ? value as Record<string, unknown> : undefined;
}

function relationArray(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value as Record<string, unknown>[] : [];
}

function priceRange(value: unknown): PriceRange {
  return value === "اقتصادی" || value === "متوسط" || value === "ویژه" ? value : "";
}

export function mapCafeRecord(record: Record<string, unknown>, offerIds: string[] = []): Cafe {
  const theme = firstRelation(record.cafe_themes);
  const settings = firstRelation(record.order_settings);
  const media = relationArray(record.media_assets);
  const categories: MenuCategory[] = relationArray(record.menu_categories)
    .filter((category) => category.is_active !== false)
    .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
    .map((category) => ({
      id: String(category.id),
      name: String(category.name),
      items: relationArray(category.menu_items)
        .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
        .map((item) => ({
          id: String(item.id),
          name: String(item.name),
          description: String(item.description ?? ""),
          price: Number(item.price_toman),
          image: item.image_url ? String(item.image_url) : undefined,
          available: Boolean(item.is_available),
          featured: Boolean(item.is_featured),
          orderable: item.is_orderable !== false,
          ingredients: Array.isArray(item.ingredients) ? item.ingredients.map(String) : [],
          badges: Array.isArray(item.badges) ? item.badges.map(String) : [],
        })),
    }));
  const hours: BusinessHours[] = relationArray(record.business_hours)
    .sort((a, b) => Number(a.weekday) - Number(b.weekday))
    .map((entry) => ({
      day: Number(entry.weekday),
      label: dayLabels[Number(entry.weekday)] ?? "",
      opensAt: entry.opens_at ? String(entry.opens_at).slice(0, 5) : null,
      closesAt: entry.closes_at ? String(entry.closes_at).slice(0, 5) : null,
      closed: Boolean(entry.is_closed),
    }));
  const gallery = media
    .filter((asset) => asset.kind === "gallery")
    .sort((a, b) => Number(a.sort_order) - Number(b.sort_order))
    .map((asset) => String(asset.storage_path));

  return {
    id: String(record.id),
    slug: String(record.slug ?? ""),
    name: String(record.name ?? ""),
    shortDescription: String(record.short_description ?? ""),
    description: String(record.description ?? ""),
    neighborhood: String(record.neighborhood ?? ""),
    address: String(record.address ?? ""),
    type: String(record.cafe_type ?? ""),
    priceRange: priceRange(record.price_range),
    cover: record.cover_url ? String(record.cover_url) : "",
    logo: record.logo_url ? String(record.logo_url) : "",
    gallery,
    phone: String(record.phone ?? ""),
    instagram: record.instagram_url ? String(record.instagram_url) : undefined,
    website: record.website_url ? String(record.website_url) : undefined,
    mapUrl: record.map_url ? String(record.map_url) : "",
    atmosphere: Array.isArray(record.atmosphere) ? record.atmosphere.map(String) : [],
    amenities: Array.isArray(record.amenities) ? record.amenities.map(String) : [],
    hours,
    menu: categories,
    offerIds,
    featured: Boolean(record.featured),
    status: record.status as Cafe["status"],
    createdAt: String(record.created_at),
    theme: sanitizeTheme(theme ? {
      preset: theme.preset as CafeTheme["preset"],
      primaryColor: String(theme.primary_color),
      accentColor: String(theme.accent_color),
      mode: theme.mode as CafeTheme["mode"],
      font: theme.font as CafeTheme["font"],
      tier: theme.tier as CafeTheme["tier"],
    } : undefined),
    orderSettings: settings ? {
      enabled: Boolean(settings.enabled),
      minimumPrepMinutes: Number(settings.minimum_prep_minutes),
      slotIntervalMinutes: Number(settings.slot_interval_minutes),
      capacityPerSlot: Number(settings.capacity_per_slot),
      acceptanceTimeoutMinutes: Number(settings.acceptance_timeout_minutes),
      opensAt: String(settings.order_opens_at ?? "08:00").slice(0, 5),
      closesAt: String(settings.order_closes_at ?? "22:30").slice(0, 5),
    } : undefined,
  };
}

export function mapOfferRecord(record: Record<string, unknown>): Offer {
  const cafe = firstRelation(record.cafes);
  return {
    id: String(record.id),
    slug: String(record.slug),
    cafeId: String(record.cafe_id),
    cafeName: cafe?.name ? String(cafe.name) : undefined,
    cafeSlug: cafe?.slug ? String(cafe.slug) : undefined,
    title: String(record.title),
    description: String(record.description ?? ""),
    terms: String(record.terms ?? ""),
    badge: String(record.badge ?? ""),
    image: record.image_url ? String(record.image_url) : "/icons/cafez.svg",
    startsAt: String(record.starts_at),
    endsAt: String(record.ends_at),
    validFrom: record.valid_from ? String(record.valid_from).slice(0, 5) : undefined,
    validUntil: record.valid_until ? String(record.valid_until).slice(0, 5) : undefined,
    dailyCap: record.daily_cap == null ? undefined : Number(record.daily_cap),
    status: record.status as Offer["status"],
  };
}

export async function getApprovedCafes(): Promise<Cafe[]> {
  const admin = getSupabaseAdmin();
  if (!admin) return [];
  const now = new Date().toISOString();
  const [cafesResult, offersResult] = await Promise.all([
    admin.from("cafes").select(cafeRelations).eq("status", "approved").order("featured", { ascending: false }).order("created_at", { ascending: false }),
    admin.from("offers").select("id,cafe_id").eq("status", "active").lte("starts_at", now).gte("ends_at", now),
  ]);
  if (cafesResult.error || offersResult.error) {
    console.error("Unable to load public cafes", cafesResult.error ?? offersResult.error);
    return [];
  }
  const offersByCafe = new Map<string, string[]>();
  for (const offer of offersResult.data ?? []) offersByCafe.set(offer.cafe_id, [...(offersByCafe.get(offer.cafe_id) ?? []), offer.id]);
  return (cafesResult.data ?? []).map((record) => mapCafeRecord(record, offersByCafe.get(record.id) ?? []));
}

export async function getLiveCafeBySlug(slug: string): Promise<Cafe | undefined> {
  const admin = getSupabaseAdmin();
  if (!admin) return undefined;
  const now = new Date().toISOString();
  const [cafeResult, offersResult] = await Promise.all([
    admin.from("cafes").select(cafeRelations).eq("slug", slug).eq("status", "approved").maybeSingle(),
    admin.from("offers").select("id,cafes!inner(slug,status)").eq("cafes.slug", slug).eq("cafes.status", "approved").eq("status", "active").lte("starts_at", now).gte("ends_at", now),
  ]);
  if (cafeResult.error || !cafeResult.data) return undefined;
  return mapCafeRecord(cafeResult.data, (offersResult.data ?? []).map((offer) => offer.id));
}

export async function getManagedCafe(): Promise<Cafe | undefined> {
  const supabase = await createSupabaseServerClient();
  const admin = getSupabaseAdmin();
  if (!supabase || !admin) return undefined;
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return undefined;
  const { data: membership } = await supabase.from("cafe_members").select("cafe_id").eq("user_id", user.id).limit(1).maybeSingle();
  if (!membership?.cafe_id) return undefined;
  const { data, error } = await admin.from("cafes").select(cafeRelations).eq("id", membership.cafe_id).maybeSingle();
  if (error || !data) return undefined;
  return mapCafeRecord(data);
}

export async function getManagedCafeOrRedirect(): Promise<Cafe> {
  const cafe = await getManagedCafe();
  if (!cafe) redirect("/dashboard/onboarding");
  return cafe;
}

export async function getCafeOffersForDashboard(cafeId: string): Promise<Offer[]> {
  const admin = getSupabaseAdmin();
  if (!admin) return [];
  const { data, error } = await admin.from("offers").select("*").eq("cafe_id", cafeId).order("created_at", { ascending: false });
  if (error) return [];
  return (data ?? []).map(mapOfferRecord);
}

export async function getActiveOffers(cafeId?: string): Promise<Offer[]> {
  const admin = getSupabaseAdmin();
  if (!admin) return [];
  const now = new Date().toISOString();
  let query = admin.from("offers").select("*, cafes!inner(name,slug,status)").eq("status", "active").eq("cafes.status", "approved").lte("starts_at", now).gte("ends_at", now).order("created_at", { ascending: false });
  if (cafeId) query = query.eq("cafe_id", cafeId);
  const { data, error } = await query;
  if (error) { console.error("Unable to load offers", error); return []; }
  return (data ?? []).map(mapOfferRecord);
}

export async function getActiveOfferBySlug(slug: string): Promise<Offer | undefined> {
  const offers = await getActiveOffers();
  return offers.find((offer) => offer.slug === slug);
}

export async function getActivePromotions(placement?: Promotion["placement"]): Promise<Promotion[]> {
  const admin = getSupabaseAdmin();
  if (!admin) return [];
  const now = new Date().toISOString();
  let query = admin.from("promotions").select("*, cafes!inner(name,status)").eq("status", "active").eq("is_paused", false).eq("cafes.status", "approved").lte("starts_at", now).gte("ends_at", now);
  if (placement) query = query.eq("placement", placement);
  const { data, error } = await query.limit(3);
  if (error) { console.error("Unable to load promotions", error); return []; }
  return (data ?? []).map((item) => ({
    id: item.id,
    cafeId: item.cafe_id,
    cafeName: item.cafes.name,
    placement: item.placement,
    title: item.title ?? "",
    image: item.image_url ?? "/icons/cafez.svg",
    targetUrl: item.target_url ?? "/cafes",
    startsAt: item.starts_at,
    endsAt: item.ends_at,
    status: "active" as const,
  }));
}

export type AnalyticsDashboard = {
  summary: AnalyticsSummary;
  dailyViews: number[];
  recent: { id: string; label: string; createdAt: string }[];
};

export async function getCafeAnalytics(cafeId: string): Promise<AnalyticsDashboard> {
  const admin = getSupabaseAdmin();
  if (!admin) return { summary: emptyAnalytics, dailyViews: Array(14).fill(0), recent: [] };
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { data, error } = await admin.from("analytics_events").select("id,event_type,created_at").eq("cafe_id", cafeId).gte("created_at", since).order("created_at", { ascending: false });
  if (error) return { summary: emptyAnalytics, dailyViews: Array(14).fill(0), recent: [] };
  const summary = { ...emptyAnalytics };
  const labels: Record<string, string> = {
    profile_view: "بازدید صفحه کافه", menu_view: "مشاهده منو", directions_click: "کلیک مسیریابی", offer_claim: "دریافت کد پیشنهاد", offer_redeem: "استفاده از پیشنهاد",
  };
  const dailyViews = Array(14).fill(0) as number[];
  const today = new Date();
  for (const event of data ?? []) {
    if (event.event_type === "profile_view") summary.profileViews += 1;
    if (event.event_type === "menu_view") summary.menuViews += 1;
    if (event.event_type === "directions_click") summary.directionClicks += 1;
    if (event.event_type === "offer_claim") summary.offerClaims += 1;
    if (event.event_type === "offer_redeem") summary.redemptions += 1;
    if (event.event_type === "profile_view" || event.event_type === "menu_view") {
      const age = Math.floor((today.getTime() - new Date(event.created_at).getTime()) / 86400_000);
      if (age >= 0 && age < 14) dailyViews[13 - age] += 1;
    }
  }
  return {
    summary,
    dailyViews,
    recent: (data ?? []).filter((event) => labels[event.event_type]).slice(0, 5).map((event) => ({ id: String(event.id), label: labels[event.event_type], createdAt: event.created_at })),
  };
}

export async function getAdminData() {
  const admin = getSupabaseAdmin();
  if (!admin) return { pending: [], promotions: [], amenities: [] };
  const [cafesResult, promotionsResult, analyticsResult, amenitiesResult] = await Promise.all([
    admin.from("cafes").select("id,name,cafe_type,neighborhood,cover_url,created_at").eq("status", "pending_review").order("created_at", { ascending: true }),
    admin.from("promotions").select("*, cafes(name)").order("created_at", { ascending: false }),
    admin.from("analytics_events").select("promotion_id,event_type").not("promotion_id", "is", null),
    admin.from("amenities").select("id,label").eq("is_active", true).order("sort_order"),
  ]);
  const counts = new Map<string, { impressions: number; clicks: number }>();
  for (const event of analyticsResult.data ?? []) {
    if (!event.promotion_id) continue;
    const current = counts.get(event.promotion_id) ?? { impressions: 0, clicks: 0 };
    if (event.event_type === "promotion_impression") current.impressions += 1;
    if (event.event_type === "promotion_click") current.clicks += 1;
    counts.set(event.promotion_id, current);
  }
  return {
    pending: cafesResult.data ?? [],
    promotions: (promotionsResult.data ?? []).map((item) => ({
      id: item.id, cafeId: item.cafe_id, cafeName: item.cafes?.name ?? "کافه", placement: item.placement, title: item.title ?? "", image: item.image_url ?? "/icons/cafez.svg", targetUrl: item.target_url ?? "/cafes", startsAt: item.starts_at, endsAt: item.ends_at, status: item.is_paused ? "paused" : item.status,
      impressions: counts.get(item.id)?.impressions ?? 0, clicks: counts.get(item.id)?.clicks ?? 0,
    })) as Promotion[],
    amenities: amenitiesResult.data ?? [],
  };
}

export async function getNewestProducts() {
  const admin = getSupabaseAdmin();
  if (!admin) return [];
  const { data } = await admin.from("menu_items")
    .select("id,name,price_toman,image_url,cafes!inner(name,slug,status),menu_categories!inner(is_active)")
    .eq("is_available", true)
    .eq("cafes.status", "approved")
    .eq("menu_categories.is_active", true)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(12)
    .returns<Array<{ id: string; name: string; price_toman: number; image_url: string | null; cafes: { name: string; slug: string } }>>();
  return data ?? [];
}
