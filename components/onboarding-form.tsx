"use client";

import { ArrowLeft, CheckCircle2, Loader2 } from "lucide-react";
import { FormEvent, useState } from "react";

const initialForm = { name: "", slug: "", neighborhood: "", type: "", shortDescription: "", address: "", phone: "", instagram: "" };

export function OnboardingForm() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(initialForm);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const update = (field: keyof typeof form, value: string) => setForm((current) => ({ ...current, [field]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    if (step < 3) { setStep(step + 1); return; }
    setLoading(true);
    const response = await fetch("/api/cafes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(form) });
    const result = await response.json();
    setLoading(false);
    if (!response.ok) { setError(result.error ?? "ثبت کافه انجام نشد."); return; }
    setDone(true);
  }

  if (done) return <div className="content-card" style={{ textAlign: "center" }}><span className="benefit-icon" style={{ margin: "0 auto 12px" }}><CheckCircle2 /></span><h2>درخواست شما ثبت شد</h2><p>اطلاعات واقعی کافه در Supabase ذخیره شد و پس از تایید مدیر منتشر می‌شود.</p><a href="/dashboard" className="button button-primary">رفتن به پنل</a></div>;

  return <form className="content-card" onSubmit={submit}>
    <div className="quick-filters" style={{ marginBottom: 20 }}><span className={`chip ${step === 1 ? "chip-active" : ""}`}>۱. اطلاعات پایه</span><span className={`chip ${step === 2 ? "chip-active" : ""}`}>۲. راه‌های ارتباطی</span><span className={`chip ${step === 3 ? "chip-active" : ""}`}>۳. تایید نهایی</span></div>
    {step === 1 && <><p className="muted">همه این موارد اختیاری‌اند و بعداً هم می‌توانید تکمیلشان کنید.</p><div className="field"><label>نام کافه (اختیاری)</label><input className="input" value={form.name} onChange={(event) => update("name", event.target.value)} placeholder="نام رسمی کافه" /></div><div className="field"><label>شناسه انگلیسی صفحه (اختیاری)</label><input className="input" dir="ltr" pattern="[a-z0-9-]+" value={form.slug} onChange={(event) => update("slug", event.target.value.toLowerCase())} placeholder="اگر خالی باشد خودکار ساخته می‌شود" /></div><div className="grid-2"><div className="field"><label>محله (اختیاری)</label><input className="input" value={form.neighborhood} onChange={(event) => update("neighborhood", event.target.value)} /></div><div className="field"><label>نوع کافه (اختیاری)</label><select className="select" value={form.type} onChange={(event) => update("type", event.target.value)}><option value="">انتخاب نشده</option><option>قهوه تخصصی</option><option>صبحانه و برانچ</option><option>باغ‌کافه</option><option>کار و مطالعه</option></select></div></div><div className="field"><label>توضیح کوتاه (اختیاری)</label><textarea className="textarea" rows={3} value={form.shortDescription} onChange={(event) => update("shortDescription", event.target.value)} /></div></>}
    {step === 2 && <><div className="field"><label>نشانی کامل (اختیاری)</label><textarea className="textarea" rows={3} value={form.address} onChange={(event) => update("address", event.target.value)} /></div><div className="grid-2"><div className="field"><label>شماره تماس (اختیاری)</label><input className="input" inputMode="tel" value={form.phone} onChange={(event) => update("phone", event.target.value)} /></div><div className="field"><label>اینستاگرام (اختیاری)</label><input className="input" dir="ltr" value={form.instagram} onChange={(event) => update("instagram", event.target.value)} placeholder="https://instagram.com/yourcafe" /></div></div></>}
    {step === 3 && <div><h3>تعهد اطلاعات درست</h3><p className="muted" style={{ lineHeight: 2 }}>با ارسال درخواست تایید می‌کنید که مدیر یا نماینده قانونی این کافه هستید. اطلاعات پس از بررسی دستی منتشر می‌شود.</p><label className="checkbox"><input type="checkbox" required /> قوانین ثبت کسب‌وکار را می‌پذیرم.</label></div>}
    {error && <div className="status-message status-error">{error}</div>}
    <div style={{ display: "flex", gap: 10, marginTop: 20 }}>{step > 1 && <button type="button" className="button button-outline" onClick={() => setStep(step - 1)}>مرحله قبل</button>}<button className="button button-primary" style={{ flex: 1 }} disabled={loading}>{loading ? <Loader2 className="animate-spin" size={17} /> : step === 3 ? "ارسال برای بررسی" : <>مرحله بعد <ArrowLeft size={17} /></>}</button></div>
  </form>;
}
