"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import WorkspaceHeader from "@/components/workspace-header";

type OfficialProduct = {
  id: string;
  category_slug: string;
  title_ar: string;
  title_en: string;
  description_ar: string | null;
  description_en: string | null;
  price: string;
  currency: string;
  availability_status: "available" | "limited" | "unavailable" | "needs_confirmation";
  image_url: string | null;
  created_at: string;
  deliveryCountries: string[];
  estimatedDeliveryDaysMin: number;
  estimatedDeliveryDaysMax: number;
};

const categories = [
  { slug: "electronics", ar: "إلكترونيات", en: "Electronics", icon: "⌁" },
  { slug: "home-living", ar: "المنزل", en: "Home", icon: "⌂" },
  { slug: "fashion", ar: "الأزياء", en: "Fashion", icon: "◇" },
  { slug: "beauty", ar: "الجمال", en: "Beauty", icon: "✧" },
  { slug: "sports-outdoors", ar: "الرياضة", en: "Sports", icon: "↗" },
  { slug: "business-tools", ar: "الأعمال", en: "Business", icon: "▤" },
  { slug: "design-marketing", ar: "التصميم", en: "Design", icon: "◈" },
  { slug: "video-content", ar: "صناعة المحتوى", en: "Creator", icon: "▷" },
  { slug: "learning", ar: "التعليم", en: "Learning", icon: "▧" },
  { slug: "daily-life", ar: "الحياة اليومية", en: "Lifestyle", icon: "☼" },
  { slug: "other", ar: "أخرى", en: "Other", icon: "＋" },
];

export default function OfficialStorePage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [products, setProducts] = useState<OfficialProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [selected, setSelected] = useState<OfficialProduct | null>(null);
  const [destinationCountry, setDestinationCountry] = useState("");
  const [catalogueCountry, setCatalogueCountry] = useState("");
  const [customerNote, setCustomerNote] = useState("");
  const [requesting, setRequesting] = useState(false);
  const [requestMessage, setRequestMessage] = useState("");
  const [requestError, setRequestError] = useState(false);
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "available" | "limited">("all");
  const [catalogueRetry, setCatalogueRetry] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const t = ar ? {
    search: "ابحث عن المنتجات والعلامات التجارية", ship: "التوصيل إلى", heroTag: "اختيارات وصلة لهذا الموسم",
    heroTitle: "كل ما تبحث عنه، في مكان واحد.", heroText: "اكتشف منتجات مختارة بعناية، وتصفّح بسهولة حتى تجد ما يناسبك.",
    shopNow: "اكتشف المنتجات", categories: "تسوّق حسب الفئة", popular: "اكتشف الأقسام",
    campaign: "تسوّق بذكاء", campaignText: "خيارات واضحة. تفاصيل شفافة. تأكيد قبل الشراء.",
    products: "تسوّق منتجات المتجر الرسمي", all: "كل المنتجات", sort: "ترتيب حسب",
    newest: "الأحدث", low: "السعر: الأقل أولاً", high: "السعر: الأعلى أولاً",
    filters: "تصفية", reset: "مسح الفلاتر", availability: "التوفر", allStatus: "كل الحالات",
    available: "متوفر", limited: "توفر محدود", details: "عرض التفاصيل", noProducts: "لا توجد منتجات لعرضها حالياً",
    noMatch: "لا توجد نتائج مطابقة", enterCountry: "أدخل رمز بلد التوصيل لعرض المنتجات والأسعار المعتمدة",
    countryHint: "اكتب رمز الدولة من حرفين، مثل TR لتركيا أو US لأمريكا.",
    loadError: "تعذر تحميل المنتجات. حاول مرة أخرى.", retry: "إعادة المحاولة",
    productCount: "منتج", footer: "المتجر الرسمي من وصلة مستقل عن متاجر الأعضاء.",
    close: "إغلاق", price: "السعر", delivery: "دول التوصيل", deliveryTime: "مدة التوصيل التقديرية",
    days: "يوم", chooseDestination: "اختر بلد التوصيل", note: "ملاحظة (اختياري)",
    request: "اطلب تأكيد التوفر", sending: "جارٍ إرسال الطلب...",
    success: "تم تسجيل طلبك للتحقق من المورد. لم يتم خصم أي مبلغ ولم تتم عملية شراء.",
    login: "سجّل الدخول أولاً لحفظ طلبك.", error: "تعذر تسجيل الطلب. حاول مرة أخرى.",
    disclaimer: "هذا طلب للتحقق من التوفر والتوصيل فقط، وليس عملية شراء أو دفع.",
    searchClear: "مسح البحث", wishlist: "أضف للمفضلة",
  } : {
    search: "Search products and brands", ship: "Ship to", heroTag: "THE WASLA EDIT",
    heroTitle: "Everything you love. All in one place.", heroText: "Discover carefully selected products and find your next favourite with ease.",
    shopNow: "Explore products", categories: "Shop by category", popular: "Explore departments",
    campaign: "A smarter way to shop", campaignText: "Clear choices. Transparent details. Supplier confirmation before purchase.",
    products: "Shop the official store", all: "All products", sort: "Sort by",
    newest: "Newest", low: "Price: low to high", high: "Price: high to low",
    filters: "Filters", reset: "Clear filters", availability: "Availability", allStatus: "All",
    available: "Available", limited: "Limited", details: "View details", noProducts: "No products to display yet",
    noMatch: "No matching products", enterCountry: "Enter your delivery country to view approved products and prices",
    countryHint: "Use a two-letter country code, such as TR or US.",
    loadError: "Products could not be loaded. Please try again.", retry: "Try again",
    productCount: "products", footer: "WASLA Official Store is separate from member-owned shops.",
    close: "Close", price: "Price", delivery: "Delivery countries", deliveryTime: "Estimated delivery",
    days: "days", chooseDestination: "Choose delivery country", note: "Note (optional)",
    request: "Request availability confirmation", sending: "Sending request...",
    success: "Your request was recorded for supplier confirmation. No payment was taken and no purchase was made.",
    login: "Please sign in first to save your request.", error: "Could not submit the request. Please try again.",
    disclaimer: "This requests availability and delivery confirmation only. It is not a purchase or payment.",
    searchClear: "Clear search", wishlist: "Add to wishlist",
  };

  useEffect(() => {
    let active = true;
    if (!/^[A-Z]{2}$/.test(catalogueCountry)) {
      setProducts([]); setLoading(false); setFailed(false);
      return () => { active = false; };
    }
    setLoading(true); setFailed(false);
    const categoryQuery = selectedCategory === "all" ? "" : `&category=${encodeURIComponent(selectedCategory)}`;
    fetch(`/api/official-store/products?country=${encodeURIComponent(catalogueCountry)}${categoryQuery}`, { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error("catalogue");
        return Array.isArray(data.products) ? data.products as OfficialProduct[] : [];
      })
      .then(items => { if (active) setProducts(items); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [catalogueCountry, catalogueRetry, selectedCategory]);

  const visibleProducts = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase(ar ? "ar" : "en");
    return products.filter(product => {
      const title = (ar ? product.title_ar : product.title_en).toLocaleLowerCase(ar ? "ar" : "en");
      const description = (ar ? product.description_ar : product.description_en) || "";
      const matchText = !term || title.includes(term) || description.toLocaleLowerCase(ar ? "ar" : "en").includes(term);
      const matchStatus = availabilityFilter === "all" || product.availability_status === availabilityFilter;
      return matchText && matchStatus;
    }).sort((a, b) => {
      if (sortBy === "price-low") return Number(a.price) - Number(b.price);
      if (sortBy === "price-high") return Number(b.price) - Number(a.price);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [products, searchTerm, sortBy, ar, availabilityFilter]);

  function availabilityLabel(value: OfficialProduct["availability_status"]) {
    if (value === "available") return t.available;
    if (value === "limited") return t.limited;
    return ar ? "غير متوفر حالياً" : "Unavailable";
  }

  async function submitRequest() {
    if (!selected || !destinationCountry || requesting) return;
    setRequesting(true); setRequestMessage(""); setRequestError(false);
    try {
      const response = await fetch("/api/official-store/orders", {
        method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include",
        body: JSON.stringify({ productId: selected.id, destinationCountry, customerNote, confirmed: true }),
      });
      const data = await response.json();
      if (response.status === 401) { setRequestError(true); setRequestMessage(t.login); }
      else if (!response.ok || !data.success) { setRequestError(true); setRequestMessage(typeof data.error === "string" ? data.error : t.error); }
      else { setRequestMessage(t.success); setCustomerNote(""); }
    } catch { setRequestError(true); setRequestMessage(t.error); }
    finally { setRequesting(false); }
  }

  return <main dir={ar ? "rtl" : "ltr"} lang={locale} className="min-h-screen bg-[#f6f6f6] text-[#252525]">
    <WorkspaceHeader section="account" />

    <div className="bg-[#f36f21] text-white">
      <div className="mx-auto flex max-w-[1440px] items-center justify-center gap-2 px-4 py-2 text-center text-[11px] font-bold sm:text-xs">
        <span>✦</span><span>{ar ? "اكتشف اختيارات المتجر الرسمي من وصلة" : "Discover the latest picks from WASLA Official Store"}</span><span>✦</span>
      </div>
    </div>

    <header className="border-b border-[#ededed] bg-white">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-3 px-4 py-4 lg:flex-nowrap lg:gap-7">
        <Link href="/official-store" className="flex shrink-0 items-center gap-2 no-underline">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#f36f21] text-2xl font-black text-white">W</span>
          <span className="text-[22px] font-black tracking-tight text-[#242424]">WASLA<span className="text-[#f36f21]">.</span><small className="block text-[9px] font-bold tracking-[.16em] text-[#858585]">OFFICIAL STORE</small></span>
        </Link>
        <form role="search" onSubmit={event => { event.preventDefault(); document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth" }); }} className="order-3 flex min-w-0 basis-full items-center gap-3 rounded-lg bg-[#f5f5f5] px-4 py-3 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-[#f36f21] lg:order-none lg:ml-4 lg:mr-2 lg:flex-1 lg:basis-auto">
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-none stroke-[#777]" strokeWidth="2" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} type="search" placeholder={t.search} aria-label={t.search} className="w-full bg-transparent text-sm outline-none placeholder:text-[#999]"/>
          {searchTerm && <button type="button" onClick={() => setSearchTerm("")} className="text-xs font-bold text-[#777]">{t.searchClear}</button>}
          <button type="submit" className="rounded-md bg-[#f36f21] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#df5e14]">{ar ? "بحث" : "Search"}</button>
        </form>
        <div className="ml-auto flex shrink-0 items-center gap-3 text-xs font-bold">
          <Link href="/profile" className="text-[#333] no-underline hover:text-[#f36f21]">{ar ? "حسابي" : "Account"}</Link>
          <Link href="/account/orders" className="text-[#333] no-underline hover:text-[#f36f21]">{ar ? "طلباتي" : "Orders"}</Link>
        </div>
      </div>
      <div className="border-t border-[#f0f0f0]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
          <button onClick={() => setSelectedCategory("all")} className={"shrink-0 rounded-full px-4 py-2 text-[11px] font-extrabold " + (selectedCategory === "all" ? "bg-[#fff0e7] text-[#e65e13]" : "text-[#444] hover:bg-[#f5f5f5]")}>{t.all}</button>
          {categories.map(category => <button key={category.slug} onClick={() => { setSelectedCategory(category.slug); document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth" }); }} className={"shrink-0 rounded-full px-3 py-2 text-[11px] font-semibold " + (selectedCategory === category.slug ? "bg-[#fff0e7] text-[#e65e13]" : "text-[#555] hover:bg-[#f5f5f5]")}>{ar ? category.ar : category.en}</button>)}
          <label className="ml-auto flex shrink-0 items-center gap-2 border-l border-[#eee] pl-3 text-[10px] font-bold text-[#555]">
            {t.ship}
            <input value={catalogueCountry} onChange={event => setCatalogueCountry(event.target.value.toUpperCase().slice(0, 2))} maxLength={2} placeholder="TR" aria-label={t.ship} className="h-8 w-12 rounded-md border border-[#ddd] text-center text-xs font-black uppercase outline-none focus:border-[#f36f21]"/>
          </label>
        </div>
      </div>
    </header>

    <div className="mx-auto max-w-[1440px] px-4 pt-5 sm:pt-7">
      <section className="relative grid min-h-[300px] overflow-hidden rounded-xl bg-[#ffdfc7] md:grid-cols-[1.05fr_.95fr]">
        <div className="relative z-10 flex flex-col items-start justify-center px-6 py-10 sm:px-10 md:px-14">
          <span className="rounded-full bg-white/80 px-4 py-2 text-[10px] font-black tracking-[.12em] text-[#e85e17]">{t.heroTag}</span>
          <h1 className="mt-5 max-w-xl text-3xl font-black leading-[1.2] text-[#272727] sm:text-4xl lg:text-5xl">{t.heroTitle}</h1>
          <p className="mt-4 max-w-lg text-sm leading-7 text-[#62564e]">{t.heroText}</p>
          <a href="#official-products" className="mt-6 inline-flex items-center gap-3 rounded-md bg-[#f36f21] px-7 py-3.5 text-xs font-black text-white no-underline shadow-sm transition hover:bg-[#df5e14]">{t.shopNow}<span>←</span></a>
        </div>
        <div className="relative hidden min-h-[300px] items-center justify-center gap-4 overflow-hidden bg-[#f8c6a3] p-7 md:flex">
          <div className="absolute -right-12 -top-20 h-72 w-72 rounded-full bg-white/30"/>
          <div className="relative w-[32%] rotate-[-8deg] overflow-hidden rounded-2xl bg-white p-2 shadow-xl"><img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=85" alt="Headphones" className="aspect-[.8/1] w-full rounded-xl object-cover"/></div>
          <div className="relative z-10 w-[36%] -translate-y-3 overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"><img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=85" alt="Watch" className="aspect-[.8/1] w-full rounded-xl object-cover"/></div>
          <div className="relative w-[30%] rotate-[8deg] overflow-hidden rounded-2xl bg-white p-2 shadow-xl"><img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=85" alt="Sneakers" className="aspect-[.8/1] w-full rounded-xl object-cover"/></div>
          <span className="absolute bottom-5 right-6 rounded-full bg-white px-4 py-2 text-[9px] font-black tracking-widest text-[#e65e13]">DISCOVER WASLA</span>
        </div>
      </section>
    </div>

    <section className="mx-auto max-w-[1440px] px-4 pt-8">
      <div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-black tracking-[.15em] text-[#f36f21]">{t.popular}</p><h2 className="mt-1 text-xl font-black">{t.categories}</h2></div><span className="text-[10px] text-[#888]">{ar ? "اختر القسم الذي يناسبك" : "Find your department"}</span></div>
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
        {categories.map((category, index) => <button key={category.slug} onClick={() => { setSelectedCategory(category.slug); document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth" }); }} className="group flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-xl border border-[#eee] bg-white p-3 text-center transition hover:-translate-y-1 hover:border-[#f7b48d] hover:shadow-md">
          <span className={"grid h-12 w-12 place-items-center rounded-full text-2xl transition group-hover:scale-110 " + (index % 3 === 0 ? "bg-[#fff0e7] text-[#ed6b25]" : index % 3 === 1 ? "bg-[#f2f2f2] text-[#555]" : "bg-[#fff5df] text-[#bd842b]")}>{category.icon}</span>
          <span className="text-[10px] font-bold leading-4 text-[#414141]">{ar ? category.ar : category.en}</span>
        </button>)}
      </div>
    </section>

    <section className="mx-auto max-w-[1440px] px-4 pt-8">
      <div className="grid gap-3 md:grid-cols-3">
        <div className="flex items-center gap-4 rounded-xl bg-white p-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fff0e7] text-xl text-[#f36f21]">✦</span><div><b className="block text-xs">{ar ? "اختيارات المتجر الرسمي" : "Official store selection"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "منتجات معتمدة قبل النشر" : "Products reviewed before listing"}</span></div></div>
        <div className="flex items-center gap-4 rounded-xl bg-white p-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#f4f4f4] text-xl text-[#555]">◎</span><div><b className="block text-xs">{ar ? "أسعار حسب بلدك" : "Destination-based pricing"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "التوفر حسب وجهة التوصيل" : "Availability based on destination"}</span></div></div>
        <div className="flex items-center gap-4 rounded-xl bg-white p-4"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#fff5df] text-xl text-[#bd842b]">✓</span><div><b className="block text-xs">{ar ? "تأكيد المورد أولاً" : "Supplier confirmation first"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "لا يتم الشراء قبل التحقق" : "No purchase before verification"}</span></div></div>
      </div>
    </section>

    <section id="official-products" className="mx-auto max-w-[1440px] px-4 py-10">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-[10px] font-black tracking-[.15em] text-[#f36f21]">WASLA / OFFICIAL STORE</p><h2 className="mt-1 text-2xl font-black">{t.products}</h2><p className="mt-1 text-[11px] text-[#888]">{visibleProducts.length} {t.productCount}</p></div>
        <div className="flex items-center gap-2">
          <button onClick={() => setMobileFiltersOpen(!mobileFiltersOpen)} className="rounded-lg border border-[#ddd] bg-white px-4 py-2.5 text-xs font-bold lg:hidden">{t.filters}</button>
          <label className="flex items-center gap-2 text-[11px] font-bold text-[#666]">{t.sort}<select value={sortBy} onChange={event => setSortBy(event.target.value)} className="h-10 rounded-lg border border-[#ddd] bg-white px-3 text-xs text-[#333] outline-none focus:border-[#f36f21]"><option value="newest">{t.newest}</option><option value="price-low">{t.low}</option><option value="price-high">{t.high}</option></select></label>
        </div>
      </div>

      {mobileFiltersOpen && <div className="mb-4 rounded-xl border border-[#eee] bg-white p-4 lg:hidden"><div className="flex flex-wrap items-center gap-4"><b className="text-xs">{t.availability}</b>{[{value:"all",label:t.allStatus},{value:"available",label:t.available},{value:"limited",label:t.limited}].map(item => <label key={item.value} className="flex items-center gap-2 text-xs"><input type="radio" name="mobile-availability" checked={availabilityFilter===item.value} onChange={() => setAvailabilityFilter(item.value as "all" | "available" | "limited")} className="accent-[#f36f21]"/>{item.label}</label>)}<button onClick={() => {setAvailabilityFilter("all");setSelectedCategory("all");setSearchTerm("");}} className="text-xs font-bold text-[#e7651c]">{t.reset}</button></div></div>}

      <div className="grid items-start gap-5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <aside className="hidden rounded-xl border border-[#eee] bg-white p-4 lg:block">
          <div className="flex items-center justify-between border-b border-[#eee] pb-3"><h3 className="text-sm font-black">{t.filters}</h3><button onClick={() => {setAvailabilityFilter("all");setSelectedCategory("all");setSearchTerm("");}} className="text-[10px] font-bold text-[#ed6b25]">{t.reset}</button></div>
          <div className="border-b border-[#eee] py-4"><h4 className="mb-3 text-xs font-extrabold">{t.availability}</h4>{[{value:"all",label:t.allStatus},{value:"available",label:t.available},{value:"limited",label:t.limited}].map(item => <label key={item.value} className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-availability" checked={availabilityFilter===item.value} onChange={() => setAvailabilityFilter(item.value as "all" | "available" | "limited")} className="accent-[#f36f21]"/>{item.label}</label>)}</div>
          <div className="py-4"><h4 className="mb-3 text-xs font-extrabold">{t.categories}</h4><div className="max-h-80 space-y-3 overflow-y-auto"><label className="flex cursor-pointer items-center gap-2 text-xs"><input type="radio" name="desktop-category" checked={selectedCategory==="all"} onChange={() => setSelectedCategory("all")} className="accent-[#f36f21]"/>{t.all}</label>{categories.map(category => <label key={category.slug} className="flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-category" checked={selectedCategory===category.slug} onChange={() => setSelectedCategory(category.slug)} className="accent-[#f36f21]"/>{ar ? category.ar : category.en}</label>)}</div></div>
        </aside>

        <div className="min-w-0">
          {!/^[A-Z]{2}$/.test(catalogueCountry) ? <div className="rounded-xl border border-[#eee] bg-white px-5 py-16 text-center"><span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-[#fff0e7] text-3xl text-[#f36f21]">⌕</span><h3 className="mt-4 text-lg font-black">{t.enterCountry}</h3><p className="mt-2 text-xs text-[#888]">{t.countryHint}</p><div className="mx-auto mt-5 flex max-w-xs items-center gap-2"><input value={catalogueCountry} onChange={event => setCatalogueCountry(event.target.value.toUpperCase().slice(0, 2))} maxLength={2} placeholder="TR" className="h-11 min-w-0 flex-1 rounded-lg border border-[#ddd] px-4 text-center text-sm font-black uppercase outline-none focus:border-[#f36f21]"/><button onClick={() => setCatalogueCountry(value => value.trim().toUpperCase())} className="h-11 rounded-lg bg-[#f36f21] px-5 text-xs font-black text-white">{ar ? "عرض المنتجات" : "Show products"}</button></div></div>
          : loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{[1,2,3,4,5,6,7,8].map(n => <div key={n} className="overflow-hidden rounded-xl bg-white"><div className="aspect-[.82/1] animate-pulse bg-[#eee]"/><div className="space-y-3 p-3"><div className="h-3 w-3/4 animate-pulse rounded bg-[#eee]"/><div className="h-3 w-1/2 animate-pulse rounded bg-[#eee]"/></div></div>)}</div>
          : failed ? <div role="alert" className="rounded-xl bg-white px-5 py-16 text-center"><p className="font-bold">{t.loadError}</p><button onClick={() => setCatalogueRetry(value => value + 1)} className="mt-4 rounded-lg bg-[#f36f21] px-5 py-3 text-xs font-bold text-white">{t.retry}</button></div>
          : visibleProducts.length === 0 ? <div className="rounded-xl bg-white px-5 py-16 text-center"><span className="text-4xl text-[#f36f21]">⌕</span><h3 className="mt-3 text-lg font-black">{products.length ? t.noMatch : t.noProducts}</h3><p className="mt-2 text-xs text-[#888]">{products.length ? (ar ? "جرّب تغيير البحث أو الفلاتر." : "Try changing your search or filters.") : (ar ? "ستظهر هنا المنتجات التي تم اعتمادها للبلد المحدد." : "Approved products for your selected country will appear here.")}</p></div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map(product => <article key={product.id} className="group overflow-hidden rounded-xl border border-[#eee] bg-white transition hover:-translate-y-1 hover:border-[#f5b18a] hover:shadow-lg">
              <div className="relative bg-[#f7f7f7]"><span className="absolute left-2 top-2 z-10 rounded bg-white px-2 py-1 text-[9px] font-bold text-[#555]">{availabilityLabel(product.availability_status)}</span>{product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[.82/1] w-full object-contain p-3 transition duration-300 group-hover:scale-[1.04]"/> : <div className="grid aspect-[.82/1] place-items-center text-5xl font-black text-[#ccc]">W</div>}</div>
              <div className="p-3"><p className="mb-1 text-[9px] font-bold text-[#e86b27]">{categories.find(item => item.slug === product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</p><h3 className="line-clamp-2 min-h-10 text-[11px] font-semibold leading-5 text-[#333] sm:text-xs">{ar ? product.title_ar : product.title_en}</h3><p className="mt-1 line-clamp-2 min-h-8 text-[9px] leading-4 text-[#888]">{(ar ? product.description_ar : product.description_en) || ""}</p><div className="mt-3 border-t border-[#f0f0f0] pt-3"><strong className="text-base font-black text-[#262626]">{product.price} <span className="text-[10px] font-bold text-[#777]">{product.currency}</span></strong><button onClick={() => {setSelected(product);setDestinationCountry(catalogueCountry);setCustomerNote("");setRequestMessage("");setRequestError(false);}} className="mt-3 w-full rounded-md bg-[#f36f21] px-3 py-2.5 text-[10px] font-extrabold text-white transition hover:bg-[#df5e14]">{t.details}</button></div></div>
            </article>)}
          </div>}
        </div>
      </div>
    </section>

    <footer className="mt-4 border-t border-[#e9e9e9] bg-white px-5 py-8 text-center text-[10px] text-[#777]">{t.footer}<div className="mt-2 font-black tracking-[.18em] text-[#f36f21]">WASLA OFFICIAL STORE</div></footer>

    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={event => {if(event.target===event.currentTarget)setSelected(null);}}>
      <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4"><div><span className="text-[9px] font-black tracking-[.16em] text-[#f36f21]">WASLA / PRODUCT</span><h2 className="mt-2 text-xl font-black">{ar ? selected.title_ar : selected.title_en}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg border border-[#ddd] px-3 py-2 text-sm font-bold">{t.close} ×</button></div>
        {selected.image_url && <img src={selected.image_url} alt={ar ? selected.title_ar : selected.title_en} className="mt-5 max-h-64 w-full rounded-xl bg-[#f5f5f5] object-contain p-4"/>}
        <p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#666]">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
        <p className="mt-5 text-xl font-black">{t.price}: {selected.price} {selected.currency}</p>
        <p className="mt-3 text-xs font-semibold text-[#555]">{t.availability}: {availabilityLabel(selected.availability_status)}</p>
        <div className="mt-4 rounded-xl bg-[#f6f6f6] p-4 text-xs leading-7 text-[#555]"><p><strong>{t.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p><p><strong>{t.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {t.days}</p></div>
        <div className="mt-5 space-y-3">
          <label className="block text-xs font-bold text-[#555]">{t.chooseDestination}<select value={destinationCountry} onChange={event => setDestinationCountry(event.target.value)} className="mt-2 w-full rounded-lg border border-[#ddd] bg-white px-3 py-3 text-sm">{selected.deliveryCountries.map(country => <option key={country} value={country}>{country}</option>)}</select></label>
          <label className="block text-xs font-bold text-[#555]">{t.note}<textarea value={customerNote} onChange={event => setCustomerNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-lg border border-[#ddd] px-3 py-3 text-sm"/></label>
          <p className="text-[10px] leading-6 text-[#888]">{t.disclaimer}</p>
          {requestMessage && <p role={requestError ? "alert" : "status"} className={"rounded-lg p-3 text-xs leading-7 " + (requestError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800")}>{requestMessage}</p>}
          {requestMessage && !requestError && <Link href="/account/orders" className="inline-flex text-xs font-bold text-[#e7651c] underline">{ar ? "متابعة طلباتي" : "Track my requests"}</Link>}
          <button disabled={requesting || !destinationCountry} onClick={submitRequest} className="w-full rounded-lg bg-[#f36f21] px-5 py-3.5 text-xs font-black text-white hover:bg-[#df5e14] disabled:opacity-50">{requesting ? t.sending : t.request}</button>
        </div>
      </section>
    </div>}
  </main>;
}
