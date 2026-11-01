import type { MetadataRoute } from "next";
import { getActiveOffers, getApprovedCafes } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const [cafes, offers] = await Promise.all([getApprovedCafes(), getActiveOffers()]);
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/cafes`, changeFrequency: "daily", priority: .9 },
    ...cafes.flatMap((cafe) => [
      { url: `${base}/cafes/${cafe.slug}`, lastModified: new Date(cafe.createdAt), changeFrequency: "weekly" as const, priority: .8 },
      { url: `${base}/cafes/${cafe.slug}/menu`, lastModified: new Date(cafe.createdAt), changeFrequency: "daily" as const, priority: .8 },
    ]),
    ...offers.map((offer) => ({ url: `${base}/offers/${offer.slug}`, lastModified: new Date(offer.startsAt), changeFrequency: "daily" as const, priority: .7 })),
  ];
}
