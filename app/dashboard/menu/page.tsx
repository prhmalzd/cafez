import { DashboardShell } from "@/components/dashboard-shell";
import { MenuManager } from "@/components/menu-manager";
import { getManagedCafeOrRedirect } from "@/lib/live-data";
export const dynamic = "force-dynamic";
export default async function DashboardMenuPage() { const cafe = await getManagedCafeOrRedirect(); return <DashboardShell><MenuManager initialCategories={cafe.menu} cafeId={cafe.id} /></DashboardShell>; }
