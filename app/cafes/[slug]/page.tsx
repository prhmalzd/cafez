import { Prices } from "@/components/cafe-card";
import type { Metadata } from "next";
import { AtSign, Clock3, ExternalLink, MapPin, Menu as MenuIcon, Phone } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnalyticsBeacon, TrackedAnchor } from "@/components/analytics-beacon";
import { FavoriteButton, ShareButton } from "@/components/favorite-button";
import { CafeThemeSurface } from "@/components/cafe-theme-surface";
import { OfferCard } from "@/components/offer-card";
import { PublicShell } from "@/components/public-shell";
import { getActiveOffers, getLiveCafeBySlug } from "@/lib/live-data";
import { getOpenLabel, isOpenAt, toPersianDigits } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const cafe = await getLiveCafeBySlug((await params).slug);
  if (!cafe) return {};
  return { title: cafe.name || undefined, description: cafe.shortDescription || undefined, openGraph: cafe.cover ? { images: [cafe.cover] } : undefined };
}

export default async function CafePage({ params }: { params: Promise<{ slug: string }> }) {
  const cafe = await getLiveCafeBySlug((await params).slug);
  if (!cafe) notFound();
  const cafeOffers = await getActiveOffers(cafe.id);
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const openingHours = cafe.hours.filter((h) => !h.closed && h.opensAt && h.closesAt).map((h) => `${h.label} ${h.opensAt}-${h.closesAt}`);
  const structuredData = cafe.name ? {
    "@context": "https://schema.org",
    "@type": "CafeOrCoffeeShop",
    name: cafe.name,
    ...(cafe.description ? { description: cafe.description } : {}),
    ...(cafe.gallery.length ? { image: cafe.gallery } : {}),
    ...(cafe.phone ? { telephone: cafe.phone } : {}),
    ...(cafe.priceRange ? { priceRange: cafe.priceRange } : {}),
    ...(cafe.address ? { address: { "@type": "PostalAddress", streetAddress: cafe.address, addressCountry: "IR" } } : {}),
    url: `${siteUrl}/cafes/${cafe.slug}`,
    menu: `${siteUrl}/cafes/${cafe.slug}/menu`,
    ...(openingHours.length ? { openingHours } : {}),
  } : undefined;
  const hasHeader = Boolean(cafe.cover || cafe.logo || cafe.name || cafe.neighborhood || cafe.type || cafe.hours.length);
  const hasAbout = Boolean(cafe.description || cafe.amenities.length);
  const hasContact = Boolean(cafe.mapUrl || cafe.phone || cafe.instagram);
  return (
    <PublicShell>
      <AnalyticsBeacon eventType="profile_view" cafeId={cafe.id} />
      {structuredData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />}
      <CafeThemeSurface cafeId={cafe.id} initialTheme={cafe.theme}>{hasHeader && <header className={cafe.cover ? "cafe-cover" : "cafe-cover no-photo"}>
        {cafe.cover && <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={cafe.cover} alt={cafe.name ? `نمای ${cafe.name}` : ""} /></>}
        <div className="cafe-cover-content"><div className="container">{cafe.logo && <img className="cafe-logo" src={cafe.logo} alt={cafe.name ? `نشان ${cafe.name}` : ""} />}{cafe.name && <h1>{cafe.name}</h1>}<div className="cafe-cover-meta">{cafe.neighborhood && <span><MapPin size={15} style={{ display: "inline" }} /> {cafe.neighborhood}</span>}{cafe.type && <span>{cafe.type}</span>}{cafe.hours.length > 0 && <span className={isOpenAt(cafe.hours) ? "open" : "closed"}>{getOpenLabel(cafe)}</span>}</div></div></div>
      </header>}
      <div className="container profile-grid">
        <div>
          <section className="content-card profile-lead">
            <h2>{cafe.atmosphere?.join(" · ") || "نگاهی به منو"}</h2>
            <p>{[cafe.shortDescription,cafe.priceRange].filter(Boolean).join(" · ")}</p>
            <Prices cafe={cafe}/>
            <div className="listing-actions"><Link href={`/cafes/${cafe.slug}/menu`}>مشاهده منو</Link>
              {cafe.mapUrl && <TrackedAnchor href={cafe.mapUrl} eventType="directions_click" cafeId={cafe.id}>مسیریابی</TrackedAnchor>}
              <FavoriteButton cafeId={cafe.id}/>
            </div>
          </section>
          {hasAbout && <section className="content-card"><h2>{cafe.name ? `درباره ${cafe.name}` : "درباره کافه"}</h2>{cafe.description && <p>{cafe.description}</p>}{cafe.amenities.length > 0 && <div className="quick-filters">{cafe.amenities.map((amenity) => <span className="chip" key={amenity}>{amenity}</span>)}</div>}</section>}
          {cafeOffers.length > 0 && <section><div className="section-head"><div><span className="eyebrow">ویژه‌ی کافه‌ز</span><h2>پیشنهاد فعال</h2></div></div><div className="grid-2">{cafeOffers.map((offer) => <OfferCard key={offer.id} offer={offer} />)}</div></section>}
          {cafe.gallery.length > 0 && <section className="content-card" style={{ marginTop: 20 }}><h2>چند قاب از کافه</h2><div className="gallery"><img src={cafe.gallery[0]} alt={`فضای ${cafe.name}`} /><div className="gallery-small">{cafe.gallery.slice(1,3).map((image, index) => <img src={image} alt={`تصویر ${toPersianDigits(index + 2)} از ${cafe.name}`} key={image} />)}</div></div></section>}
        </div>
        <aside className="profile-sidebar">
          <div className="content-card"><h2>{hasContact ? "راه‌های ارتباطی" : "صفحه کافه"}</h2><div className="action-list"><Link className="button button-primary" href={`/cafes/${cafe.slug}/menu`}><MenuIcon size={18} /> دیدن منوی کامل</Link>{cafe.mapUrl && <TrackedAnchor className="button button-dark" href={cafe.mapUrl} eventType="directions_click" cafeId={cafe.id}><MapPin size={18} /> مسیریابی</TrackedAnchor>}{cafe.phone && <TrackedAnchor className="button button-outline" href={`tel:${cafe.phone}`} eventType="contact_click" cafeId={cafe.id}><Phone size={18} /> تماس با کافه</TrackedAnchor>}{cafe.instagram && <a className="button button-outline" href={cafe.instagram} target="_blank" rel="noreferrer"><AtSign size={18} /> اینستاگرام</a>}<ShareButton/></div></div>
          {cafe.hours.length > 0 && <div className="content-card"><h2><Clock3 size={18} style={{ display: "inline", verticalAlign: "middle" }} /> ساعت کاری</h2><div className="hours-list">{cafe.hours.map((entry) => <div className="hours-row" key={entry.day}><strong>{entry.label}</strong><span>{entry.closed ? "تعطیل" : entry.opensAt && entry.closesAt ? `${entry.opensAt} – ${entry.closesAt}` : ""}</span></div>)}</div></div>}
          {(cafe.address || cafe.mapUrl) && <div className="content-card"><h2>نشانی</h2>{cafe.address && <p>{cafe.address}</p>}{cafe.mapUrl && <a href={cafe.mapUrl} target="_blank" rel="noreferrer" className="eyebrow">بازکردن روی نقشه <ExternalLink size={13} style={{ display: "inline" }} /></a>}</div>}
        </aside>
      </div></CafeThemeSurface>
    </PublicShell>
  );
}
