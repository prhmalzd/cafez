import { DashboardShell } from "@/components/dashboard-shell";
import { PromotionManager } from "@/components/promotion-manager";
import { getManagedCafeOrRedirect } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function PromotionsPage() {
  const cafe = await getManagedCafeOrRedirect();
  return <DashboardShell><PromotionManager cafeId={cafe.id} cafeSlug={cafe.slug} /></DashboardShell>;
}
