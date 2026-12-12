"use client";
import { usePathname } from "next/navigation";
import { BadgePercent, Coffee, LayoutDashboard, MenuSquare, QrCode, Settings, ShieldCheck, ShoppingBag, Store, Users } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";

export function DashboardShell({ children, admin = false }: { children: React.ReactNode; admin?: boolean }) {
  const path = usePathname();
  const items = admin ? [
    ["/admin", "بررسی کافه‌ها", ShieldCheck], ["/admin#promotions", "جایگاه‌های تبلیغ", BadgePercent], ["/admin#taxonomy", "محله‌ها و دسته‌ها", Store], ["/", "مشاهده سایت", LayoutDashboard],
  ] : [
    ["/dashboard","خانه",LayoutDashboard], ["/dashboard/menu","منو",MenuSquare],
    ["/dashboard/offers","پیشنهادها",BadgePercent], ["/dashboard/settings","اطلاعات کافه",Settings],
    ["/dashboard/redeem","اعتبارسنجی کد",QrCode], ["/dashboard/orders","سفارش‌ها",ShoppingBag],
    ["/dashboard/promotions","تبلیغات",Store], ["/","مشاهده سایت",Coffee]
  ];
  const links = items.map(([href,label,Icon]) => <Link href={href as string} key={label as string} aria-label={label as string} aria-current={path===href?"page":undefined} className={path===href?"active":""}><Icon size={18}/><span>{label as string}</span></Link>);
  return <div className="dashboard-shell"><aside className="dash-sidebar"><Logo dashboard/>
    <nav className="dash-nav">{links.slice(0,4)}
      {!admin && <details open={items.slice(4).some(([href])=>path===href)}><summary>بیشتر</summary><div>{links.slice(4)}</div></details>}
    </nav></aside><main className="dash-main">{children}</main></div>;
}
