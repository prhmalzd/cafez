import { describe, expect, it } from "vitest";
import { comparisonRows, matches, selections } from "@/lib/guide";
import { isOpenAt } from "@/lib/utils";
import type { Cafe } from "@/lib/types";

function fixture(name:string,price:number):Cafe {
  return {id:name,slug:name,name,shortDescription:"",description:"",neighborhood:"معلم",address:"",type:"",
    priceRange:"متوسط",cover:"",logo:"",gallery:[],phone:"",mapUrl:"",amenities:["اینترنت"],
    atmosphere:["دورهمی"],hours:[],offerIds:[],status:"approved",createdAt:"",
    menu:[{id:"1",name:"نوشیدنی",items:[{id:"1",name:"لاته",price,description:"",available:true}]}]};
}
describe("guide",()=>{
  it("combines menu and occasion filters",()=>{
    const params = new URLSearchParams({q:"لاته",mood:"دورهمی",amenity:"اینترنت",budget:"متوسط",neighborhood:"معلم"});
    expect(matches(fixture("الف",42),params)).toBe(true);
    params.set("open","true");
    expect(matches(fixture("الف",42),params)).toBe(false);
  });
  it("keeps zero prices distinct from unavailable and missing items",()=>{
    const a=fixture("الف",0), b=fixture("ب",40), c=fixture("ج",20);
    b.menu[0].items[0].available=false;
    expect(selections(b)).toEqual([]);
    expect(comparisonRows([a,b,c])).toEqual([{name:"لاته",prices:[0,undefined,20]}]);
    c.menu=[];
    expect(comparisonRows([a,c])[0].prices).toEqual([0,undefined]);
  });
  it("uses the previous day's late closing time",()=>{
    const hours=[{day:1,label:"",opensAt:"18:00",closesAt:"01:30"}];
    expect(isOpenAt(hours,new Date("2026-10-18T21:30Z"))).toBe(false);
    expect(isOpenAt(hours,new Date("2026-10-19T21:30Z"))).toBe(true);
    expect(isOpenAt(hours,new Date("2026-10-19T22:00Z"))).toBe(false);
  });
});
