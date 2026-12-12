import type { Cafe } from "./types";
import { normalizePersian, isOpenAt } from "./utils";

export const moods = ["کار و مطالعه", "قرار دونفره", "دورهمی", "فضای باز", "قهوه تخصصی", "صبحانه"];
export const budgets = ["اقتصادی", "متوسط", "ویژه"];
export const days = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];

export function selections(cafe: Cafe) {
  return cafe.menu.flatMap(category => category.items).filter(item => item.available)
    .sort((a,b) => Number(!!b.featured) - Number(!!a.featured));
}

export function matches(cafe: Cafe, params: Pick<URLSearchParams,"get">) {
  const has = (key:string, values:string[]) => !params.get(key) || values.includes(params.get(key)!);
  const words = [cafe.name, cafe.type, cafe.neighborhood, ...cafe.amenities, ...cafe.atmosphere ?? [],
    ...cafe.menu.flatMap(category => category.items.map(item => item.name))];
  return normalizePersian(words.join(" ")).includes(normalizePersian(params.get("q") || ""))
    && has("neighborhood",[cafe.neighborhood]) && has("budget",[cafe.priceRange])
    && has("amenity",cafe.amenities) && has("mood",cafe.atmosphere ?? [])
    && (params.get("open") !== "true" || isOpenAt(cafe.hours))
    && (params.get("offer") !== "true" || cafe.offerIds.length > 0);
}

export function comparisonRows(cafes:Cafe[]) {
  const menus = cafes.map(c => selections(c));
  const names = new Map<string,string>();
  for (const items of menus) for (const item of items) {
    const key = normalizePersian(item.name);
    if (!names.has(key)) names.set(key,item.name);
  }
  return Array.from(names, ([key,name]) => ({
    name, prices: menus.map(items => items.find(i => normalizePersian(i.name) === key)?.price)
  })).sort((a,b) => b.prices.filter(p=>p!==undefined).length - a.prices.filter(p=>p!==undefined).length);
}
