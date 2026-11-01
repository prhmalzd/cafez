import { DashboardShell } from "@/components/dashboard-shell";
import { OfferManager } from "@/components/offer-manager";
import { getCafeOffersForDashboard, getManagedCafeOrRedirect } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function OffersDashboardPage() {
  const cafe = await getManagedCafeOrRedirect();
  const offers = await getCafeOffersForDashboard(cafe.id);
  return <DashboardShell><OfferManager cafeId={cafe.id} initialOffers={offers} /></DashboardShell>;
}
