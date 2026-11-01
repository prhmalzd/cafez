import { DashboardShell } from "@/components/dashboard-shell";
import { OrderQueue } from "@/components/order-queue";
import { getManagedCafeOrRedirect } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function OrdersDashboardPage() {
  const cafe = await getManagedCafeOrRedirect();
  return <DashboardShell><OrderQueue cafeId={cafe.id} /></DashboardShell>;
}
