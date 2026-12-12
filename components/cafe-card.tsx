import Link from "next/link";
import { ArrowUpLeft, Coffee, Columns2 } from "lucide-react";
import { FavoriteButton } from "./favorite-button";
import { formatToman, getOpenLabel } from "@/lib/utils";
import { selections } from "@/lib/guide";
import type { Cafe } from "@/lib/types";

export function Prices({cafe}:{cafe:Cafe}) {
  const items = selections(cafe).slice(0,3);
  return items.length ? <dl className="samples">{items.map(i=><div key={i.id}><dt>{i.name}</dt><dd>{formatToman(i.price)}</dd></div>)}</dl> : null;
}

export function CafeCard({cafe,selected,toggle}:{cafe:Cafe;selected:boolean;toggle:()=>void}) {
  const href = "/cafes/"+cafe.slug;
  const image = cafe.cover || cafe.gallery[0];
  return <article className="listing">
    <div className="scene">
      <Link href={href} aria-label={cafe.name || "صفحه کافه"}>{image ? <img src={image} alt={"فضای "+cafe.name} loading="lazy"/> : <Coffee size={54}/>}</Link>
      <FavoriteButton floating cafeId={cafe.id}/>
      {(cafe.sponsored || cafe.offerIds.length>0) && <small>{cafe.sponsored ? "تبلیغ" : "پیشنهاد فعال"}</small>}
    </div>
    <div className="listing-info">
      <small>{[cafe.neighborhood,cafe.type,cafe.priceRange].filter(Boolean).join("  /  ")}</small>
      <h3><Link href={href}>{cafe.name || cafe.slug}</Link></h3>
      {cafe.hours.length>0 && <small>{getOpenLabel(cafe)}</small>}
      <p>{cafe.atmosphere?.join(" · ") || cafe.shortDescription}</p>
      <Prices cafe={cafe}/>
      <div className="listing-actions"><Link href={href+"/menu"}>دیدن منو <ArrowUpLeft size={17}/></Link>
      <button aria-pressed={selected} onClick={toggle}><Columns2 size={16}/>{selected?"حذف از مقایسه":"مقایسه"}</button></div>
    </div>
  </article>;
}
