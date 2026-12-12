"use client";

import { FolderPlus, Pencil, Plus, Trash2, X } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuCategory, MenuItem } from "@/lib/types";
import { formatToman } from "@/lib/utils";

type ItemDraft = {
  name: string;
  description: string;
  price: string;
  ingredients: string;
  badges: string;
  available: boolean;
  featured: boolean;
  orderable: boolean;
};

type EditorState = { categoryId: string; id: string; editing: boolean; newCategoryId: string; image?: string } | null;

const emptyDraft: ItemDraft = {
  name: "", description: "", price: "", ingredients: "", badges: "", available: true, featured: false, orderable: true,
};

export function MenuManager({ initialCategories: categories, cafeId }: { initialCategories: MenuCategory[]; cafeId: string }) {
  const [quick,setQuick] = useState<{id:string;price:string}|null>(null);
  const router = useRouter();
  const [editor, setEditor] = useState<EditorState>(null);
  const [draft, setDraft] = useState<ItemDraft>(emptyDraft);
  const [categoryName, setCategoryName] = useState("");
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const itemCount = categories.reduce((total, category) => total + category.items.length, 0);
  const endpoint = `/api/dashboard/cafes/${cafeId}`;

  async function change(action: string, data: object, file?: File | null) {
    if (saving) return false;
    setSaving(true);
    setNotice("");
    try {
      let payload = data;
      if (file) {
        const form = new FormData();
        form.set("file", file);
        form.set("kind", "menu_item");
        const upload = await fetch(`${endpoint}/media`, { method: "POST", body: form });
        const result = await upload.json();
        if (!upload.ok) throw new Error(result.error);
        payload = { ...data, image: result.url };
        setPhoto(null);
        setEditor((current) => current && { ...current, image: result.url });
      }
      const response = await fetch(`${endpoint}/menu`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action, data: payload }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      setNotice("تغییرات ذخیره شد.");
      router.refresh();
      return true;
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "ذخیره تغییرات انجام نشد.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  function openNewItem(categoryId = categories[0]?.id ?? "") {
    setDraft(emptyDraft);
    setPhoto(null);
    setCategoryName("");
    setNotice("");
    setEditor({ categoryId, id: crypto.randomUUID(), newCategoryId: crypto.randomUUID(), editing: false });
  }
  function openEditItem(categoryId: string, item: MenuItem) {
    setDraft({
      name: item.name,
      description: item.description,
      price: String(item.price),
      ingredients: (item.ingredients ?? []).join("، "),
      badges: (item.badges ?? []).join("، "),
      available: item.available,
      featured: Boolean(item.featured),
      orderable: item.orderable !== false,
    });
    setPhoto(null);
    setCategoryName("");
    setNotice("");
    setEditor({ categoryId, id: item.id, newCategoryId: crypto.randomUUID(), editing: true });
  }

  async function submitItem(event: FormEvent) {
    event.preventDefault();
    if (!editor) return;
    const price = Number(draft.price);
    if (!draft.name.trim() || !Number.isFinite(price) || price < 0) return;
    const item: MenuItem = {
      id: editor.id,
      name: draft.name.trim(),
      description: draft.description.trim(),
      price,
      available: draft.available,
      featured: draft.featured,
      orderable: draft.orderable,
      ingredients: draft.ingredients.split(/[،,]/).map((value) => value.trim()).filter(Boolean),
      badges: draft.badges.split(/[،,]/).map((value) => value.trim()).filter(Boolean),
    };
    const saved = await change(editor.editing ? "edit" : "create", {
      ...item,
      categoryId: editor.categoryId || editor.newCategoryId,
      categoryName: editor.categoryId ? undefined : categoryName.trim(),
      image: editor.image,
    }, photo);
    if (saved) setEditor(null);
  }

  async function addCategory(event: FormEvent) {
    event.preventDefault();
    if (await change("addCategory", { categoryId: crypto.randomUUID(), categoryName: categoryName.trim() })) {
      setCategoryName("");
      setShowCategoryForm(false);
    }
  }

  function deleteCategory(category: MenuCategory) {
    if (window.confirm(`دسته «${category.name}» و آیتم‌های آن حذف شوند؟`)) {
      void change("deleteCategory", { id: category.id });
    }
  }
  return <>
    <div className="dash-top">
      <div><h1>مدیریت منو</h1><span className="muted">{categories.length.toLocaleString("fa-IR")} دسته و {itemCount.toLocaleString("fa-IR")} آیتم؛ قیمت و موجودی را همین‌جا به‌روز کنید.</span></div>
      <div className="table-actions">
        <button onClick={() => setShowCategoryForm(true)} className="button button-outline button-small"><FolderPlus size={16} /> دسته جدید</button>
        <button onClick={() => openNewItem()} disabled={saving} className="button button-primary button-small"><Plus size={16} /> افزودن محصول</button>
      </div>
    </div>

    {notice && <div className="status-message" role="status">{notice}</div>}

    {categories.map((category) => <section className="panel menu-admin-section" key={category.id}>
      <div className="panel-head">
        <div><h2>{category.name}</h2><span className="muted">{category.items.length.toLocaleString("fa-IR")} آیتم</span></div>
        <div className="table-actions"><button onClick={() => openNewItem(category.id)} className="button button-outline button-small"><Plus size={15} /> آیتم جدید</button><button disabled={saving} onClick={() => deleteCategory(category)} className="icon-button danger-button" aria-label={`حذف دسته ${category.name}`}><Trash2 size={16} /></button></div>
      </div>
      {category.items.length ? <div className="table-scroll"><table className="table"><thead><tr><th>آیتم</th><th>قیمت</th><th>موجودی</th><th>عملیات</th></tr></thead><tbody>{category.items.map((item) => <tr key={item.id}><td><strong>{item.name}</strong>{item.featured && <span className="mini-status">محبوب</span>}<div className="muted item-description">{item.description || "بدون توضیح"}</div></td><td>{quick?.id===item.id ? <form className="quick-price" onSubmit={async e=>{
        e.preventDefault();
        if(await change("price",{id:item.id,price:Number(quick.price)})) setQuick(null);
      }}>
        <input aria-label="قیمت به تومان" autoFocus required type="number" min={0} max={2147483647} value={quick.price} onChange={e=>setQuick({id:item.id,price:e.target.value})}/>
        <button disabled={saving}>ثبت</button><button type="button" onClick={()=>setQuick(null)}>لغو</button>
      </form> : <button className="edit-price" aria-label={"تغییر قیمت "+item.name} onClick={()=>setQuick({id:item.id,price:String(item.price)})}>{formatToman(item.price)} <Pencil size={12}/></button>}</td><td><button type="button" disabled={saving} onClick={() => change("availability", { id: item.id, available: !item.available })} className={`switch ${item.available ? "on" : ""}`} aria-label={`تغییر موجودی ${item.name}`} aria-pressed={item.available} /><span className={item.available ? "availability-on" : "availability-off"}>{item.available ? "موجود" : "ناموجود"}</span></td><td><div className="table-actions"><button type="button" onClick={() => openEditItem(category.id, item)} className="icon-button compact-icon" aria-label={`ویرایش ${item.name}`}><Pencil size={15} /></button><button type="button" disabled={saving} onClick={() => { if (window.confirm("این آیتم از منو حذف شود؟")) void change("deleteItem", { id: item.id }); }} className="icon-button compact-icon danger-button" aria-label={`حذف ${item.name}`}><Trash2 size={15} /></button></div></td></tr>)}</tbody></table></div> : <div className="empty-mini"><p>هنوز آیتمی در این دسته نیست.</p><button onClick={() => openNewItem(category.id)} className="button button-soft button-small"><Plus size={15} /> اولین آیتم را اضافه کنید</button></div>}
    </section>)}

    {!categories.length && <div className="empty-state"><h3>منوی شما هنوز دسته‌بندی ندارد</h3><p>اولین محصول و دسته آن را با هم اضافه کنید.</p><button onClick={() => openNewItem()} className="button button-primary"><Plus size={17} /> افزودن اولین محصول</button></div>}

    {showCategoryForm && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCategoryForm(false); }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="category-title"><div className="modal-head"><div><span className="eyebrow">ساختار منو</span><h2 id="category-title">دسته‌بندی جدید</h2></div><button onClick={() => setShowCategoryForm(false)} className="icon-button" aria-label="بستن"><X size={18} /></button></div><form onSubmit={addCategory}><div className="field"><label htmlFor="category-name">نام دسته</label><input id="category-name" autoFocus required className="input" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} placeholder="مثلاً نوشیدنی سرد" /></div><div className="modal-actions"><button type="button" onClick={() => setShowCategoryForm(false)} className="button button-outline">انصراف</button>{notice && <p role="status">{notice}</p>}<button disabled={saving} className="button button-primary">افزودن دسته</button></div></form></div></div>}

    {editor && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (!saving && event.target === event.currentTarget) setEditor(null); }}><div className="modal modal-wide" role="dialog" aria-modal="true" aria-labelledby="item-editor-title"><div className="modal-head"><div><span className="eyebrow">آیتم منو</span><h2 id="item-editor-title">{editor.editing ? "ویرایش آیتم" : "افزودن آیتم جدید"}</h2></div><button disabled={saving} onClick={() => setEditor(null)} className="icon-button" aria-label="بستن"><X size={18} /></button></div><form onSubmit={submitItem}><fieldset disabled={saving} className="product-editor-fields">
      <div className="form-grid"><div className="field"><label htmlFor="item-name">نام آیتم</label><input id="item-name" autoFocus required className="input" value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="مثلاً لاته زعفران" /></div><div className="field"><label htmlFor="item-price">قیمت به تومان</label><input id="item-price" required min="0" step="1" max="2147483647" inputMode="numeric" type="number" className="input" value={draft.price} onChange={(event) => setDraft({ ...draft, price: event.target.value })} placeholder="۱۴۸۰۰۰" /></div></div>
      <div className="field">
        <label htmlFor="product-category">دسته‌بندی</label>
        <select id="product-category" className="input" value={editor.categoryId} onChange={(event) => setEditor({ ...editor, categoryId: event.target.value })}>
          {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          <option value="">ساخت دسته جدید</option>
        </select>
        {!editor.categoryId && <input required maxLength={100} className="input" aria-label="نام دسته جدید" value={categoryName} onChange={(event) => setCategoryName(event.target.value)} />}
      </div>
      <div className="field">
        <label htmlFor="product-photo">عکس محصول</label>
        <input id="product-photo" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setPhoto(event.target.files?.[0] ?? null)} />
        <small>JPG، PNG یا WebP تا ۲ مگابایت</small>
      </div>
      {notice && <p role="status">{notice}</p>}
      <div className="field"><label htmlFor="item-description">توضیح کوتاه</label><textarea id="item-description" className="textarea" rows={3} value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} placeholder="مواد اصلی و طعم آیتم را کوتاه توضیح دهید." /></div>
      <div className="form-grid"><div className="field"><label htmlFor="item-ingredients">مواد اولیه</label><input id="item-ingredients" className="input" value={draft.ingredients} onChange={(event) => setDraft({ ...draft, ingredients: event.target.value })} placeholder="اسپرسو، شیر، زعفران" /><small className="muted">با ویرگول جدا کنید.</small></div><div className="field"><label htmlFor="item-badges">برچسب‌ها</label><input id="item-badges" className="input" value={draft.badges} onChange={(event) => setDraft({ ...draft, badges: event.target.value })} placeholder="وگان، بدون شکر" /><small className="muted">با ویرگول جدا کنید.</small></div></div>
      <div className="form-checks"><label className="checkbox"><input type="checkbox" checked={draft.available} onChange={(event) => setDraft({ ...draft, available: event.target.checked })} /> در منو موجود است</label><label className="checkbox"><input type="checkbox" checked={draft.orderable} onChange={(event) => setDraft({ ...draft, orderable: event.target.checked })} /> قابل پیش‌سفارش بیرون‌بر</label><label className="checkbox"><input type="checkbox" checked={draft.featured} onChange={(event) => setDraft({ ...draft, featured: event.target.checked })} /> نمایش به‌عنوان آیتم محبوب</label></div>
      <div className="modal-actions"><button type="button" disabled={saving} onClick={() => setEditor(null)} className="button button-outline">انصراف</button><button className="button button-primary">{editor.editing ? "ذخیره ویرایش" : "افزودن به منو"}</button></div>
    </fieldset></form></div></div>}
  </>;
}
