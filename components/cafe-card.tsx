import { MapPin, Sparkles } from "lucide-react";
import Link from "next/link";
import { FavoriteButton } from "@/components/favorite-button";
import type { Cafe } from "@/lib/types";
import { cn, getOpenLabel, isOpenAt } from "@/lib/utils";

export function CafeCard({ cafe }: { cafe: Cafe }) {
  const open = isOpenAt(cafe.hours);
  const details = [cafe.type, cafe.priceRange].filter(Boolean).join(" · ");
  return (
    <article className="cafe-card">
      <div className="card-image">
        {cafe.cover && <>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={cafe.cover} alt={cafe.name ? `فضای ${cafe.name}` : ""} loading="lazy" /></>}
        <div className="card-badges">
          {cafe.sponsored && <span className="badge badge-sponsored">تبلیغ</span>}
          {cafe.offerIds.length > 0 && <span className="badge"><Sparkles size={13} /> پیشنهاد فعال</span>}
        </div>
        <FavoriteButton cafeId={cafe.id} floating />
      </div>
      <Link href={`/cafes/${cafe.slug}`} className="card-body">
        <div className="card-title-row">{cafe.name && <h3>{cafe.name}</h3>}{cafe.hours.length > 0 && <span className={cn(open ? "open" : "closed")}>{getOpenLabel(cafe)}</span>}</div>
        {cafe.shortDescription && <p>{cafe.shortDescription}</p>}
        {(cafe.neighborhood || details) && <div className="card-meta">{cafe.neighborhood && <span><MapPin size={13} style={{ display: "inline", verticalAlign: "middle" }} /> {cafe.neighborhood}</span>}{details && <span>{details}</span>}</div>}
      </Link>
    </article>
  );
}
