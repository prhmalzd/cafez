"use client";

import { Heart, Share2 } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export const key = "cafez:favorites";

export function readIds(storageKey:string):string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
    return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
  } catch { return []; }
}

export function FavoriteButton({ cafeId, floating = false }: { cafeId: string; floating?: boolean }) {
  const [favorite, setFavorite] = useState(false);

  useEffect(() => {
    const favorites = readIds(key);
    setFavorite(favorites.includes(cafeId));
  }, [cafeId]);

  function toggle() {
    const favorites = new Set(readIds(key));
    if (favorites.has(cafeId)) favorites.delete(cafeId); else favorites.add(cafeId);
    try { localStorage.setItem(key, JSON.stringify([...favorites])); }
    catch { window.alert("ذخیره در این مرورگر ممکن نیست."); return; }
    window.dispatchEvent(new Event(key));
    setFavorite(favorites.has(cafeId));
  }

  return (
    <button onClick={toggle} className={cn("icon-button", floating && "favorite-float")} aria-label={favorite ? "حذف از علاقه‌مندی‌ها" : "افزودن به علاقه‌مندی‌ها"} aria-pressed={favorite}>
      <Heart size={19} fill={favorite ? "var(--orange)" : "none"} color={favorite ? "var(--orange)" : "currentColor"} />
    </button>
  );
}

export function ShareButton() {
  const [notice,setNotice] = useState("");
  async function share() {
    try {
      if(navigator.share) await navigator.share({title:document.title,url:location.href});
      else { await navigator.clipboard.writeText(location.href); setNotice("پیوند کپی شد"); }
    } catch(error) {
      if(!(error instanceof Error && error.name==="AbortError")) setNotice("اشتراک‌گذاری ممکن نیست");
    }
  }
  return <div><button type="button" className="icon-button" aria-label="اشتراک‌گذاری" onClick={share}><Share2 size={18}/></button><span role="status">{notice}</span></div>;
}
