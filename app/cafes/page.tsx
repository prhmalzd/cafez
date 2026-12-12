import type { Metadata } from "next";
import { CafeResults } from "@/components/cafe-results";
import { PublicShell } from "@/components/public-shell";
import { getApprovedCafes } from "@/lib/live-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "کشف کافه‌ها", description: "کافه‌های شهر را بر اساس محله، امکانات، ساعات کاری و پیشنهادها پیدا کنید." };

export default async function CafesPage() {
  return <PublicShell><div className="container"><CafeResults cafes={await getApprovedCafes()} /></div></PublicShell>;
}
