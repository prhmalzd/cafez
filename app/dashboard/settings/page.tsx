import { CafeSettings } from "@/components/cafe-settings";
import { DashboardShell } from "@/components/dashboard-shell";
import { getManagedCafeOrRedirect } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const cafe = await getManagedCafeOrRedirect();
  return <DashboardShell><CafeSettings cafe={cafe} /></DashboardShell>;
}
