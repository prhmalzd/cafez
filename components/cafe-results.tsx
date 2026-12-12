"use client";

import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { BookOpen, Heart, Users, TreePine, Coffee, Croissant, Search, SlidersHorizontal, X } from "lucide-react";
import { CafeCard } from "./cafe-card";
import { readIds, key } from "./favorite-button";
import { budgets, comparisonRows, matches, moods } from "@/lib/guide";
import { formatToman, getOpenLabel, toPersianDigits } from "@/lib/utils";
import type { Cafe } from "@/lib/types";

const icons = [BookOpen, Heart, Users, TreePine, Coffee, Croissant];
const storage = "cafez:compare";
const unique = (values:string[]) => [...new Set(values.filter(Boolean))];

function Comparison({cafes}:{cafes:Cafe[]}) {
  const rows = comparisonRows(cafes);
  const fields: [string,(c:Cafe)=>string][] = [
    ["محله",c=>c.neighborhood], ["حال‌وهوا",c=>c.atmosphere?.join("، ") || c.shortDescription],
    ["قیمت",c=>c.priceRange], ["امکانات",c=>c.amenities.join("، ")],
    ["وضعیت",c=>c.hours.length ? getOpenLabel(c) : ""],
    ["ساعت کاری",c=>c.hours.map(h=>h.label+" "+(h.closed?"تعطیل":toPersianDigits(h.opensAt+" تا "+h.closesAt))).join("\n")],
    ["پیشنهاد فعال",c=>toPersianDigits(c.offerIds.length)]
  ];
  return <div className="matrix" tabIndex={0}><table><thead><tr><th>کافه</th>{cafes.map(c=><th key={c.id}><Link href={"/cafes/"+c.slug}>{c.name || c.slug}</Link></th>)}</tr></thead>
    <tbody>{fields.map(([name,value])=><tr key={name}><th scope="row">{name}</th>{cafes.map(c=><td key={c.id}>{value(c)||"—"}</td>)}</tr>)}
    {rows.map(row=><tr key={row.name}><th scope="row">{row.name}</th>{row.prices.map((price,i)=><td key={i}>{price===undefined?"—":formatToman(price)}</td>)}</tr>)}
    <tr><th>منو</th>{cafes.map(c=><td key={c.id}><Link href={"/cafes/"+c.slug+"/menu"}>دیدن منو</Link></td>)}</tr></tbody></table></div>;
}

export function CafeResults({cafes}:{cafes:Cafe[]}) {
  const params = useSearchParams();
  const saved = params.get("saved")==="true";
  const [favorites,setFavorites] = useState<string[]|null>(null);
  const [ids,setIds] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    function sync(){
      setFavorites(readIds(key));
      setIds(unique(readIds(storage)).filter(id=>cafes.some(c=>c.id===id)).slice(0,3));
    }
    sync();
    window.addEventListener(key,sync);
    window.addEventListener("storage",sync);
    return ()=>{window.removeEventListener(key,sync);window.removeEventListener("storage",sync)};
  },[cafes]);
  function update(name:string,value:string){
    const url = new URL(location.href);
    if(value) url.searchParams.set(name,value); else url.searchParams.delete(name);
    window.history.replaceState(null,"",url);
  }
  function toggle(id:string){
    if(ids.length===3 && !ids.includes(id)){dialog.current?.showModal();return}
    const next = ids.includes(id) ? ids.filter(i=>i!==id) : [...ids,id];
    setIds(next);
    try { localStorage.setItem(storage,JSON.stringify(next)); } catch {}
    if(next.length<2) dialog.current?.close();
  }
  const picked = ids.flatMap(id=>cafes.filter(c=>c.id===id));
  const results = cafes.filter(c=>(!saved || favorites?.includes(c.id)) && matches(c,params));
  const filters:[string,string,string[]][] = [
    ["neighborhood","همه محله‌ها",unique(cafes.map(c=>c.neighborhood))],
    ["budget","هر بودجه‌ای",budgets],
    ["amenity","همه امکانات",unique(cafes.flatMap(c=>c.amenities))]
  ];
  const active = ["open","offer",...filters.map(f=>f[0])].filter(k=>params.get(k)).length;
  return <section className="guide">
    <div className="guide-intro">
      <div><span className="edition">راهنمای کافه‌های شهر</span>
      <h1>{saved?"ذخیره‌شده‌ها":<>امروز کجا <em>بریم؟</em></>}</h1>
      <label className="find"><Search size={22}/><input aria-label="جست‌وجو" placeholder="نام کافه، محله یا آیتم منو…" type="search" value={params.get("q")||""} onChange={e=>update("q",e.target.value)}/></label></div>
      <img src="/street.svg" alt="" width="480" height="230"/>
    </div>
    <div className="occasions">{moods.map((m,i)=>{
      const Icon = icons[i], on = params.get("mood")===m;
      return <button key={m} aria-pressed={on} onClick={()=>update("mood",on?"":m)}><Icon size={20}/>{m}</button>
    })}</div>
    <div className="guide-tools"><h2 aria-live="polite">{toPersianDigits(results.length)} کافه</h2>
      <button aria-pressed={params.get("open")==="true"} onClick={()=>update("open",params.get("open")==="true"?"":"true")}>الان باز</button>
      <details><summary><SlidersHorizontal size={17}/> فیلترها {active>0 && toPersianDigits(active)}</summary>
        <div className="guide-options">{filters.map(([id,label,options])=><select className="select" key={id} aria-label={label} value={params.get(id)||""} onChange={e=>update(id,e.target.value)}><option value="">{label}</option>{options.map(o=><option key={o}>{o}</option>)}</select>)}
        <label><input type="checkbox" checked={params.get("offer")==="true"} onChange={e=>update("offer",e.target.checked?"true":"")}/> پیشنهاد فعال</label></div>
      </details>
      {(active>0 || params.get("q") || params.get("mood")) && <button onClick={()=>history.replaceState(null,"",location.pathname+(saved?"?saved=true":""))}>پاک کردن</button>}
    </div>
    {results.length ? <div className="listings">{results.map(c=><CafeCard key={c.id} cafe={c} selected={ids.includes(c.id)} toggle={()=>toggle(c.id)}/>)}</div> :
      <div className="guide-empty">{saved && favorites===null ? "در حال بارگذاری…" : saved && !favorites?.length ? <>برای ذخیره، قلب کنار عکس کافه را بزنید. <Link href="/cafes">کشف کافه‌ها</Link></> : cafes.length ? "کافه‌ای پیدا نشد. فیلترها یا عبارت جست‌وجو را تغییر دهید." : <>هنوز کافه‌ای منتشر نشده است. <Link href="/dashboard/onboarding">ثبت اولین کافه</Link></>}</div>}
    {picked.length>0 && <div className="shortlist">
      {picked.map(c=><button key={c.id} aria-label={"حذف "+c.name} onClick={()=>toggle(c.id)}><X size={15}/><span>{c.name||c.slug}</span></button>)}
      <button disabled={picked.length<2} onClick={()=>dialog.current?.showModal()}>{picked.length===1?"یک کافه دیگر انتخاب کنید":"مقایسه ("+toPersianDigits(picked.length)+")"}</button>
    </div>}
    <dialog ref={dialog} className="compare" aria-label="مقایسه کافه‌ها">
      <button className="icon-button" aria-label="بستن" onClick={()=>dialog.current?.close()}><X/></button>
      <h2>مقایسه کافه‌ها</h2>
      {picked.length===3 && <p>برای جایگزینی، یکی از سه کافه را از نوار پایین حذف کنید.</p>}
      <p>— یعنی اطلاعات ثبت نشده یا آیتم موجود نیست.</p>
      {picked.length>=2 && <Comparison cafes={picked}/>}
    </dialog>
  </section>;
}
