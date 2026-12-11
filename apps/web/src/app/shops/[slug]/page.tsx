"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useLocale } from "../../../components/locale-provider";
import WorkspaceHeader from "../../../components/workspace-header";

type Store = { id: string; name: string; slug: string; status: string; account_name: string; account_status: string; verification_status: string | null; business_description: string | null; website: string | null; country_code: string | null };
type DeliverySettings = { deliveryEnabled: boolean; pickupEnabled: boolean; serviceAreas: string[]; deliveryFee: string | null; feeCurrency: string; preparationDays: number; deliveryNoteAr: string | null; deliveryNoteEn: string | null };
type Product = { id: string; title: string; description: string | null; sku: string | null; price: string; currency: string; stockQuantity: number; imageUrl: string | null; videoUrl: string | null; sellerCheckoutUrl: string | null; status: "draft" | "active" | "archived" };
const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "";
const labels = {
  ar: { title:"إدارة المتجر", subtitle:"هذه مساحة إدارة متجرك المرتبط بحسابك التجاري.", home:"الرئيسية", shops:"متاجري", name:"اسم المتجر", save:"حفظ التغييرات", saving:"جارٍ الحفظ...", account:"الحساب التجاري", address:"معرّف المتجر", loading:"جارٍ تحميل بيانات المتجر...", error:"تعذر تحميل المتجر أو لا تملك صلاحية الوصول.", saved:"تم حفظ التغييرات.", back:"العودة إلى المتاجر", viewPublic:"عرض المتجر العام", status:"حالة المتجر", active:"نشط", accountStatus:"حالة الحساب التجاري", accountPending:"الحساب التجاري بانتظار التحقق. لن يظهر المتجر للعامة حتى تكتمل المراجعة.", verificationHelp:"إذا لم تعرف كيف تقدم أدلة النشاط التجاري، افتح تذكرة دعم لطلب قناة التقديم المعتمدة. لا ترسل أرقام الهوية أو المستندات الحساسة داخل نص التذكرة.", verificationHelpLink:"طلب مساعدة بشأن التحقق", accountActive:"الحساب التجاري موثّق ونشط.", verification:"حالة التوثيق", unverified:"غير موثّق", verified:"موثّق", rejected:"مرفوض", products:"المنتجات", addProduct:"إضافة منتج", productName:"اسم المنتج", description:"الوصف", sku:"رمز المنتج (اختياري)", price:"السعر", currency:"العملة", imageUrl:"رابط صورة المنتج (HTTPS)", videoUrl:"رابط فيديو المنتج (HTTPS)", checkoutUrl:"رابط الشراء أو الدفع لدى البائع (HTTPS)", add:"نشر المنتج", adding:"جارٍ الإضافة...", noProducts:"لا توجد منتجات بعد. أضف أول منتج.", draft:"مسودة", reviewPending:"مسودة", published:"منشور", archived:"مؤرشف", resubmit:"نشر المنتج", saveProduct:"حفظ", savedProduct:"تم نشر المنتج في متجرك.", delivery:"إعدادات التوصيل والاستلام", deliveryEnabled:"توصيل إلى المشتري", pickupEnabled:"استلام من المتجر", areas:"المدن والمناطق (افصل بينها بفاصلة)", fee:"رسوم التوصيل (اتركها فارغة للتأكيد لاحقاً)", preparation:"أيام التجهيز المتوقعة", noteAr:"ملاحظات التوصيل بالعربية", noteEn:"Delivery notes in English", saveDelivery:"حفظ إعدادات التوصيل", deliverySaved:"تم حفظ إعدادات التوصيل.", stock:"الكمية في مخزون متجرك", updateStock:"تحديث الكمية", updatingStock:"جارٍ تحديث الكمية...", stockSaved:"تم تحديث كمية المخزون." },
  en: { title:"Shop management", subtitle:"Manage your shop connected to your business account.", home:"Home", shops:"My shops", name:"Shop name", save:"Save changes", saving:"Saving...", account:"Business account", address:"Shop identifier", loading:"Loading shop details...", error:"Could not load this shop or you do not have access.", saved:"Changes saved.", back:"Back to shops", viewPublic:"View public shop", status:"Shop status", active:"Active", accountStatus:"Business account status", accountPending:"Your business account is awaiting verification. The shop will not be public until the review is complete.", verificationHelp:"If you are unsure how to submit business evidence, open a support ticket and ask for the approved submission channel. Do not put ID numbers or sensitive documents in the ticket text.", verificationHelpLink:"Get verification help", accountActive:"Your business account is verified and active.", verification:"Verification status", unverified:"Unverified", verified:"Verified", rejected:"Rejected", products:"Products", addProduct:"Add a product", productName:"Product name", description:"Description", sku:"SKU (optional)", price:"Price", currency:"Currency", imageUrl:"Product image URL (HTTPS)", videoUrl:"Product video URL (HTTPS)", checkoutUrl:"Seller purchase/payment link (HTTPS)", add:"Add product", adding:"Adding...", noProducts:"No products yet. Add your first product.", draft:"Draft", reviewPending:"Draft", published:"Published", archived:"Archived", resubmit:"Publish product", saveProduct:"Save", savedProduct:"Product published in your shop.", delivery:"Delivery and pickup settings", deliveryEnabled:"Deliver to buyer", pickupEnabled:"Customer pickup", areas:"Cities and service areas (comma separated)", fee:"Delivery fee (leave blank to confirm later)", preparation:"Estimated preparation days", noteAr:"Delivery notes in Arabic", noteEn:"Delivery notes in English", saveDelivery:"Save delivery settings", deliverySaved:"Delivery settings saved.", stock:"Your shop stock", updateStock:"Update quantity", updatingStock:"Updating quantity...", stockSaved:"Stock quantity updated." },
};
async function api<T>(slug:string, options?:RequestInit, suffix=""):Promise<T>{
 const response=await fetch(`${API_BASE}/api/stores/${encodeURIComponent(slug)}${suffix}`,{...options,credentials:"include",headers:{"Content-Type":"application/json",...options?.headers}});
 const data=await response.json(); if(!response.ok||data.success!==true) throw new Error(data.error||"Request failed"); return data as T;
}
export default function ShopManagementPage(){
 const params=useParams<{slug:string}>(); const slug=params.slug;
 const { locale } = useLocale(); const [store,setStore]=useState<Store|null>(null);
 const [name,setName]=useState(""); const [loading,setLoading]=useState(true); const [saving,setSaving]=useState(false); const [error,setError]=useState(""); const [message,setMessage]=useState("");
 const [products,setProducts]=useState<Product[]>([]); const [deliveryLoadWarning,setDeliveryLoadWarning]=useState(""); const [delivery,setDelivery]=useState<DeliverySettings>({deliveryEnabled:false,pickupEnabled:false,serviceAreas:[],deliveryFee:null,feeCurrency:"USD",preparationDays:0,deliveryNoteAr:"",deliveryNoteEn:""}); const [savingDelivery,setSavingDelivery]=useState(false); const [addingProduct,setAddingProduct]=useState(false); const [stockDrafts,setStockDrafts]=useState<Record<string,string>>({}); const [savingStockId,setSavingStockId]=useState("");
 const [productForm,setProductForm]=useState({title:"",description:"",sku:"",price:"",currency:"USD",stockQuantity:"0",imageUrl:"",videoUrl:"",sellerCheckoutUrl:""});
 const t=labels[locale]; const dir=locale==="ar"?"rtl":"ltr";
 const load=useCallback(async()=>{setLoading(true);setError("");setDeliveryLoadWarning("");try{const result=await api<{store:Store}>(slug);setStore(result.store);setName(result.store.name);const catalog=await api<{products:Product[]}>(slug,undefined,"/products");setProducts(catalog.products);setStockDrafts(Object.fromEntries(catalog.products.map(product=>[product.id,String(product.stockQuantity)])));try{const deliveryResult=await api<{settings:DeliverySettings}>(slug,undefined,"/delivery-settings");setDelivery(deliveryResult.settings);}catch(cause){console.warn("WASLA delivery settings could not be loaded:",cause);setDeliveryLoadWarning(locale==="ar"?"تعذر تحميل إعدادات التوصيل حالياً. يمكنك متابعة إدارة المتجر، لكن تحقق من الإعدادات قبل حفظها.":"Delivery settings could not be loaded. You can continue managing the shop, but verify these settings before saving.");}}catch(cause){console.error("WASLA shop management load failed:",cause);setError(t.error);}finally{setLoading(false);}},[slug,t.error,locale]);
 useEffect(()=>{void load();},[load]);
 async function save(event:FormEvent<HTMLFormElement>){event.preventDefault();setSaving(true);setError("");setMessage("");try{const result=await api<{store:Store}>(slug,{method:"PATCH",body:JSON.stringify({name:name.trim()})});setStore(result.store);setName(result.store.name);setMessage(t.saved);}catch{setError(t.error);}finally{setSaving(false);}}
 async function saveDelivery(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setSavingDelivery(true);setError("");setMessage("");
  try{
   const payload={...delivery,serviceAreas:delivery.serviceAreas.map(area=>area.trim()).filter(Boolean),deliveryFee:delivery.deliveryFee?.trim()||null};
   const result=await api<{settings:DeliverySettings}>(slug,{method:"PATCH",body:JSON.stringify(payload)},"/delivery-settings");
   setDelivery(result.settings);setMessage(t.deliverySaved);
  }catch(cause){setError(cause instanceof Error?cause.message:t.error);}
  finally{setSavingDelivery(false);}
 }
 async function addProduct(event:FormEvent<HTMLFormElement>){
  event.preventDefault();setAddingProduct(true);setError("");setMessage("");
  try{
   const result=await api<{product:Product}>(slug,{method:"POST",body:JSON.stringify({
    ...productForm,price:productForm.price,stockQuantity:Number(productForm.stockQuantity),
    imageUrl:productForm.imageUrl.trim()||null,videoUrl:productForm.videoUrl.trim()||null,sellerCheckoutUrl:productForm.sellerCheckoutUrl.trim()||null,status:"active"
   })},"/products");
   setProducts(current=>[result.product,...current]);
   setProductForm({title:"",description:"",sku:"",price:"",currency:"USD",stockQuantity:"0",imageUrl:"",videoUrl:"",sellerCheckoutUrl:""});
   const publiclyVisible = store?.status === "active" && store.account_status === "active" && store.verification_status === "verified";
   setMessage(publiclyVisible
    ? t.savedProduct
    : locale === "ar"
     ? "تم نشر المنتج في متجرك، وسيظهر للزوار بعد تفعيل المتجر وتوثيق النشاط."
     : "Product published in your shop. It will become public once the store is active and the business is verified.");
  }catch(cause){setError(cause instanceof Error?cause.message:t.error);}
  finally{setAddingProduct(false);}
 }
 async function updateStock(product:Product){
  const raw=stockDrafts[product.id]??String(product.stockQuantity); const quantity=Number(raw);
  if(!Number.isSafeInteger(quantity)||quantity<0){setError(locale==="ar"?"أدخل كمية صحيحة غير سالبة.":"Enter a valid non-negative whole number.");return;}
  setSavingStockId(product.id);setError("");setMessage("");
  try{const result=await api<{product:Product}>(slug,{method:"PATCH",body:JSON.stringify({stockQuantity:quantity})},`/products/${product.id}`);setProducts(current=>current.map(item=>item.id===product.id?result.product:item));setStockDrafts(current=>({...current,[product.id]:String(result.product.stockQuantity)}));setMessage(t.stockSaved);}
  catch(cause){setError(cause instanceof Error?cause.message:t.error);}
  finally{setSavingStockId("");}
 }
 async function updateProductStatus(product:Product,status:Product["status"]){
  try{
   const result=await api<{product:Product}>(slug,{method:"PATCH",body:JSON.stringify({status})},`/products/${product.id}`);
   setProducts(current=>current.map(item=>item.id===product.id?result.product:item));
  }catch(cause){setError(cause instanceof Error?cause.message:t.error);}
 }

 return <main className="min-h-screen bg-[#f5f6f8] text-[#17263d]" lang={locale} dir={dir}>
  <WorkspaceHeader section="shops" />
  <div className="mx-auto max-w-[1480px] px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
   <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
    <div>
     <p className="text-xs font-bold uppercase tracking-[.22em] text-[#a17b3d]">WASLA MERCHANT WORKSPACE</p>
     <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">{t.title}</h1>
     <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-500">{t.subtitle}</p>
    </div>
    <div className="flex flex-wrap gap-2">
     <Link href="/shops" className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition hover:border-[#c6a15b]">{t.back}</Link>
     {store&&<Link href={`/store/${encodeURIComponent(store.slug)}`} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center rounded-xl bg-[#17263d] px-4 text-sm font-bold text-white shadow-sm transition hover:bg-[#263e5e]">{t.viewPublic} ↗</Link>}
    </div>
   </div>

   {error&&<div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800" role="alert"><span>{error}</span><button type="button" onClick={()=>void load()} className="font-bold underline">{locale==="ar"?"إعادة المحاولة":"Try again"}</button></div>}
   {message&&<div className="mb-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800" role="status">{message}</div>}

   {loading?<div className="grid gap-4 md:grid-cols-2"><div className="h-44 animate-pulse rounded-3xl bg-slate-200"/><div className="h-44 animate-pulse rounded-3xl bg-slate-200"/><div className="h-80 animate-pulse rounded-3xl bg-slate-200 md:col-span-2"/></div>:store&&<>
    <section className="mb-6 overflow-hidden rounded-[28px] bg-[#17263d] text-white shadow-[0_22px_65px_rgba(23,38,61,.14)]">
     <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1fr_auto] lg:items-center lg:p-10">
      <div>
       <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[.16em] text-[#e2c88e]"><span className="h-2 w-2 rounded-full bg-[#e2c88e]"/>{locale==="ar"?"مساحة التاجر":"MERCHANT CONTROL CENTER"}</div>
       <h2 className="mt-4 text-2xl font-black sm:text-3xl">{store.name}</h2>
       <p className="mt-2 max-w-2xl text-sm leading-7 text-slate-300">{store.business_description?.trim()|| (locale==="ar"?"أدر هوية متجرك ومنتجاتك وتجهيز الطلبات من مساحة واحدة.":"Manage your storefront identity, catalogue and fulfilment from one workspace.")}</p>
       <div className="mt-5 flex flex-wrap gap-2">
        <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">{t.status}: {store.status==="active"?t.active:store.status}</span>
        <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold">{t.verification}: {store.verification_status==="verified"?t.verified:store.verification_status==="rejected"?t.rejected:t.unverified}</span>
       </div>
      </div>
      <div className="grid h-24 w-24 place-items-center rounded-[26px] border border-[#d7b873]/35 bg-white/5 font-serif text-5xl font-black text-[#e2c88e] lg:h-32 lg:w-32">W</div>
     </div>
     <div className="grid grid-cols-2 border-t border-white/10 sm:grid-cols-4">
      <div className="p-4 sm:px-7"><p className="text-xs text-slate-400">{locale==="ar"?"إجمالي المنتجات":"Total products"}</p><p className="mt-1 text-2xl font-black">{products.length}</p></div>
      <div className="border-s border-white/10 p-4 sm:px-7"><p className="text-xs text-slate-400">{locale==="ar"?"منتجات منشورة":"Published"}</p><p className="mt-1 text-2xl font-black">{products.filter(p=>p.status==="active").length}</p></div>
      <div className="border-t border-white/10 p-4 sm:border-t-0 sm:border-s sm:px-7"><p className="text-xs text-slate-400">{locale==="ar"?"مسودات":"Drafts"}</p><p className="mt-1 text-2xl font-black">{products.filter(p=>p.status==="draft").length}</p></div>
      <div className="border-s border-t border-white/10 p-4 sm:border-t-0 sm:px-7"><p className="text-xs text-slate-400">{locale==="ar"?"مخزون منخفض":"Low stock"}</p><p className="mt-1 text-2xl font-black">{products.filter(p=>p.stockQuantity>0&&p.stockQuantity<=5).length}</p></div>
     </div>
    </section>

    {(store.account_status!=="active"||store.verification_status!=="verified")&&<section className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-950">
     <div className="flex items-start gap-3"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-amber-100 font-black">!</span><div><h3 className="font-extrabold">{locale==="ar"?"متجرك غير متاح للعامة بعد":"Your storefront is not public yet"}</h3><p className="mt-1 text-sm leading-7">{t.accountPending}</p><p className="mt-2 text-sm leading-7">{t.verificationHelp} <Link href="/support?category=trade_business" className="font-bold underline">{t.verificationHelpLink} ↗</Link></p></div></div>
    </section>}

    <div className="mb-5 flex flex-wrap gap-2">
     <a href="#identity" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:border-[#c6a15b]">{locale==="ar"?"هوية المتجر":"Store identity"}</a>
     <a href="#catalogue" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:border-[#c6a15b]">{t.products}</a>
     <a href="#fulfilment" className="rounded-full border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 hover:border-[#c6a15b]">{t.delivery}</a>
    </div>

    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(320px,.8fr)]">
     <div className="space-y-6">
      <section id="catalogue" className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_35px_rgba(23,38,61,.04)] sm:p-7">
       <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#a17b3d]">01 / CATALOGUE</p><h2 className="mt-2 text-2xl font-black">{t.products}</h2><p className="mt-1 text-sm text-slate-500">{locale==="ar"?"أضف منتجاتك وتابع الأسعار والكميات وحالة النشر.":"Create products and manage pricing, inventory and publication status."}</p></div><span className="rounded-xl bg-slate-100 px-3 py-2 text-sm font-black">{products.length}</span></div>
       <div className="grid gap-5 lg:grid-cols-[minmax(0,.85fr)_minmax(0,1.15fr)]">
        <form className="rounded-2xl border border-[#e9e3d5] bg-[#fbfaf7] p-4 sm:p-5" onSubmit={addProduct}>
         <h3 className="mb-4 text-lg font-extrabold">{t.addProduct}</h3>
         <div className="space-y-3">
          <label className="block text-xs font-bold text-slate-600">{t.productName}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-[#b89545] focus:ring-4 focus:ring-[#c6a15b]/10" required minLength={2} maxLength={180} value={productForm.title} onChange={e=>setProductForm(v=>({...v,title:e.target.value}))}/></label>
          <label className="block text-xs font-bold text-slate-600">{t.description}<textarea className="mt-1.5 min-h-24 w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none focus:border-[#b89545]" maxLength={5000} value={productForm.description} onChange={e=>setProductForm(v=>({...v,description:e.target.value}))}/></label>
          <div className="grid grid-cols-2 gap-3">
           <label className="text-xs font-bold text-slate-600">{t.price}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" required type="number" min="0" step="0.01" value={productForm.price} onChange={e=>setProductForm(v=>({...v,price:e.target.value}))}/></label>
           <label className="text-xs font-bold text-slate-600">{t.currency}<select className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" value={productForm.currency} onChange={e=>setProductForm(v=>({...v,currency:e.target.value}))}><option>USD</option><option>EUR</option><option>TRY</option><option>GBP</option><option>SAR</option><option>AED</option></select></label>
           <label className="text-xs font-bold text-slate-600">{t.stock}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" required type="number" min="0" step="1" value={productForm.stockQuantity} onChange={e=>setProductForm(v=>({...v,stockQuantity:e.target.value}))}/></label>
           <label className="text-xs font-bold text-slate-600">{t.sku}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" maxLength={80} value={productForm.sku} onChange={e=>setProductForm(v=>({...v,sku:e.target.value}))}/></label>
          </div>
          <label className="block text-xs font-bold text-slate-600">{t.imageUrl}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" type="url" placeholder="https://" value={productForm.imageUrl} onChange={e=>setProductForm(v=>({...v,imageUrl:e.target.value}))}/></label>
          <label className="block text-xs font-bold text-slate-600">{t.videoUrl}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" type="url" placeholder="https://" value={productForm.videoUrl} onChange={e=>setProductForm(v=>({...v,videoUrl:e.target.value}))}/></label>
          <label className="block text-xs font-bold text-slate-600">{t.checkoutUrl}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm" type="url" placeholder="https://" value={productForm.sellerCheckoutUrl} onChange={e=>setProductForm(v=>({...v,sellerCheckoutUrl:e.target.value}))}/></label>
          <p className="rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-900">{locale==="ar"?"رابط الشراء الحالي يحوّل العميل إلى البائع مباشرة. لا توجد معالجة دفع داخل WASLA لهذا المسار حتى الآن.":"The current purchase link redirects customers to the seller. WASLA does not process payments in this flow yet."}</p>
          <button type="submit" disabled={addingProduct} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#17263d] px-5 text-sm font-extrabold text-white transition hover:bg-[#263e5e] disabled:opacity-50">{addingProduct?t.adding:t.add}<span>↗</span></button>
         </div>
        </form>
        <div className="space-y-3">
         {products.length===0?<div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center"><span className="text-3xl text-[#b89545]">◇</span><h3 className="mt-3 font-extrabold">{t.noProducts}</h3><p className="mt-1 text-xs leading-6 text-slate-500">{locale==="ar"?"ابدأ بإضافة منتج حقيقي مع سعر وصورة ومخزون دقيق.":"Start with a real product, accurate price, image and stock quantity."}</p></div>:products.map(product=><article key={product.id} className="flex gap-3 rounded-2xl border border-slate-200 p-3 sm:gap-4 sm:p-4">
          <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 sm:h-24 sm:w-24">{product.imageUrl?<img src={product.imageUrl} alt={product.title} loading="lazy" className="h-full w-full object-cover"/>:<div className="grid h-full place-items-center font-serif text-3xl font-black text-[#c6a15b]">W</div>}</div>
          <div className="min-w-0 flex-1">
           <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><h3 className="font-extrabold leading-6">{product.title}</h3><p className="mt-1 text-sm font-bold text-[#96723a]">{product.price} {product.currency}</p></div><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${product.status==="active"?"bg-emerald-50 text-emerald-700":product.status==="archived"?"bg-slate-100 text-slate-600":"bg-amber-50 text-amber-700"}`}>{product.status==="active"?t.published:product.status==="archived"?t.archived:t.reviewPending}</span></div>
           {product.description&&<p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{product.description}</p>}
           <div className="mt-3 flex flex-wrap items-end gap-2"><label className="min-w-0 flex-1 text-[11px] font-bold text-slate-500">{t.stock}<input aria-label={`${t.stock}: ${product.title}`} type="number" min="0" step="1" value={stockDrafts[product.id]??String(product.stockQuantity)} onChange={event=>setStockDrafts(current=>({...current,[product.id]:event.target.value}))} className="mt-1 min-h-9 w-full rounded-lg border border-slate-200 bg-white px-2 text-sm text-[#17263d]"/></label><button type="button" onClick={()=>void updateStock(product)} disabled={savingStockId===product.id||Number(stockDrafts[product.id]??product.stockQuantity)===product.stockQuantity} className="min-h-9 rounded-lg border border-slate-200 px-3 text-xs font-bold disabled:opacity-40">{savingStockId===product.id?t.updatingStock:t.updateStock}</button>{product.status==="archived"&&<button type="button" onClick={()=>void updateProductStatus(product,"active")} className="min-h-9 rounded-lg bg-[#17263d] px-3 text-xs font-bold text-white">{t.resubmit}</button>}</div>
          </div>
         </article>)}
        </div>
       </div>
      </section>

      <section id="fulfilment" className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_35px_rgba(23,38,61,.04)] sm:p-7">
       <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#a17b3d]">02 / FULFILMENT</p><h2 className="mt-2 text-2xl font-black">{t.delivery}</h2>
       {deliveryLoadWarning&&<p role="status" className="mt-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{deliveryLoadWarning}</p>}
       <form onSubmit={saveDelivery} className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm font-bold"><input type="checkbox" checked={delivery.deliveryEnabled} onChange={e=>setDelivery(v=>({...v,deliveryEnabled:e.target.checked}))}/>{t.deliveryEnabled}</label>
        <label className="flex min-h-12 items-center gap-3 rounded-xl border border-slate-200 px-4 text-sm font-bold"><input type="checkbox" checked={delivery.pickupEnabled} onChange={e=>setDelivery(v=>({...v,pickupEnabled:e.target.checked}))}/>{t.pickupEnabled}</label>
        <label className="block text-xs font-bold text-slate-600 md:col-span-2">{t.areas}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" value={delivery.serviceAreas.join(", ")} onChange={e=>setDelivery(v=>({...v,serviceAreas:e.target.value.split(",")}))} placeholder={locale==="ar"?"إسطنبول، أنقرة":"Istanbul, Ankara"}/></label>
        <label className="block text-xs font-bold text-slate-600">{t.fee}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" inputMode="decimal" value={delivery.deliveryFee??""} onChange={e=>setDelivery(v=>({...v,deliveryFee:e.target.value}))} placeholder="—"/></label>
        <label className="block text-xs font-bold text-slate-600">{t.currency}<select className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" value={delivery.feeCurrency} onChange={e=>setDelivery(v=>({...v,feeCurrency:e.target.value}))}><option>USD</option><option>EUR</option><option>TRY</option><option>GBP</option><option>SAR</option><option>AED</option></select></label>
        <label className="block text-xs font-bold text-slate-600">{t.preparation}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" type="number" min="0" max="90" step="1" value={delivery.preparationDays} onChange={e=>setDelivery(v=>({...v,preparationDays:Number(e.target.value)}))}/></label>
        <label className="block text-xs font-bold text-slate-600">{t.noteAr}<textarea className="mt-1.5 min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm" maxLength={1000} value={delivery.deliveryNoteAr??""} onChange={e=>setDelivery(v=>({...v,deliveryNoteAr:e.target.value}))}/></label>
        <label className="block text-xs font-bold text-slate-600">{t.noteEn}<textarea className="mt-1.5 min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm" maxLength={1000} value={delivery.deliveryNoteEn??""} onChange={e=>setDelivery(v=>({...v,deliveryNoteEn:e.target.value}))}/></label>
        <p className="rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-600 md:col-span-2">{locale==="ar"?"لا تعتبر مدة التجهيز أو رسوم التوصيل تأكيداً لشركة شحن أو موعد تسليم. اتفق مع المشتري على التفاصيل قبل إتمام البيع.":"Preparation estimates and delivery fees do not confirm a carrier or delivery date. Agree the details with the buyer before completing a sale."}</p>
        <button type="submit" disabled={savingDelivery} className="min-h-12 rounded-xl bg-[#17263d] px-5 text-sm font-extrabold text-white disabled:opacity-50 md:col-span-2">{savingDelivery?t.saving:t.saveDelivery} ↗</button>
       </form>
      </section>
     </div>

     <aside className="space-y-6">
      <section id="identity" className="scroll-mt-24 rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_35px_rgba(23,38,61,.04)] sm:p-6">
       <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#a17b3d]">03 / STORE IDENTITY</p><h2 className="mt-2 text-xl font-black">{locale==="ar"?"هوية المتجر":"Store identity"}</h2>
       <form className="mt-4 space-y-3" onSubmit={save}><label className="block text-xs font-bold text-slate-600">{t.name}<input className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-200 px-3 text-sm" value={name} onChange={e=>setName(e.target.value)} minLength={2} maxLength={120} required/></label><button type="submit" disabled={saving||name.trim().length<2} className="min-h-11 w-full rounded-xl border border-[#c6a15b] bg-[#fbf8f0] px-4 text-sm font-extrabold text-[#765b2e] disabled:opacity-50">{saving?t.saving:t.save}</button></form>
       <div className="mt-5 space-y-3 border-t border-slate-100 pt-4 text-sm"><div className="flex justify-between gap-3"><span className="text-slate-500">{t.account}</span><strong className="text-end">{store.account_name}</strong></div><div className="flex justify-between gap-3"><span className="text-slate-500">{t.address}</span><strong dir="ltr" className="max-w-[65%] break-all text-end">/store/{store.slug}</strong></div>{store.website&&<div className="flex justify-between gap-3"><span className="text-slate-500">Website</span><strong dir="ltr" className="max-w-[65%] break-all text-end">{store.website}</strong></div>}</div>
      </section>
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_35px_rgba(23,38,61,.04)] sm:p-6">
       <p className="text-[11px] font-extrabold uppercase tracking-[.18em] text-[#a17b3d]">STORE HEALTH</p><h2 className="mt-2 text-xl font-black">{locale==="ar"?"حالة المتجر":"Store readiness"}</h2>
       <div className="mt-4 space-y-3">{[{label:t.status,ok:store.status==="active",value:store.status==="active"?t.active:store.status},{label:t.accountStatus,ok:store.account_status==="active",value:store.account_status==="active"?t.active:(locale==="ar"?"بانتظار التحقق":"Pending")},{label:t.verification,ok:store.verification_status==="verified",value:store.verification_status==="verified"?t.verified:store.verification_status==="rejected"?t.rejected:t.unverified},{label:locale==="ar"?"بيانات التوصيل":"Delivery setup",ok:delivery.deliveryEnabled||delivery.pickupEnabled,value:delivery.deliveryEnabled||delivery.pickupEnabled?(locale==="ar"?"مفعّل":"Configured"):(locale==="ar"?"يحتاج إعداد":"Needs setup")}].map((item,index)=><div key={index} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3"><span className="text-xs font-semibold text-slate-600">{item.label}</span><span className={`text-xs font-extrabold ${item.ok?"text-emerald-700":"text-amber-700"}`}>{item.ok?"✓ ":"• "}{item.value}</span></div>)}</div>
       <p className="mt-4 text-xs leading-6 text-slate-500">{locale==="ar"?"هذه مؤشرات إعداد فقط؛ لا تعني أن الدفع أو الشحن أو البيع الدولي مفعّل تلقائياً.":"These are setup indicators only; they do not mean payments, carrier shipping or international sales are automatically enabled."}</p>
      </section>
     </aside>
    </div>
   </>}
   <footer className="mt-10 border-t border-slate-200 py-6 text-center text-xs text-slate-400">{locale==="ar"?"وصلة · مساحة التاجر":"WASLA · Merchant workspace"}</footer>
  </div>
 </main>;
}
}
