import { DashboardShell } from "@/components/dashboard-shell";
import { RedeemForm } from "@/components/redeem-form";
import { getManagedCafeOrRedirect } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function RedeemPage() {
  const cafe = await getManagedCafeOrRedirect();
  return <DashboardShell><div className="dash-top"><div><h1>اعتبارسنجی پیشنهاد</h1><span className="muted">کد مشتری را پیش از ارائه تخفیف بررسی کنید.</span></div></div><RedeemForm cafeId={cafe.id} /></DashboardShell>;
}
