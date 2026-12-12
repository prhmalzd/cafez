import Link from "next/link";
import { BadgePercent, Eye, MapPin, MenuSquare, ScanLine } from "lucide-react";
import { AnalyticsChart } from "@/components/analytics-chart";
import { DashboardShell } from "@/components/dashboard-shell";
import { getCafeAnalytics, getManagedCafeOrRedirect } from "@/lib/live-data";
import { toPersianDigits } from "@/lib/utils";

export const dynamic = "force-dynamic";

const percent = (part: number, total: number) => total > 0 ? Math.round((part / total) * 100) : 0;

export default async function DashboardPage() {
  const cafe = await getManagedCafeOrRedirect();
  const analytics = await getCafeAnalytics(cafe.id);
  const stats = [["بازدید صفحه", analytics.summary.profileViews, Eye], ["مشاهده منو", analytics.summary.menuViews, MenuSquare], ["کلیک مسیریابی", analytics.summary.directionClicks, MapPin], ["دریافت پیشنهاد", analytics.summary.offerClaims, BadgePercent], ["استفاده موفق", analytics.summary.redemptions, ScanLine]] as const;
  const funnels = [
    ["بازدید ← منو", percent(analytics.summary.menuViews, analytics.summary.profileViews)],
    ["پیشنهاد ← دریافت کد", percent(analytics.summary.offerClaims, analytics.summary.profileViews)],
    ["کد ← استفاده حضوری", percent(analytics.summary.redemptions, analytics.summary.offerClaims)],
  ] as const;
  return <DashboardShell>
    <div className="dash-top"><div><h1>{cafe.name ? `سلام، ${cafe.name} 👋` : "سلام 👋"}</h1><span className="muted">عملکرد واقعی کافه در ۳۰ روز اخیر</span></div></div>
    <div className="owner-links"><Link href="/dashboard/menu">قیمت و موجودی</Link><Link href="/dashboard/redeem">اعتبارسنجی کد</Link><Link href="/dashboard/orders">سفارش‌ها</Link></div>
    <div className="stat-grid">{stats.map(([label, value, Icon]) => <div className="stat-card" key={label}><span><Icon size={14} style={{ display: "inline" }} /> {label}</span><strong>{toPersianDigits(value)}</strong></div>)}</div>
    <div className="dash-grid"><section className="panel"><h2>روند بازدید</h2><AnalyticsChart values={analytics.dailyViews} /></section><section className="panel"><h2>فعالیت‌های تازه</h2>{analytics.recent.length ? <div className="activity-list">{analytics.recent.map((event) => <div className="activity" key={event.id}><span className="activity-icon"><ScanLine size={17} /></span><div><strong>{event.label}</strong><div className="muted">{new Date(event.createdAt).toLocaleString("fa-IR", { timeZone: "Asia/Tehran" })}</div></div></div>)}</div> : <div className="empty-state"><p>هنوز رویدادی ثبت نشده است.</p></div>}</section></div>
    <section className="panel" style={{ marginTop: 18 }}><h2>قیف جذب مشتری</h2><div className="grid-3">{funnels.map(([label, value]) => <div key={label}><span className="muted">{label}</span><h3>{toPersianDigits(value)}٪</h3></div>)}</div></section>
  </DashboardShell>;
}
