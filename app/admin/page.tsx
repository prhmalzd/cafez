import { MapPin } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";
import { PromotionAdmin } from "@/components/promotion-admin";
import { requireAdmin } from "@/lib/authz";
import { getAdminData } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();
  const { pending, promotions, amenities } = await getAdminData();
  return <DashboardShell admin>
    <div className="dash-top"><div><h1>بررسی کافه‌ها</h1><span className="muted">مالکیت و کیفیت اطلاعات اولیه را پیش از انتشار بررسی کنید.</span></div>{pending.length > 0 && <span className="demo-pill">{pending.length.toLocaleString("fa-IR")} درخواست تازه</span>}</div>
    <section className="panel"><h2>در انتظار بررسی</h2>{pending.length ? pending.map((cafe) => { const details = [cafe.neighborhood, cafe.cafe_type].filter(Boolean).join(" · "); return <article className="approval-card" key={cafe.id}>{cafe.cover_url && <img src={cafe.cover_url} alt="" />}<div>{cafe.name && <h3 style={{ margin: 0 }}>{cafe.name}</h3>}{details && <p className="muted" style={{ margin: "6px 0", fontSize: ".75rem" }}><MapPin size={13} style={{ display: "inline" }} /> {details}</p>}</div></article>; }) : <div className="empty-state"><p>درخواستی برای بررسی وجود ندارد.</p></div>}</section>
    <PromotionAdmin initial={promotions} />
    <section className="panel" id="taxonomy" style={{ marginTop: 18 }}><h2>امکانات فعال</h2>{amenities.length ? <div className="quick-filters">{amenities.map((item) => <span className="chip" key={item.id}>{item.label}</span>)}</div> : <div className="empty-state"><p>امکاناتی ثبت نشده است.</p></div>}</section>
  </DashboardShell>;
}
