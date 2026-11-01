import { ArrowLeft, Clock3 } from "lucide-react";
import Link from "next/link";
import type { Offer } from "@/lib/types";

export function OfferCard({ offer }: { offer: Offer }) {
  return (
    <article className="offer-card">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={offer.image} alt="" loading="lazy" />
      <div className="offer-content">
        <span className="offer-label">{offer.badge}</span>
        <h3>{offer.title}</h3>
        <p>{offer.description}</p>
        <div className="offer-footer"><span><Clock3 size={14} style={{ display: "inline", verticalAlign: "middle" }} /> {offer.validFrom && offer.validUntil ? `${offer.validFrom} تا ${offer.validUntil}` : "در بازه اعتبار پیشنهاد"}{offer.cafeName ? ` · ${offer.cafeName}` : ""}</span><Link href={`/offers/${offer.slug}`} className="icon-button" aria-label="مشاهده پیشنهاد"><ArrowLeft size={19} /></Link></div>
      </div>
    </article>
  );
}
