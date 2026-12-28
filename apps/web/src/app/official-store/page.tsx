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
  const [previewMode, setPreviewMode] = useState(false);

  const t = ar ? {
    announcement: "عروض واختيارات جديدة كل يوم من المتجر الرسمي",
    dailyTitle: "اختيارات اليوم", dailyText: "منتجات متاحة أو محدودة التوفر، بعد مراجعة بيانات المورد.",
    arrivalsTitle: "وصل حديثاً", arrivalsText: "أحدث المنتجات المنشورة في المتجر الرسمي.",
    shelfEmpty: "لا توجد منتجات اجتازت بعد اعتماد المورد والسعر وبيانات الشحن لهذه الوجهة. لن نعرض منتجات غير موثقة.",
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
    dailyTitle: "Today's picks", dailyText: "Available and limited items with verified supplier details.",
    arrivalsTitle: "Just arrived", arrivalsText: "The latest products published in the official store.",
    shelfEmpty: "No products have passed supplier, destination-price and shipping approval for this destination yet. Unverified products are not displayed.",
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
    setPreviewMode(window.location.hostname.endsWith(".workers.dev"));
  }, []);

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

  // Editorial shelves are built only from products returned by the verified public catalogue.
  // No sample products, invented discounts, or popularity claims are introduced here.
  const dailySelection = useMemo(
    () => visibleProducts.filter(product => product.availability_status === "available" || product.availability_status === "limited").slice(0, 4),
    [visibleProducts],
  );
  const newArrivals = useMemo(
    () => visibleProducts.slice(4, 8),
    [visibleProducts],
  );

  function statusLabel(status: OfficialProduct["availability_status"]) {
    if (status === "available") return t.available;
    if (status === "limited") return t.limited;
    return ar ? "يتطلب تأكيداً" : "Confirmation needed";
  }

  async function submitRequest() {
    if (window.location.hostname.endsWith(".workers.dev")) {
      setMessageError(true);
      setMessage(ar ? "هذه معاينة للعرض فقط؛ لا يمكن إرسال طلبات أو تنفيذ عمليات حسابية." : "Preview only: requests and account actions are disabled.");
      return;
    }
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
    <main dir={ar ? "rtl" : "ltr"} lang={locale} className="min-h-screen bg-[#f7f4ed] text-[#17233a]">
      <div className="bg-[#17233a] px-4 py-2 text-center text-[11px] font-semibold text-white">{t.announcement}</div>
      {previewMode && <div role="status" className="bg-[#fff2d6] px-4 py-2 text-center text-[11px] font-bold text-[#6b4b12]">{ar ? "وضع المعاينة: التصفح فقط. تسجيل الدخول وإرسال الطلبات غير متاحين هنا." : "PREVIEW MODE: browsing only. Sign-in and order requests are disabled."}</div>}

      <header className="sticky top-0 z-40 border-b border-[#e9e9e9] bg-white shadow-[0_2px_8px_rgba(0,0,0,.035)]">
        <div className="mx-auto flex max-w-[1440px] items-center gap-4 px-4 py-4 lg:gap-8">
          <Link href="/official-store" className="flex shrink-0 items-center gap-2">
            <span className="grid h-11 w-11 place-items-center rounded-full bg-[#b18a3c] text-2xl font-black text-white">W</span>
            <span className="text-[22px] font-black tracking-tight text-[#17233a]">WASLA<span className="text-[#9b742d]">.</span><small className="block text-[9px] font-bold tracking-[.16em] text-[#777]">OFFICIAL STORE</small></span>
          </Link>

          <form role="search" onSubmit={event => { event.preventDefault(); document.getElementById("official-products")?.scrollIntoView({ behavior: "smooth" }); }} className="order-3 flex min-w-0 basis-full items-center rounded-full border border-[#e5e5e5] bg-[#f7f7f7] px-4 py-2.5 focus-within:border-[#f27a1a] focus-within:bg-white lg:order-none lg:ml-2 lg:mr-2 lg:flex-1 lg:basis-auto">
            <span className="mr-2 text-lg text-[#888]">⌕</span>
            <input value={search} onChange={event => setSearch(event.target.value)} type="search" placeholder={t.search} aria-label={t.search} className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#999]" />
            <button type="submit" className="rounded-full bg-[#b18a3c] px-5 py-2 text-xs font-bold text-white hover:bg-[#96722e]">{ar ? "بحث" : "Search"}</button>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-4 text-xs font-semibold">
            {!previewMode && <><Link href="/profile" className="flex flex-col items-center gap-1 hover:text-[#9b742d]"><span className="text-xl">♙</span><span>{t.account}</span></Link>
            <Link href="/account/orders" className="flex flex-col items-center gap-1 hover:text-[#9b742d]"><span className="text-xl">▤</span><span>{t.orders}</span></Link></>}
            {previewMode && <span className="rounded-full bg-[#f5eedf] px-3 py-2 text-[10px] font-black text-[#8a682a]">{ar ? "نسخة معاينة" : "PREVIEW"}</span>}
          </div>
        </div>

        <nav aria-label={t.categories} className="border-t border-[#f0f0f0]">
          <div tabIndex={0} aria-label={t.categories} className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto overscroll-x-contain scroll-smooth px-4 py-2 touch-pan-x [scrollbar-width:none]">
            <button onClick={() => chooseCategory("all")} className={"shrink-0 rounded-full px-4 py-2 text-xs font-bold " + (category === "all" ? "bg-[#f5eedf] text-[#8a682a]" : "text-[#444] hover:bg-[#f7f4ed]")}>{t.all}</button>
            {categories.map(item => <button key={item.slug} onClick={() => chooseCategory(item.slug)} className={"shrink-0 rounded-full px-3 py-2 text-xs font-semibold " + (category === item.slug ? "bg-[#f5eedf] text-[#8a682a]" : "text-[#555] hover:bg-[#f7f4ed]")}>{ar ? item.ar : item.en}</button>)}
            <div className="ml-auto flex shrink-0 items-center gap-2 border-l border-[#eee] pl-3 text-[11px] font-bold text-[#555]">
              <span>◎ {t.country}</span>
              <input value={countryInput} onChange={event => setCountryInput(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2))} onBlur={() => { if (/^[A-Z]{2}$/.test(countryInput)) setCountry(countryInput); }} onKeyDown={event => { if (event.key === "Enter" && /^[A-Z]{2}$/.test(countryInput)) { event.preventDefault(); setCountry(countryInput); } }} maxLength={2} aria-label={t.country} className="h-8 w-12 rounded-md border border-[#ddd] text-center text-xs font-black uppercase outline-none focus:border-[#f27a1a]" />
            </div>
          </div>
        </nav>
      </header>

      <div className="mx-auto max-w-[1480px] px-4 pt-5 sm:px-6">
        <section className="relative isolate grid overflow-hidden rounded-[2rem] bg-[#14233b] text-white shadow-[0_24px_70px_rgba(20,35,59,.16)] md:min-h-[440px] md:grid-cols-[1.02fr_.98fr]">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_8%_5%,rgba(198,161,91,.19),transparent_35%),radial-gradient(ellipse_at_90%_90%,rgba(83,112,148,.26),transparent_42%)]" />
          <div className="flex flex-col items-start justify-center px-6 py-12 sm:px-10 md:px-14 lg:px-16">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#d8bb7a]/30 bg-white/[.07] px-4 py-2 text-[10px] font-black tracking-[.18em] text-[#e7cd91]"><span className="h-1.5 w-1.5 rounded-full bg-[#d8bb7a]" />{t.heroEyebrow}</span>
            <h1 className="mt-6 max-w-xl text-4xl font-black leading-[1.15] tracking-tight text-white sm:text-5xl lg:text-[3.6rem]">{t.heroTitle}</h1>
            <p className="mt-5 max-w-lg text-sm leading-8 text-slate-300 sm:text-base">{t.heroText}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a href="#official-products" className="inline-flex min-h-12 items-center justify-center rounded-full bg-[#d0ad68] px-7 py-3 text-xs font-black text-[#17233a] shadow-lg shadow-black/10 transition hover:-translate-y-0.5 hover:bg-[#e2c78e]">{t.discover} <span className="ms-2">↗</span></a>
              <span className="text-[11px] font-semibold text-white/55">{ar ? "تجربة تسوق واضحة عبر الأسواق" : "A clearer way to discover across markets"}</span>
            </div>
            <div className="mt-9 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/10 pt-5 text-[10px] font-bold text-slate-300">
              <span className="inline-flex items-center gap-2"><span className="text-[#d8bb7a]">✦</span>{ar ? "اختيارات منتقاة" : "Curated selection"}</span>
              <span className="inline-flex items-center gap-2"><span className="text-[#d8bb7a]">◎</span>{ar ? "حسب بلد التوصيل" : "Destination-aware"}</span>
              <span className="inline-flex items-center gap-2"><span className="text-[#d8bb7a]">✓</span>{ar ? "تأكيد قبل الطلب" : "Confirmed before request"}</span>
            </div>
          </div>
          <div className="relative hidden min-h-[440px] overflow-hidden md:block">
            <div className="absolute -right-16 -top-20 h-[27rem] w-[27rem] rounded-full border border-[#d8bb7a]/20" />
            <div className="absolute right-4 top-4 h-[22rem] w-[22rem] rounded-full border border-[#d8bb7a]/15" />
            <div className="absolute bottom-[-7rem] left-[-4rem] h-72 w-72 rounded-full bg-[#b18a3c]/20 blur-3xl" />
            <div className="absolute inset-0 bg-[linear-gradient(135deg,transparent_35%,rgba(255,255,255,.035)_35%,transparent_36%,transparent_64%,rgba(255,255,255,.035)_64%,transparent_65%)]" />
            {dailySelection.slice(0, 3).map((product, index) => (
              <div key={product.id} className={"absolute z-10 w-[42%] overflow-hidden rounded-2xl border border-white/15 bg-white p-3 text-[#17233a] shadow-[0_22px_55px_rgba(0,0,0,.28)] " + (index === 0 ? "left-[8%] top-[17%] rotate-[-8deg]" : index === 1 ? "right-[8%] top-[12%] rotate-[7deg]" : "bottom-[10%] left-[31%] rotate-[2deg]")}>
                <div className="overflow-hidden rounded-xl bg-[#f3f1eb]">
                  {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[1.12/1] w-full object-contain p-3" /> : <div className="grid aspect-[1.12/1] place-items-center text-4xl font-black text-[#b18a3c]">W</div>}
                </div>
                <p className="mt-2 line-clamp-1 text-[10px] font-extrabold">{ar ? product.title_ar : product.title_en}</p>
                <p className="mt-1 text-xs font-black text-[#98732f]">{product.price} {product.currency}</p>
              </div>
            ))}
            {dailySelection.length === 0 && (
              <div className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
                <div className="relative grid h-44 w-44 place-items-center rounded-[2.5rem] border border-[#d8bb7a]/35 bg-white/[.06] shadow-2xl backdrop-blur-sm">
                  <div className="absolute inset-4 rounded-[2rem] border border-[#d8bb7a]/20" />
                  <span className="font-serif text-8xl font-black text-[#d8bb7a]">W</span>
                </div>
                <p className="mt-7 text-[10px] font-black tracking-[.32em] text-[#d8bb7a]">WASLA / GLOBAL DISCOVERY</p>
                <p className="mt-3 text-xl font-black">{ar ? "عالم من الاختيارات" : "A world of possibilities"}</p>
              </div>
            )}
            <div className="absolute bottom-5 right-6 rounded-full border border-white/15 bg-[#0d1a2d]/75 px-4 py-2 text-[9px] font-bold tracking-[.18em] text-[#e7cd91] backdrop-blur">{ar ? "تسوّق بثقة ووضوح" : "DISCOVER WITH CLARITY"}</div>
          </div>
          <div className="grid grid-cols-2 gap-3 px-4 pb-5 md:hidden">
            {dailySelection.slice(0, 2).map(product => (
              <button key={product.id} type="button" onClick={() => { setSelected(product); setDestination(country); setNote(""); setMessage(""); setMessageError(false); }} className="overflow-hidden rounded-2xl border border-white/15 bg-white/[.08] p-2 text-start shadow-xl backdrop-blur-sm">
                <div className="overflow-hidden rounded-xl bg-[#f4f0e7]">
                  {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[1.25/1] w-full object-contain p-2" /> : <div className="grid aspect-[1.25/1] place-items-center text-4xl font-black text-[#b18a3c]">W</div>}
                </div>
                <span className="mt-2 block line-clamp-1 text-[10px] font-bold text-white">{ar ? product.title_ar : product.title_en}</span>
                <span className="mt-1 block text-xs font-black text-[#e7cd91]">{product.price} {product.currency}</span>
              </button>
            ))}
            {dailySelection.length === 0 && <div className="col-span-2 rounded-2xl border border-[#d8bb7a]/25 bg-white/[.05] px-4 py-5 text-center text-xs leading-6 text-white/70">{ar ? "نجهّز اختيارات المتجر الرسمية لتظهر هنا." : "Official store selections will appear here as they are approved."}</div>}
          </div>
        </section>

        <section className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <div className="flex items-center gap-3 rounded-2xl border border-[#e9e1d2] bg-white p-4 shadow-[0_8px_24px_rgba(23,35,58,.035)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f5eedf] text-xl text-[#9b742d]">✦</span><div><b className="block text-xs">{ar ? "اختيارات المتجر الرسمي" : "Official store selection"}</b><span className="mt-1 block text-[10px] leading-5 text-[#888]">{ar ? "منتجات منشورة بعد مراجعة بياناتها" : "Published products with reviewed details"}</span></div></div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#e9e1d2] bg-white p-4 shadow-[0_8px_24px_rgba(23,35,58,.035)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f5eedf] text-xl text-[#9b742d]">◎</span><div><b className="block text-xs">{ar ? "حسب بلد التوصيل" : "Destination-aware"}</b><span className="mt-1 block text-[10px] leading-5 text-[#888]">{ar ? "السعر والتوفر وفق الوجهة المختارة" : "Pricing and availability by destination"}</span></div></div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#e9e1d2] bg-white p-4 shadow-[0_8px_24px_rgba(23,35,58,.035)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f5eedf] text-xl text-[#9b742d]">✓</span><div><b className="block text-xs">{ar ? "تأكيد المورد أولاً" : "Supplier confirmation first"}</b><span className="mt-1 block text-[10px] leading-5 text-[#888]">{ar ? "نراجع التوفر قبل متابعة الطلب" : "Availability is checked before proceeding"}</span></div></div>
          <div className="flex items-center gap-3 rounded-2xl border border-[#e9e1d2] bg-white p-4 shadow-[0_8px_24px_rgba(23,35,58,.035)]"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f5eedf] text-xl text-[#9b742d]">◇</span><div><b className="block text-xs">{ar ? "طلب واضح بلا دفع" : "Clear request, no payment"}</b><span className="mt-1 block text-[10px] leading-5 text-[#888]">{ar ? "طلب التأكيد لا يخصم أي مبلغ" : "Availability requests do not charge you"}</span></div></div>
        </section>
      </div>

      <section className="mx-auto max-w-[1440px] px-4 pt-8 sm:px-6">
        <Link href="/digital-products/smart-merchant-toolkit" className="group grid overflow-hidden rounded-3xl border border-[#d8c18b] bg-white shadow-[0_14px_40px_rgba(23,35,58,.07)] transition hover:-translate-y-0.5 hover:shadow-xl md:grid-cols-[1.1fr_.9fr]">
          <div className="flex flex-col justify-center p-6 sm:p-9">
            <span className="text-[10px] font-black tracking-[.2em] text-[#98732d]">WASLA DIGITAL / BUSINESS TOOLS</span>
            <h2 className="mt-3 text-2xl font-black leading-tight text-[#17233a] sm:text-3xl">{ar ? "حزمة أدوات التاجر الذكي" : "Smart Merchant Toolkit"}</h2>
            <p className="mt-3 max-w-2xl text-sm leading-7 text-[#6d6a63]">{ar ? "نظّم فواتيرك ومنتجاتك وطلباتك وتكاليفك في حزمة واحدة قابلة للتعديل، مع دليل استخدام عربي وإنجليزي." : "Organize invoices, products, orders and costs in one editable toolkit, with an Arabic and English user guide."}</p>
            <span className="mt-5 inline-flex w-fit items-center gap-2 rounded-full bg-[#17233a] px-5 py-3 text-xs font-black text-white">{ar ? "استكشف تفاصيل الحزمة" : "Explore the toolkit"} <span aria-hidden="true">↗</span></span>
            <span className="mt-3 text-[10px] font-semibold text-[#8b806d]">{ar ? "منتج رقمي — تفاصيل الشراء والتسليم ستتاح بعد تفعيل الدفع الآمن." : "Digital product — purchase and delivery will open after secure checkout is enabled."}</span>
          </div>
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden bg-[#14233b] p-6 text-white">
            <div className="absolute -right-12 -top-20 h-64 w-64 rounded-full border border-[#d8bb7a]/25" />
            <div className="absolute -bottom-20 left-0 h-52 w-52 rounded-full bg-[#b18a3c]/20 blur-3xl" />
            <div className="relative grid w-full max-w-sm grid-cols-2 gap-3">
              {[
                { icon: "▤", ar: "الفواتير", en: "Invoices" },
                { icon: "▦", ar: "كتالوج المنتجات", en: "Product catalog" },
                { icon: "↗", ar: "متابعة الطلبات", en: "Order tracker" },
                { icon: "∑", ar: "حاسبة الأرباح", en: "Profit calculator" },
              ].map(item => <div key={item.en} className="rounded-xl border border-[#d8bb7a]/30 bg-white/[.07] p-4 backdrop-blur"><span className="text-2xl text-[#e4c987]">{item.icon}</span><span className="mt-2 block text-xs font-bold">{ar ? item.ar : item.en}</span></div>)}
            </div>
          </div>
        </Link>
      </section>

      <section className="mx-auto max-w-[1480px] px-4 pt-10 sm:px-6">
        <div className="grid gap-5 lg:grid-cols-2">
          {[
            { key: "daily", title: t.dailyTitle, description: t.dailyText, items: dailySelection },
            { key: "arrivals", title: t.arrivalsTitle, description: t.arrivalsText, items: newArrivals },
          ].map(shelf => (
            <div key={shelf.key} className="overflow-hidden rounded-2xl border border-[#e8e1d3] bg-white">
              <div className="flex items-center justify-between gap-3 border-b border-[#eee8dc] px-5 py-4">
                <div>
                  <p className="text-[9px] font-black tracking-[.18em] text-[#9b7a37]">WASLA / {shelf.key === "daily" ? "DAILY EDIT" : "NEW ARRIVALS"}</p>
                  <h2 className="mt-1 text-lg font-black text-[#17233a]">{shelf.title}</h2>
                  <p className="mt-1 text-[10px] leading-5 text-[#777064]">{shelf.description}</p>
                </div>
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#f5f0e6] text-lg text-[#9b7a37]">{shelf.key === "daily" ? "✦" : "↗"}</span>
              </div>
              {shelf.items.length === 0 ? (
                <p className="px-5 py-7 text-center text-xs leading-6 text-[#81796d]">{t.shelfEmpty}</p>
              ) : (
                <div className="grid grid-cols-2 gap-3 p-3">
                  {shelf.items.map(product => (
                    <button key={product.id} type="button" onClick={() => { setSelected(product); setDestination(country); setNote(""); setMessage(""); setMessageError(false); }} className="group flex min-w-0 items-center gap-3 rounded-xl border border-[#eee9df] p-2 text-start transition hover:border-[#c9b27a] hover:bg-[#fcfaf5]">
                      {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="h-20 w-20 shrink-0 rounded-lg bg-[#f7f5ef] object-contain p-1" /> : <span className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-[#f5f0e6] text-2xl font-black text-[#b18a3c]">W</span>}
                      <span className="min-w-0">
                        <span className="block line-clamp-2 text-[11px] font-bold leading-5 text-[#26334a]">{ar ? product.title_ar : product.title_en}</span>
                        <span className="mt-2 block text-xs font-black text-[#9b742d]">{product.price} {product.currency}</span>
                        <span className="mt-1 block text-[9px] font-semibold text-[#8a8378]">{statusLabel(product.availability_status)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-9">
        <div className="mb-4 flex items-end justify-between"><div><p className="text-[10px] font-black tracking-[.16em] text-[#9b742d]">{t.picks}</p><h2 className="mt-1 text-xl font-black">{t.popular}</h2></div><span className="text-[10px] text-[#888]">{ar ? "اختر القسم الذي يناسبك" : "Find your department"}</span></div>
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
          {categories.map((item, index) => <button key={item.slug} onClick={() => chooseCategory(item.slug)} className="group flex min-h-[112px] flex-col items-center justify-center gap-3 rounded-xl border border-[#eee] bg-white p-3 text-center transition hover:-translate-y-1 hover:border-[#d6c18c] hover:shadow-md">
            <span className={"grid h-12 w-12 place-items-center rounded-full text-2xl transition group-hover:scale-110 " + (index % 3 === 0 ? "bg-[#f5eedf] text-[#9b742d]" : index % 3 === 1 ? "bg-[#f4f4f4] text-[#555]" : "bg-[#f5f0e6] text-[#bb852f]")}>{item.icon}</span>
            <span className="text-[10px] font-bold leading-4 text-[#414141]">{ar ? item.ar : item.en}</span>
          </button>)}
        </div>
      </section>

      <section className="mx-auto max-w-[1440px] px-4 pt-9">
        <div className="relative isolate flex flex-col justify-between gap-4 overflow-hidden rounded-[1.75rem] bg-[#14233b] px-6 py-7 text-white shadow-[0_18px_50px_rgba(20,35,59,.12)] sm:flex-row sm:items-center sm:px-10"><div className="pointer-events-none absolute -right-10 -top-24 -z-10 h-64 w-64 rounded-full border border-[#d8bb7a]/20" /><div className="pointer-events-none absolute -bottom-28 left-1/3 -z-10 h-64 w-64 rounded-full bg-[#b18a3c]/15 blur-3xl" />
          <div><p className="text-[10px] font-black tracking-[.18em] text-[#d8bb7a]">WASLA / DISCOVER</p><h2 className="mt-2 text-xl font-black">{t.campaignTitle}</h2><p className="mt-1 text-xs text-white/70">{t.campaignText}</p></div>
          <a href="#official-products" className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#b18a3c] px-6 py-3 text-xs font-black text-white">{t.shop} ←</a>
        </div>
      </section>

      <section id="official-products" className="mx-auto max-w-[1440px] scroll-mt-36 px-4 py-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-[10px] font-black tracking-[.16em] text-[#9b742d]">WASLA / OFFICIAL STORE</p><h2 className="mt-1 text-2xl font-black">{t.products}</h2><p className="mt-1 text-[11px] text-[#888]">{visibleProducts.length} {t.result}</p></div>
          <div className="flex items-center gap-2">
            <button onClick={() => setMobileFilters(!mobileFilters)} className="rounded-lg border border-[#ddd] bg-white px-4 py-2.5 text-xs font-bold lg:hidden">{t.filters}</button>
            <label className="flex items-center gap-2 text-[11px] font-bold text-[#666]">{t.sort}<select value={sort} onChange={event => setSort(event.target.value)} className="h-10 rounded-lg border border-[#ddd] bg-white px-3 text-xs text-[#333] outline-none focus:border-[#f27a1a]"><option value="newest">{t.newest}</option><option value="price-low">{t.low}</option><option value="price-high">{t.high}</option></select></label>
          </div>
        </div>

        {mobileFilters && <div className="mb-4 rounded-xl border border-[#eee] bg-white p-4 lg:hidden"><div className="flex flex-wrap items-center gap-4"><b className="text-xs">{t.availability}</b>{[{ value: "all", label: t.any }, { value: "available", label: t.available }, { value: "limited", label: t.limited }].map(item => <label key={item.value} className="flex items-center gap-2 text-xs"><input type="radio" name="mobile-availability" checked={availability === item.value} onChange={() => setAvailability(item.value)} className="accent-[#f27a1a]" />{item.label}</label>)}<button onClick={() => { setAvailability("all"); setCategory("all"); setSearch(""); }} className="text-xs font-bold text-[#8a682a]">{t.clear}</button></div></div>}

        <div className="grid items-start gap-5 lg:grid-cols-[225px_minmax(0,1fr)]">
          <aside className="hidden rounded-xl border border-[#eee] bg-white p-4 lg:block">
            <div className="flex items-center justify-between border-b border-[#eee] pb-3"><h3 className="text-sm font-black">{t.filters}</h3><button onClick={() => { setAvailability("all"); setCategory("all"); setSearch(""); }} className="text-[10px] font-bold text-[#8a682a]">{t.clear}</button></div>
            <div className="border-b border-[#eee] py-4"><h4 className="mb-3 text-xs font-extrabold">{t.availability}</h4>{[{ value: "all", label: t.any }, { value: "available", label: t.available }, { value: "limited", label: t.limited }].map(item => <label key={item.value} className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-availability" checked={availability === item.value} onChange={() => setAvailability(item.value)} className="accent-[#f27a1a]" />{item.label}</label>)}</div>
            <div className="py-4"><h4 className="mb-3 text-xs font-extrabold">{t.categories}</h4><div className="max-h-80 space-y-3 overflow-y-auto"><label className="flex cursor-pointer items-center gap-2 text-xs"><input type="radio" name="desktop-category" checked={category === "all"} onChange={() => setCategory("all")} className="accent-[#f27a1a]" />{t.all}</label>{categories.map(item => <label key={item.slug} className="flex cursor-pointer items-center gap-2 text-xs text-[#555]"><input type="radio" name="desktop-category" checked={category === item.slug} onChange={() => setCategory(item.slug)} className="accent-[#f27a1a]" />{ar ? item.ar : item.en}</label>)}</div></div>
          </aside>

          <div className="min-w-0">
            {loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{[1,2,3,4,5,6,7,8].map(n => <div key={n} className="overflow-hidden rounded-xl bg-white"><div className="aspect-[.82/1] animate-pulse bg-[#eee]" /><div className="space-y-3 p-3"><div className="h-3 w-3/4 animate-pulse rounded bg-[#eee]" /><div className="h-3 w-1/2 animate-pulse rounded bg-[#eee]" /></div></div>)}</div>
            : failed ? <div role="alert" className="rounded-xl bg-white px-5 py-16 text-center"><p className="font-bold">{t.retryText}</p><button onClick={() => setRetry(value => value + 1)} className="mt-4 rounded-lg bg-[#b18a3c] px-5 py-3 text-xs font-bold text-white">{t.retryButton}</button></div>
            : visibleProducts.length === 0 ? <div className="rounded-xl bg-white px-5 py-16 text-center"><span className="text-4xl text-[#9b742d]">⌕</span><h3 className="mt-3 text-lg font-black">{products.length ? t.noMatch : t.noProducts}</h3></div>
            : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {visibleProducts.map(product => <article key={product.id} className="group overflow-hidden rounded-xl border border-[#eee] bg-white transition hover:-translate-y-1 hover:border-[#d6c18c] hover:shadow-lg">
                <button type="button" onClick={() => { setSelected(product); setDestination(country); setNote(""); setMessage(""); setMessageError(false); }} className="block w-full text-left">
                  <div className="relative bg-[#f7f7f7]"><span className="absolute left-2 top-2 z-10 rounded bg-white px-2 py-1 text-[9px] font-bold text-[#555]">{statusLabel(product.availability_status)}</span>{product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[.82/1] w-full object-contain p-3 transition duration-300 group-hover:scale-[1.04]" /> : <div className="grid aspect-[.82/1] place-items-center text-5xl font-black text-[#ccc]">W</div>}</div>
                  <div className="p-3"><p className="mb-1 text-[9px] font-bold text-[#8a682a]">{categories.find(item => item.slug === product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</p><h3 className="line-clamp-2 min-h-10 text-[11px] font-semibold leading-5 text-[#333] sm:text-xs">{ar ? product.title_ar : product.title_en}</h3><p className="mt-2 text-base font-black text-[#262626]">{product.price} <span className="text-[10px] font-bold text-[#777]">{product.currency}</span></p><span className="mt-2 block text-[10px] font-bold text-[#8a682a]">{t.details} ←</span></div>
                </button>
              </article>)}
            </div>}
          </div>
        </div>
      </section>

      <footer className="mt-8 bg-[#101d31] px-5 py-10 text-white sm:px-8">
        <div className="mx-auto grid max-w-[1440px] gap-9 border-b border-white/10 pb-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr]">
          <div>
            <Link href="/official-store" className="inline-flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-2xl border border-[#d8bb7a]/50 bg-white/[.06] font-serif text-3xl font-black text-[#d8bb7a]">W</span>
              <span className="text-xl font-black tracking-tight">WASLA<span className="text-[#d8bb7a]">.</span><small className="mt-0.5 block text-[9px] font-bold tracking-[.2em] text-[#d8bb7a]">OFFICIAL STORE</small></span>
            </Link>
            <p className="mt-5 max-w-sm text-xs leading-7 text-white/60">{t.footer}</p>
          </div>
          <div>
            <h3 className="text-xs font-black text-[#e4c987]">{ar ? "اكتشف المتجر" : "Explore the store"}</h3>
            <div className="mt-4 grid gap-3 text-xs text-white/65">
              <a href="#official-products" className="transition hover:text-white">{t.all}</a>
              <a href="#official-products" className="transition hover:text-white">{t.popular}</a>
              <a href="#official-products" className="transition hover:text-white">{t.products}</a>
            </div>
          </div>
          <div>
            <h3 className="text-xs font-black text-[#e4c987]">{ar ? "حسابك" : "Your account"}</h3>
            <div className="mt-4 grid gap-3 text-xs text-white/65">
              {!previewMode ? <><Link href="/profile" className="transition hover:text-white">{t.account}</Link><Link href="/account/orders" className="transition hover:text-white">{t.orders}</Link></> : <span>{ar ? "التصفح متاح في وضع المعاينة فقط" : "Browsing only in preview mode"}</span>}
            </div>
          </div>
        </div>
        <div className="mx-auto flex max-w-[1440px] flex-col items-center justify-between gap-3 pt-5 text-[10px] text-white/40 sm:flex-row">
          <span>© {new Date().getFullYear()} WASLA. {ar ? "جميع الحقوق محفوظة." : "All rights reserved."}</span>
          <span className="font-bold tracking-[.18em] text-[#d8bb7a]">DISCOVER · CONNECT · GROW</span>
        </div>
      </footer>

      {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
        <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
          <div className="flex items-start justify-between gap-4"><div><span className="text-[9px] font-black tracking-[.16em] text-[#9b742d]">WASLA / PRODUCT</span><h2 className="mt-2 text-xl font-black">{ar ? selected.title_ar : selected.title_en}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg border border-[#ddd] px-3 py-2 text-sm font-bold">{t.close} ×</button></div>
          {selected.image_url && <img src={selected.image_url} alt={ar ? selected.title_ar : selected.title_en} className="mt-5 max-h-64 w-full rounded-xl bg-[#f7f4ed] object-contain p-4" />}
          <p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#666]">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
          <p className="mt-5 text-xl font-black">{t.price}: {selected.price} {selected.currency}</p>
          <p className="mt-3 text-xs font-semibold text-[#555]">{t.availability}: {statusLabel(selected.availability_status)}</p>
          <div className="mt-4 rounded-xl bg-[#f6f6f6] p-4 text-xs leading-7 text-[#555]"><p><strong>{t.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p><p><strong>{t.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {t.days}</p></div>
          <div className="mt-5 space-y-3">
            <label className="block text-xs font-bold text-[#555]">{t.country}<select value={destination} onChange={event => setDestination(event.target.value)} className="mt-2 w-full rounded-lg border border-[#ddd] bg-white px-3 py-3 text-sm">{selected.deliveryCountries.map(code => <option key={code} value={code}>{countryNames[code] || code}</option>)}</select></label>
            <label className="block text-xs font-bold text-[#555]">{t.note}<textarea value={note} onChange={event => setNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-lg border border-[#ddd] px-3 py-3 text-sm" /></label>
            <p className="text-[10px] leading-6 text-[#888]">{t.disclaimer}</p>
            {message && <p role={messageError ? "alert" : "status"} className={"rounded-lg p-3 text-xs leading-7 " + (messageError ? "bg-red-50 text-red-800" : "bg-green-50 text-green-800")}>{message}</p>}
            {message && !messageError && <Link href="/account/orders" className="inline-flex text-xs font-bold text-[#8a682a] underline">{ar ? "متابعة طلباتي" : "Track my requests"}</Link>}
            <button disabled={previewMode || sending || !destination} onClick={submitRequest} className="w-full rounded-lg bg-[#b18a3c] px-5 py-3.5 text-xs font-black text-white hover:bg-[#96722e] disabled:opacity-50">{previewMode ? (ar ? "متاح للعرض فقط" : "Preview only") : sending ? t.sending : t.confirm}</button>
          </div>
        </section>
      </div>}
    </main>
  );
}
