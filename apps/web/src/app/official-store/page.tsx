"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";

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
  { slug: "electronics", ar: "إلكترونيات", en: "Electronics", icon: "▣" },
  { slug: "fashion", ar: "أزياء", en: "Fashion", icon: "◇" },
  { slug: "home-living", ar: "المنزل والمعيشة", en: "Home & Living", icon: "⌂" },
  { slug: "beauty", ar: "الجمال والعناية", en: "Beauty", icon: "✧" },
  { slug: "sports-outdoors", ar: "رياضة", en: "Sports", icon: "↗" },
  { slug: "business-tools", ar: "الأعمال", en: "Business", icon: "▤" },
  { slug: "design-marketing", ar: "تصميم وتسويق", en: "Design", icon: "◈" },
  { slug: "video-content", ar: "صناعة المحتوى", en: "Creator", icon: "▷" },
  { slug: "learning", ar: "التعليم", en: "Learning", icon: "▧" },
  { slug: "daily-life", ar: "الحياة اليومية", en: "Lifestyle", icon: "☼" },
  { slug: "other", ar: "أخرى", en: "Other", icon: "＋" },
];

const countryNames: Record<string, string> = {
  TR: "Türkiye", US: "United States", GB: "United Kingdom", DE: "Germany",
  FR: "France", SA: "Saudi Arabia", AE: "United Arab Emirates", QA: "Qatar",
};

export default function OfficialStorePage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [products, setProducts] = useState<OfficialProduct[]>([]);
  const [country, setCountry] = useState("TR");
  const [countryInput, setCountryInput] = useState("TR");
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [availability, setAvailability] = useState("all");
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const [selected, setSelected] = useState<OfficialProduct | null>(null);
  const [note, setNote] = useState("");
  const [destination, setDestination] = useState("TR");
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);

  const t = ar ? {
    announcement: "عروض واختيارات جديدة كل يوم من المتجر الرسمي",
    search: "ابحث عن المنتجات والعلامات التجارية والاحتياجات...",
    account: "حسابي", orders: "طلباتي", categories: "الأقسام", all: "كل المنتجات",
    heroEyebrow: "WASLA OFFICIAL STORE", heroTitle: "اكتشف عالم التسوّق في مكان واحد",
    heroText: "منتجات مختارة، تفاصيل واضحة، وأسعار حسب بلد التوصيل. ابدأ اكتشاف ما يناسبك.",
    discover: "اكتشف المنتجات", campaignTitle: "اختيارات تستحق الاكتشاف",
    campaignText: "تصفّح المنتجات الجديدة والأقسام الأكثر تنوعاً في متجر وصلة الرسمي.",
    shop: "تسوّق الآن", popular: "تسوّق حسب القسم", picks: "مختارات المتجر",
    products: "منتجات المتجر الرسمي", result: "منتج", sort: "ترتيب",
    newest: "الأحدث", low: "السعر: الأقل أولاً", high: "السعر: الأعلى أولاً",
    filters: "تصفية النتائج", availability: "التوفر", any: "الكل",
    available: "متوفر", limited: "توفر محدود", clear: "مسح الفلاتر",
    details: "عرض التفاصيل", noProducts: "لا توجد منتجات متاحة حالياً",
    noMatch: "لا توجد نتائج مطابقة", retryText: "تعذر تحميل المنتجات. حاول مرة أخرى.",
    retryButton: "إعادة المحاولة", country: "بلد التوصيل", countryHint: "رمز الدولة",
    delivery: "دول التوصيل", deliveryTime: "مدة التوصيل التقديرية",
    days: "يوم", price: "السعر", close: "إغلاق", note: "ملاحظة (اختياري)",
    confirm: "اطلب تأكيد التوفر", sending: "جارٍ إرسال الطلب...",
    success: "تم تسجيل طلبك للتحقق من المورد. لم يتم خصم أي مبلغ.",
    login: "سجّل الدخول أولاً لحفظ طلبك.", error: "تعذر تسجيل الطلب. حاول مرة أخرى.",
    disclaimer: "هذا طلب للتحقق من التوفر والتوصيل فقط، وليس عملية شراء أو دفع.",
    footer: "وصلة — تسوّق بوضوح، واكتشف المزيد.",
  } : {
    announcement: "Fresh finds and new selections, every day at WASLA Official Store",
    search: "Search products, brands and more...",
    account: "Account", orders: "Orders", categories: "Departments", all: "All products",
    heroEyebrow: "WASLA OFFICIAL STORE", heroTitle: "Discover more. Shop it all in one place.",
    heroText: "Curated products, clear details and destination-based pricing. Find what fits your world.",
    discover: "Explore products", campaignTitle: "Made for your next discovery",
    campaignText: "Explore new arrivals and a growing range of official store departments.",
    shop: "Shop now", popular: "Shop by department", picks: "WASLA selection",
    products: "Official store products", result: "products", sort: "Sort",
    newest: "Newest", low: "Price: low to high", high: "Price: high to low",
    filters: "Filter results", availability: "Availability", any: "All",
    available: "Available", limited: "Limited", clear: "Clear filters",
    details: "View details", noProducts: "No products are available yet",
    noMatch: "No matching results", retryText: "Products could not be loaded. Try again.",
    retryButton: "Retry", country: "Ship to", countryHint: "Country code",
    delivery: "Delivery countries", deliveryTime: "Estimated delivery",
    days: "days", price: "Price", close: "Close", note: "Note (optional)",
    confirm: "Request availability", sending: "Sending request...",
    success: "Your request was sent for supplier confirmation. No payment was taken.",
    login: "Please sign in first to save your request.", error: "Could not submit the request. Try again.",
    disclaimer: "This is an availability and delivery request only. It is not a purchase or payment.",
    footer: "WASLA — Shop with clarity. Discover more.",
  };

  useEffect(() => {
    let active = true;
    setLoading(true);
    setFailed(false);
    const categoryQuery = category === "all" ? "" : "&category=" + encodeURIComponent(category);
    fetch("/api/official-store/products?country=" + encodeURIComponent(country) + categoryQuery, { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok || !data.success) throw new Error("catalogue");
        return Array.isArray(data.products) ? data.products as OfficialProduct[] : [];
      })
      .then(items => { if (active) setProducts(items); })
      .catch(() => { if (active) setFailed(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [country, category, retry]);

  const visibleProducts = useMemo(() => {
    const term = search.trim().toLocaleLowerCase(ar ? "ar" : "en");
    return products.filter(product => {
      const title = (ar ? product.title_ar : product.title_en).toLocaleLowerCase(ar ? "ar" : "en");
      const description = ((ar ? product.description_ar : product.description_en) || "").toLocaleLowerCase(ar ? "ar" : "en");
      const matchesText = !term || title.includes(term) || description.includes(term);
      const matchesAvailability = availability === "all" || product.availability_status === availability;
      return matchesText && matchesAvailability;
    }).sort((a, b) => {
      if (sort === "price-low") return Number(a.price) - Number(b.price);
      if (sort === "price-high") return Number(b.price) - Number(a.price);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [products, search, availability, sort, ar]);

  function statusLabel(status: OfficialProduct["availability_status"]) {
    if (status === "available") return t.available;
    if (status === "limited") return t.limited;
    return ar ? "يتطلب تأكيداً" : "Confirmation needed";
  }

  async function submitRequest() {
    if (!selected || !destination || sending) return;
    setSending(true); setMessage(""); setMessageError(false);
    try {
      const response = await fetch("/api/official-store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ productId: selected.id, destinationCountry: destination, customerNote: note, confirmed: true }),
      });
      const data = await response.json();
      if (response.status === 401) { setMessageError(true); setMessage(t.login); }
      else if (!response.ok || !data.success) { setMessageError(true); setMessage(typeof data.error === "string" ? data.error : t.error); }
      else { setMessage(t.success); setNote(""); }
    } catch {
      setMessageError(true); setMessage(t.error);
    } finally {
      setSending(false);
    }
  }

  function chooseCategory(slug: string) {
    setCategory(slug);
    document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main dir={ar ? "rtl" : "ltr"} lang={locale} className="min-h-screen bg-[#f5f5f5] text-[#292929]">
      <div className="bg-[#252525] px-4 py-2 text-center text-[11px] font-semibold text-white">{t.announcement}</div>

      <header className="sticky top-0 z-40 border-b border-[#e9e9e9] bg-white shadow-[0_2px_8px_rgba(0,0,0,.035)]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 py-4 lg:gap-8">
          <Link href="/official-store" className="flex shrink-0 items-center gap-2">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#f27a1a] text-2xl font-black text-white">W</span>
            <span className="text-[22px] font-black tracking-tight text-[#292929]">WASLA<span className="text-[#f27a1a]">.</span><small className="block text-[9px] font-bold tracking-[.16em] text-[#777]">OFFICIAL STORE</small></span>
          </Link>

          <form role="search" onSubmit={event => { event.preventDefault(); document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth" }); }} className="order-3 flex min-w-0 basis-full items-center rounded-full border border-[#e5e5e5] bg-[#f7f7f7] px-4 py-2.5 focus-within:border-[#f27a1a] focus-within:bg-white lg:order-none lg:ml-2 lg:mr-2 lg:flex-1 lg:basis-auto">
            <span className="mr-2 text-lg text-[#888]">⌕</span>
            <input value={search} onChange={event => setSearch(event.target.value)} type="search" placeholder={t.search} aria-label={t.search} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#999]" />
            <button type="submit" className="rounded-full bg-[#f27a1a] px-5 py-2 text-xs font-bold text-white hover:bg-[#e66d0c]">{ar ? "بحث" : "Search"}</button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-4 text-xs font-semibold">
            <Link href="/profile" className="flex flex-col items-center gap-1 hover:text-[#f27a1a]"><span className="text-xl">♙</span><span>{t.account}</span></Link>
            <Link href="/account/orders" className="flex flex-col items-center gap-1 hover:text-[#f27a1a]"><span className="text-xl">▤</span><span>{t.orders}</span></Link>
          </div>
        </div>

        <nav className="border-t border-[#f0f0f0]">
          <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none]">
            <button onClick={() => chooseCategory("all")} className={"shrink-0 rounded-full px-4 py-2 text-xs font-bold " + (category === "all" ? "bg-[#fff0e5] text-[#e96d13]" : "text-[#444] hover:bg-[#f5f5f5]")}>{t.all}</button>
            {categories.map(item => <button key={item.slug} onClick={() => chooseCategory(item.slug)} className={"shrink-0 rounded-full px-3 py-2 text-xs font-semibold " + (category === item.slug ? "bg-[#fff0e5] text-[#e96d13]" : "text-[#555] hover:bg-[#f5f5f5]")}>{ar ? item.ar : item.en}</button>)}
            <div className="ml-auto flex shrink-0 items-center gap-2 border-l border-[#eee] pl-3 text-[11px] font-bold text-[#555]">
              <span>◎ {t.country}</span>
              <input value={countryInput} onChange={event => setCountryInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2))} onBlur={() => { if (/^[A-Z]{2}$/.test(countryInput)) setCountry(countryInput); }} onKeyDown={event => { if (event.key === "Enter" && /^[A-Z]{2}$/.test(countryInput)) { event.preventDefault(); setCountry(countryInput); } }} maxLength={2} aria-label={t.country} className="h-8 w-12 rounded-md border border-[#ddd] text-center text-xs font-black uppercase outline-none focus:border-[#f27a1a]" />
            </div>
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-[1440px] px-4 pt-5">
        <section className="grid overflow-hidden rounded-2xl bg-[#ffe4d2] md:min-h-[350px] md:grid-cols-[1.1fr_.9fr]">
          <div className="flex flex-col items-start justify-center px-7 py-10 sm:px-12 md:px-16">
            <span className="rounded-full bg-white px-4 py-2 text-[10px] font-black tracking-[.15em] text-[#e96d13]">{t.heroEyebrow}</span>
            <h1 className="mt-5 max-w-xl text-3xl font-black leading-tight text-[#242424] sm:text-4xl lg:text-5xl">{t.heroTitle}</h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-[#65564d]">{t.heroText}</p>
            <a href="#official-products" className="mt-7 rounded-full bg-[#f27a1a] px-7 py-3.5 text-xs font-black text-white shadow-sm transition hover:bg-[#e66d0c]">{t.discover} <span className="ml-2">←</span></a>
          </div>
          <div className="relative hidden min-h-[350px] items-center justify-center gap-4 overflow-hidden bg-[#ffd0b0] p-8 md:flex">
            <div className="absolute -right-16 -top-20 h-80 w-80 rounded-full border-[38px] border-white/30" />
            <div className="relative w-[29%] -rotate-6 overflow-hidden rounded-2xl bg-white p-2 shadow-xl"><img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=600&q=85" alt="Headphones" className="aspect-[.8/1] w-full rounded-xl object-cover" /></div>
            <div className="relative z-10 w-[34%] -translate-y-4 overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"><img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=600&q=85" alt="Watch" className="aspect-[.8/1] w-full rounded-xl object-cover" /></div>
            <div className="relative w-[29%] rotate-6 overflow-hidden rounded-2xl bg-white p-2 shadow-xl"><img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=600&q=85" alt="Sneakers" className="aspect-[.8/1] w-full rounded-xl object-cover" /></div>
          </div>
        </section>

        <section className="mt-4 grid gap-3 md:grid-cols-3">
          <div className="flex items-center gap-3 rounded-xl bg-white p-4"><span className="text-2xl text-[#f27a1a]">✦</span><div><b className="block text-xs">{ar ? "اختيارات المتجر الرسمي" : "Official store selection"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "منتجات مختارة بعناية" : "Carefully selected products"}</span></div></div>
          <div className="flex items-center gap-3 rounded-xl bg-white p-4"><span className="text-2xl text-[#f27a1a]">◎</span><div><b className="block text-xs">{ar ? "أسعار حسب بلدك" : "Prices for your destination"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "التوفر حسب وجهة التوصيل" : "Availability by delivery country"}</span></div></div>
          <div className="flex items-center gap-3 rounded-xl bg-white p-4"><span className="text-2xl text-[#f27a1a]">✓</span><div><b className="block text-xs">{ar ? "تأكيد المورد أولاً" : "Supplier confirmation first"}</b><span className="mt-1 block text-[10px] text-[#888]">{ar ? "لا يتم الشراء قبل التحقق" : "No purchase before confirmation"}</span></div></div>
        </section>
      </div>

      <section className="mx-auto max-w-[1440px] px-4 pt-9">
        <div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-black tracking-[.16em] text-[#f27a1a]">{t.picks}</p><h2 className="mt-1 text-xl font-black">{t.popular}</h2></div><span className="text-[10px] text-[#888]">{ar ? "اختر القسم الذي يناسبك" : "Find your department"}</span></div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
          {categories.map((item, index) => <button key={item.slug} onClick={() => chooseCategory(item.slug)} className="group flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-xl border border-[#eee] bg-white p-3 text-center transition hover:-translate-y-1 hover:border-[#f4b17f] hover:shadow-md">
            <span className={"grid h-12 w-12 place-items-center rounded-full text-2xl transition group-hover:scale-110 " + (index % 3 === 0 ? "bg-[#fff0e5] text-[#f27a1a]" : index % 3 === 1 ? "bg-[#f4f4f4] text-[#555]" : "bg-[#fff6e8] text-[#bb852f]")}>{item.icon}</span>
            <span className="text-[10px] font-bold leading-4 text-[#414141]">{ar ? item.ar : item.en}</span>
          </button>)}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-9">
        <div className="flex flex-col justify-between gap-3 rounded-2xl bg-[#292929] px-6 py-6 text-white sm:flex-row sm:items-center sm:px-9">
          <div><p className="text-[10px] font-black tracking-[.18em] text-[#ffb477]">WASLA / DISCOVER</p><h2 className="mt-2 text-xl font-black">{t.campaignTitle}</h2><p className="mt-1 text-xs text-white/70">{t.campaignText}</p></div>
          <a href="#official-products" className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#f27a1a] px-6 py-3 text-xs font-black text-white">{t.shop} ←</a>
        </div>
      </section>

      <section id="official-products" className="mx-auto max-w-[1440px] scroll-mt-36 px-4 py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[10px] font-black tracking-[.16em] text-[#f27a1a]">WASLA / OFFICIAL STORE</p><h2 className="mt-1 text-2xl font-black">{t.products}</h2><p className="mt-1 text-[11px] text-[#888]">{visibleProducts.length} {t.result}</p></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setMobileFilters(!mobileFilters)} className="rounded-lg border border-[#ddd] bg-white px-4 py-2.5 text-xs font-bold lg:hidden">{t.filters}</button>
            <label className="flex items-center gap-2 text-[11px] font-bold text-[#666]">{t.sort}<select value={sort} onChange={event => setSort(event.target.value)} className="h-10 rounded-lg border border-[#ddd] bg-white px-3 text-xs text-[#333] outline-none focus:border-[#f27a1a]"><option value="newest">{t.newest}</option><option value="price-low">{t.low}</option><option value="price-high">{t.high}</option></select></label>
          </div>
        </div>

        {mobileFilters && <div className="mb-4 rounded-xl border border-[#eee] bg-white p-4 lg:hidden"><div className="flex flex-wrap items-center gap-4"><b className="text-xs">{t.availability}</b>{[{ value: "all", label: t.any }, { value: "available", label: t.available }, { value: "limited", label: t.limited }].map(item => <label key={item.value} className="flex items-center gap-2 text-xs"><input type="radio" name="mobile-availability" checked={availability === item.value} onChange={() => setAvailability(item.value)} className="accent-[#f27a1a]" />{item.label}</label>)}<button onClick={() => { setAvailability("all"); setCategory("all"); setSearch(""); }} className="text-xs font-bold text-[#e96d13]">{t.clear}</button></div></div>}

        <div className="grid items-start gap-5 lg:grid-cols-[225px_minmax(0,1fr)]">
          <aside className="hidden rounded-xl border border-[#eee] bg-white p-4 lg:block">
            <div className="flex items-center justify-between border-b border-[#eee] pb-3"><h3 className="text-sm font-black">{t.filters}</h3><button onClick={() => { setAvailability("all"); setCategory("all"); setSearch(""); }} className="text-[10px] font-bold text-[#e96d13]">{t.clear}</button></div>
            <div className="border-b border-[#eee] py-4"><h4 className="mb-3 text-xs font-extrabold">{t.availability}</h4>{[{ value: "all", label: t.any }, { value: "available", label: t.available }, { value: "limited", label: t.limited }].map(item => <label key={item.value} className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-availability" checked={availability === item.value} onChange={() => setAvailability(item.value)} className="accent-[#f27a1a]" />{item.label}</label>)}</div>
            <div className="py-4"><h4 className="mb-3 text-xs font-extrabold">{t.categories}</h4><div className="max-h-80 space-y-3 overflow-y-auto"><label className="flex cursor-pointer items-center gap-2 text-xs"><input type="radio" name="desktop-category" checked={category === "all"} onChange={() => setCategory("all")} className="accent-[#f27a1a]" />{t.all}</label>{categories.map(item => <label key={item.slug} className="flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-category" checked={category === item.slug} onChange={() => setCategory(item.slug)} className="accent-[#f27a1a]" />{ar ? item.ar : item.en}</label>)}</div></div>
          </aside>

          <div className="min-w-0">
            {loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{[1,2,3,4,5,6,7,8].map(n => <div key={n} className="overflow-hidden rounded-xl bg-white"><div className="aspect-[.82/1] animate-pulse bg-[#eee]" /><div className="space-y-3 p-3"><div className="h-3 w-3/4 animate-pulse rounded bg-[#eee]" /><div className="h-3 w-1/2 animate-pulse rounded bg-[#eee]" /></div></div>)}</div>
            : failed ? <div role="alert" className="rounded-xl bg-white px-5 py-16 text-center"><p className="font-bold">{t.retryText}</p><button onClick={() => setRetry(value => value + 1)} className="mt-4 rounded-lg bg-[#f27a1a] px-5 py-3 text-xs font-bold text-white">{t.retryButton}</button></div>
            : visibleProducts.length === 0 ? <div className="rounded-xl bg-white px-5 py-16 text-center"><span className="text-4xl text-[#f27a1a]">⌕</span><h3 className="mt-3 text-lg font-black">{products.length ? t.noMatch : t.noProducts}</h3></div>
            : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map(product => <article key={product.id} className="group overflow-hidden rounded-xl border border-[#eee] bg-white transition hover:-translate-y-1 hover:border-[#f4b17f] hover:shadow-lg">
                <button type="button" onClick={() => { setSelected(product); setDestination(country); setNote(""); setMessage(""); setMessageError(false); }} className="block w-full text-left">
                  <div className="relative bg-[#f7f7f7]"><span className="absolute left-2 top-2 z-10 rounded bg-white px-2 py-1 text-[9px] font-bold text-[#555]">{statusLabel(product.availability_status)}</span>{product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[.82/1] w-full object-contain p-3 transition duration-300 group-hover:scale-[1.04]" /> : <div className="grid aspect-[.82/1] place-items-center text-5xl font-black text-[#ccc]">W</div>}</div>
                  <div className="p-3"><p className="mb-1 text-[9px] font-bold text-[#e96d13]">{categories.find(item => item.slug === product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</p><h3 className="line-clamp-2 min-h-10 text-[11px] font-semibold leading-5 text-[#333] sm:text-xs">{ar ? product.title_ar : product.title_en}</h3><p className="mt-2 text-base font-black text-[#262626]">{product.price} <span className="text-[10px] font-bold text-[#777]">{product.currency}</span></p><span className="mt-2 block text-[10px] font-bold text-[#e96d13]">{t.details} ←</span></div>
                </button>
              </article>)}
            </div>}
          </div>
        </div>
      </section>

      <footer className="mt-4 border-t border-[#e9e9e9] bg-white px-5 py-8 text-center text-[10px] text-[#777]">{t.footer}<div className="mt-2 font-black tracking-[.18em] text-[#f27a1a]">WASLA OFFICIAL STORE</div></footer>

      {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><span className="text-[9px] font-black tracking-[.16em] text-[#f27a1a]">WASLA / PRODUCT</span><h2 className="mt-2 text-xl font-black">{ar ? selected.title_ar : selected.title_en}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg border border-[#ddd] px-3 py-2 text-sm font-bold">{t.close} ×</button></div>
          {selected.image_url && <img src={selected.image_url} alt={ar ? selected.title_ar : selected.title_en} className="mt-5 max-h-64 w-full rounded-xl bg-[#f5f5f5] object-contain p-4" />}
          <p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#666]">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
          <p className="mt-5 text-xl font-black">{t.price}: {selected.price} {selected.currency}</p>
          <p className="mt-3 text-xs font-semibold text-[#555]">{t.availability}: {statusLabel(selected.availability_status)}</p>
          <div className="mt-4 rounded-xl bg-[#f6f6f6] p-4 text-xs leading-7 text-[#555]"><p><strong>{t.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p><p><strong>{t.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {t.days}</p></div>
          <div className="mt-5 space-y-3">
            <label className="block text-xs font-bold text-[#555]">{t.country}<select value={destination} onChange={event => setDestination(event.target.value)} className="mt-2 w-full rounded-lg border border-[#ddd] bg-white px-3 py-3 text-sm">{selected.deliveryCountries.map(code => <option key={code} value={code}>{countryNames[code] || code}</option>)}</select></label>
            <label className="block text-xs font-bold text-[#555]">{t.note}<textarea value={note} onChange={event => setNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-lg border border-[#ddd] px-3 py-3 text-sm" /></label>
            <p className="text-[10px] leading-6 text-[#888]">{t.disclaimer}</p>
            {message && <p role={messageError ? "alert" : "status"} className={"rounded-lg p-3 text-xs leading-7 " + (messageError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800")}>{message}</p>}
            {message && !messageError && <Link href="/account/orders" className="inline-flex text-xs font-bold text-[#e96d13] underline">{ar ? "متابعة طلباتي" : "Track my requests"}</Link>}
            <button disabled={sending || !destination} onClick={submitRequest} className="w-full rounded-lg bg-[#f27a1a] px-5 py-3.5 text-xs font-black text-white hover:bg-[#e66d0c] disabled:opacity-50">{sending ? t.sending : t.confirm}</button>
          </div>
        </section>
      </div>}
    </main>
  );
}
