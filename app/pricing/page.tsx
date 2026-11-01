import Link from "next/link";
import { PublicShell } from "@/components/public-shell";

export default function PricingPage() {
  return <PublicShell><header className="page-hero container" style={{ textAlign: "center" }}><span className="eyebrow">تعرفه‌ها</span><h1>تعرفه عمومی هنوز اعلام نشده است</h1><p style={{ marginInline: "auto" }}>برای جلوگیری از نمایش قیمت یا امکانات فرضی، این صفحه تا زمان ثبت تعرفه‌های نهایی فقط وضعیت فعلی را نشان می‌دهد.</p><div style={{ marginTop: 24 }}><Link href="/dashboard/onboarding" className="button button-primary">ثبت اطلاعات کافه</Link></div></header></PublicShell>;
}
