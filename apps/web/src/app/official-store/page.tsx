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

export default function OfficialStorePage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [products, setProducts] = useState<OfficialProduct[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [loading, setLoading] = useState(true);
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

  const copy = ar ? {
    eyebrow: "المتجر الرسمي للمنصة",
    title: "WASLA Store",
    intro: "اكتشف منتجات المتجر الرسمي لوصلة. هذا المتجر مستقل عن متاجر الأعضاء، وتدار عملياته تحت إشراف مالك المنصة.",
    back: "العودة إلى الرئيسية",
    loading: "جارٍ تحميل المنتجات...",
    emptyTitle: "المتجر الرسمي قيد التجهيز",
    empty: "نعمل على تجهيز المنتجات والتحقق من الموردين قبل فتح المتجر للعملاء. لن نعرض منتجات غير مؤكدة.",
    unavailable: "تعذر تحميل الكتالوج حالياً. حاول مرة أخرى لاحقاً.",
    products: "منتجات المتجر الرسمي",
    search: "ابحث عن منتج بالاسم أو الوصف", sort: "ترتيب حسب", newest: "الأحدث", priceLow: "السعر: الأقل أولاً", priceHigh: "السعر: الأعلى أولاً", noResults: "لا توجد منتجات تطابق بحثك", noResultsHint: "جرّب كلمة أخرى أو امسح البحث لعرض جميع المنتجات.",
    catalogueCountry: "اختر دولة التوصيل لعرض المنتجات والأسعار المعتمدة", countryRequired: "أدخل رمز الدولة من حرفين، مثل TR لتركيا أو US لأمريكا.",
    details: "التفاصيل",
    close: "إغلاق",
    requestConfirmation: "اطلب تأكيد التوفر والتوصيل",
    chooseDestination: "اختر دولة التوصيل",
    customerNote: "ملاحظة (اختياري)",
    requestPending: "جارٍ إرسال الطلب...",
    requestSuccess: "تم تسجيل طلبك للمراجعة والتحقق من المورد. لم يتم خصم أي مبلغ ولم يتم شراء المنتج بعد.",
    myRequests: "متابعة طلباتي",
    requestLogin: "سجّل الدخول أولاً حتى نتمكن من حفظ طلبك.",
    requestFailure: "تعذر تسجيل الطلب. تحقق من الدولة أو حاول لاحقاً.",
    requestDisclaimer: "هذا طلب للتحقق من المورد والتوفر فقط، وليس عملية شراء أو دفع.",
    price: "السعر المعروض",
    availability: "التوفر",
    delivery: "الدول التي يشملها التوصيل",
    deliveryTime: "المدة التقديرية للتوصيل",
    days: "يوم",
    available: "متوفر",
    limited: "توفر محدود",
    unavailableStatus: "غير متوفر حالياً",
    note: "ستظهر تفاصيل التوفر والتوصيل بوضوح قبل تأكيد الطلب.",
    storePromise: "تجربة تسوق موحّدة وآمنة من WASLA.",
    footer: "المتجر الرسمي منفصل عن متاجر الأعضاء ومعاملاتهم."
  } : {
    eyebrow: "THE PLATFORM'S OFFICIAL STORE",
    title: "WASLA Store",
    intro: "Discover products from WASLA's official store. It is separate from member-owned shops and operates under the platform owner's oversight.",
    back: "Back to home",
    loading: "Loading products...",
    emptyTitle: "The official store is being prepared",
    empty: "We are preparing the catalogue and confirming suppliers before opening the store to customers. Unverified products will not be listed.",
    unavailable: "The catalogue could not be loaded. Please try again later.",
    products: "Official store products",
    search: "Search products by name or description", sort: "Sort by", newest: "Newest", priceLow: "Price: low to high", priceHigh: "Price: high to low", noResults: "No products match your search", noResultsHint: "Try another keyword or clear your search to see all products.",
    catalogueCountry: "Choose a delivery country to view products and approved prices", countryRequired: "Enter a two-letter country code, such as TR or US.",
    details: "Details",
    close: "Close",
    requestConfirmation: "Request availability and delivery confirmation",
    chooseDestination: "Choose delivery destination",
    customerNote: "Note (optional)",
    requestPending: "Sending request...",
    requestSuccess: "Your request was recorded for review and supplier confirmation. No payment was taken and the product has not been purchased.",
    myRequests: "Track my requests",
    requestLogin: "Please sign in first so we can save your request.",
    requestFailure: "The request could not be recorded. Check the destination or try again later.",
    requestDisclaimer: "This only requests supplier and availability confirmation. It is not a purchase or payment.",
    price: "Listed price",
    supplier: "Supplier",
    availability: "Availability",
    delivery: "Delivery destinations",
    deliveryTime: "Estimated delivery",
    days: "days",
    available: "Available",
    limited: "Limited availability",
    unavailableStatus: "Currently unavailable",
    note: "Availability and delivery details will be clearly shown before an order is confirmed.",
    storePromise: "A seamless and secure shopping experience from WASLA.",
    footer: "The official store is separate from member stores and their transactions."
  };

  const categories = [
    { slug: "electronics", ar: "الإلكترونيات", en: "Electronics", icon: "⚡" },
    { slug: "home-living", ar: "المنزل والمعيشة", en: "Home & living", icon: "⌂" },
    { slug: "fashion", ar: "الأزياء", en: "Fashion", icon: "◇" },
    { slug: "beauty", ar: "الجمال والعناية", en: "Beauty & care", icon: "✧" },
    { slug: "sports-outdoors", ar: "الرياضة والهواء الطلق", en: "Sports & outdoors", icon: "↗" },
    { slug: "business-tools", ar: "أدوات الأعمال", en: "Business tools", icon: "▤" },
    { slug: "design-marketing", ar: "التصميم والتسويق", en: "Design & marketing", icon: "◈" },
    { slug: "video-content", ar: "الفيديو وصناعة المحتوى", en: "Video & content", icon: "▷" },
    { slug: "learning", ar: "التعليم والتعلّم", en: "Learning & education", icon: "▧" },
    { slug: "daily-life", ar: "الحياة اليومية", en: "Everyday life", icon: "☼" },
    { slug: "other", ar: "أخرى", en: "Other", icon: "＋" },
  ];

  async function submitSupplierConfirmationRequest() {
    if (!selected || !destinationCountry || requesting) return;
    setRequesting(true);
    setRequestMessage("");
    setRequestError(false);
    try {
      const response = await fetch("/api/official-store/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          productId: selected.id,
          destinationCountry,
          customerNote,
          confirmed: true,
        }),
      });
      const data = await response.json();
      if (response.status === 401) {
        setRequestError(true);
        setRequestMessage(copy.requestLogin);
      } else if (!response.ok || !data.success) {
        setRequestError(true);
        setRequestMessage(typeof data.error === "string" ? data.error : copy.requestFailure);
      } else {
        setRequestMessage(copy.requestSuccess);
        setCustomerNote("");
      }
    } catch {
      setRequestError(true);
      setRequestMessage(copy.requestFailure);
    } finally {
      setRequesting(false);
    }
  }

  function availabilityLabel(value: OfficialProduct["availability_status"]) {
    if (value === "available") return copy.available;
    if (value === "limited") return copy.limited;
    if (value === "unavailable") return copy.unavailableStatus;
    return copy.unavailableStatus;
  }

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
    const filtered = products.filter(product => {
      const title = (ar ? product.title_ar : product.title_en).toLocaleLowerCase(ar ? "ar" : "en");
      const description = (ar ? product.description_ar : product.description_en) || "";
      const matchesSearch = !term || title.includes(term) || description.toLocaleLowerCase(ar ? "ar" : "en").includes(term);
      const matchesAvailability = availabilityFilter === "all" || product.availability_status === availabilityFilter;
      return matchesSearch && matchesAvailability;
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === "price-low") return Number(a.price) - Number(b.price);
      if (sortBy === "price-high") return Number(b.price) - Number(a.price);
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [products, searchTerm, sortBy, ar, availabilityFilter]);

  return <main className="min-h-screen bg-[#f7f7f7] text-[#242a32]" dir={ar ? "rtl" : "ltr"} lang={locale}>
    <WorkspaceHeader section="account" />

    <div className="border-b border-[#e8e8e8] bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" aria-label="WASLA" className="flex shrink-0 items-center gap-2 text-[#172b43] no-underline">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#172b43] text-xl font-black text-[#e7ca91]">W</span>
          <span className="hidden text-lg font-black tracking-tight sm:block">WASLA</span>
        </Link>
        <form role="search" onSubmit={event => { event.preventDefault(); document.getElementById("wasla-products")?.scrollIntoView({behavior:"smooth"}); }} className="flex min-w-0 flex-1 items-center gap-2 rounded-lg border border-[#d9dde2] bg-[#f8f9fa] px-3 py-2.5 focus-within:border-[#f27a1a] focus-within:bg-white">
          <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0 fill-none stroke-[#66717d]" strokeWidth="1.8"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/></svg>
          <input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} type="search" placeholder={ar ? "ابحث عن المنتجات التي تريدها..." : "Search for products..."} aria-label={copy.search} className="w-full min-w-0 bg-transparent text-sm text-[#242a32] outline-none placeholder:text-[#9299a2]" />
          {searchTerm && <button type="button" onClick={() => setSearchTerm("")} className="shrink-0 text-xs font-bold text-[#737d88]">{ar ? "مسح" : "Clear"}</button>}
        </form>
        <div className="hidden items-center gap-5 text-xs font-semibold text-[#4b5560] md:flex">
          <Link href="/profile" className="flex items-center gap-2 no-underline hover:text-[#f27a1a]"><span className="text-xl">♙</span>{ar ? "حسابي" : "My account"}</Link>
          <Link href="/account/orders" className="flex items-center gap-2 no-underline hover:text-[#f27a1a]"><span className="text-xl">♡</span>{ar ? "طلباتي" : "My orders"}</Link>
        </div>
        <Link href="/account/orders" aria-label={ar ? "طلباتي" : "My orders"} className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-[#e5e7eb] text-xl text-[#26384d] no-underline md:hidden">♡</Link>
      </div>
    </div>

    <nav aria-label={ar ? "تصنيفات المنتجات" : "Product categories"} className="border-b border-[#e7e7e7] bg-white">
      <div className="mx-auto flex max-w-[1440px] items-center gap-1 overflow-x-auto px-4 py-2 [scrollbar-width:none] sm:px-6 lg:px-8">
        <button type="button" onClick={() => setSelectedCategory("all")} aria-pressed={selectedCategory==="all"} className={"shrink-0 rounded-md px-4 py-2.5 text-xs font-extrabold transition " + (selectedCategory==="all" ? "bg-[#fff1e7] text-[#e96b12]" : "text-[#414b56] hover:bg-[#f5f5f5]")}>{ar ? "كل المنتجات" : "All products"}</button>
        {categories.map(category => <button key={category.slug} type="button" onClick={() => setSelectedCategory(category.slug)} aria-pressed={selectedCategory===category.slug} className={"shrink-0 rounded-md px-3 py-2.5 text-xs font-semibold transition " + (selectedCategory===category.slug ? "bg-[#fff1e7] text-[#e96b12]" : "text-[#414b56] hover:bg-[#f5f5f5]")}>{ar ? category.ar : category.en}</button>)}
      </div>
    </nav>

    <div className="mx-auto max-w-[1440px] px-4 pt-4 sm:px-6 lg:px-8">
      <section className="relative isolate overflow-hidden rounded-xl bg-[#172b43] text-white">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_35%,rgba(237,151,72,.32),transparent_34%),linear-gradient(105deg,#14283e,#243e58_58%,#172b43)]" />
        <div className="grid min-h-[220px] items-center gap-4 px-6 py-8 sm:px-10 md:grid-cols-[1.05fr_.95fr] md:px-14">
          <div className="max-w-xl">
            <p className="text-[10px] font-black tracking-[.2em] text-[#f3c78e]">{ar ? "تسوّق من المتجر الرسمي" : "SHOP THE WASLA OFFICIAL STORE"}</p>
            <h1 className="mt-3 text-3xl font-black leading-tight sm:text-4xl md:text-5xl">{ar ? "كل ما تبحث عنه، في مكان واحد" : "Everything you’re looking for, in one place."}</h1>
            <p className="mt-3 max-w-lg text-xs leading-6 text-[#d5dee7] sm:text-sm">{ar ? "اكتشف المنتجات، اختر وجهة التوصيل، وقارن التفاصيل قبل إرسال طلب التأكيد." : "Discover products, choose your delivery destination, and review the details before requesting confirmation."}</p>
            <a href="#wasla-products" className="mt-5 inline-flex rounded-lg bg-[#f27a1a] px-5 py-3 text-xs font-extrabold text-white no-underline transition hover:bg-[#df6810]">{ar ? "تسوّق الآن" : "Shop now"} <span className="ms-2">←</span></a>
          </div>
          <div className="hidden items-center justify-center gap-3 md:flex">
            <div className="w-[36%] rotate-[-7deg] overflow-hidden rounded-xl border-4 border-white/15 bg-white shadow-xl"><img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=500&q=80" alt="Headphones" className="aspect-[.9/1] w-full object-cover"/></div>
            <div className="z-10 w-[39%] -translate-y-3 overflow-hidden rounded-xl border-4 border-white/20 bg-white shadow-2xl"><img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=500&q=80" alt="Watch" className="aspect-[.9/1] w-full object-cover"/></div>
            <div className="w-[30%] rotate-[7deg] overflow-hidden rounded-xl border-4 border-white/15 bg-white shadow-xl"><img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=500&q=80" alt="Sneakers" className="aspect-[.9/1] w-full object-cover"/></div>
          </div>
        </div>
      </section>
    </div>

    <section id="wasla-products" className="mx-auto max-w-[1440px] px-4 py-7 sm:px-6 lg:px-8">
      <div className="mb-5 flex flex-col gap-3 rounded-xl border border-[#e7e9ec] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-[10px] font-bold text-[#e8751b]">{ar ? "المتجر الرسمي • WASLA" : "WASLA • OFFICIAL STORE"}</p>
          <h2 className="mt-1 text-xl font-black text-[#252d36] sm:text-2xl">{copy.products}</h2>
        </div>
        <label className="flex w-full items-center gap-3 text-[11px] font-bold text-[#5c6671] sm:max-w-[310px]">
          <span className="shrink-0">{ar ? "بلد التوصيل" : "Ship to"}</span>
          <input value={catalogueCountry} onChange={event => setCatalogueCountry(event.target.value.toUpperCase().slice(0,2))} maxLength={2} pattern="[A-Za-z]{2}" placeholder="TR" aria-label={copy.catalogueCountry} className="h-10 min-w-0 flex-1 rounded-lg border border-[#dfe3e7] bg-[#fafafa] px-3 text-sm font-bold uppercase text-[#26384d] outline-none focus:border-[#f27a1a]"/>
        </label>
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <div><h3 className="text-base font-extrabold text-[#2d3540]">{ar ? "تصفّح حسب الفئة" : "Browse categories"}</h3><p className="mt-1 text-[11px] text-[#87909a]">{ar ? "اختر الفئة لعرض منتجاتها" : "Choose a category to see its products"}</p></div>
        <span className="hidden text-xs text-[#7b858f] sm:block">{visibleProducts.length} {ar ? "منتج" : "products"}</span>
      </div>
      <div className="mb-6 flex gap-2 overflow-x-auto pb-2 [scrollbar-width:thin]">
        <button type="button" onClick={() => setSelectedCategory("all")} aria-pressed={selectedCategory==="all"} className={"shrink-0 rounded-full border px-4 py-2 text-xs font-bold " + (selectedCategory==="all" ? "border-[#f27a1a] bg-[#fff1e7] text-[#e96b12]" : "border-[#e2e5e8] bg-white text-[#505a65]")}>{ar ? "الكل" : "All"}</button>
        {categories.map(category => <button key={category.slug} type="button" onClick={() => setSelectedCategory(category.slug)} aria-pressed={selectedCategory===category.slug} className={"shrink-0 rounded-full border px-4 py-2 text-xs font-semibold " + (selectedCategory===category.slug ? "border-[#f27a1a] bg-[#fff1e7] text-[#e96b12]" : "border-[#e2e5e8] bg-white text-[#505a65]")}>{ar ? category.ar : category.en}</button>)}
      </div>

      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-lg font-black text-[#252d36]">{selectedCategory === "all" ? copy.products : (ar ? categories.find(item => item.slug === selectedCategory)?.ar : categories.find(item => item.slug === selectedCategory)?.en)}</h3>
        <label className="flex items-center gap-2 text-[11px] font-bold text-[#65707b]">{ar ? "ترتيب حسب" : "Sort by"}
          <select value={sortBy} onChange={event => setSortBy(event.target.value)} className="h-10 rounded-lg border border-[#dfe3e7] bg-white px-3 text-xs text-[#303944] outline-none focus:border-[#f27a1a]">
            <option value="newest">{copy.newest}</option><option value="price-low">{copy.priceLow}</option><option value="price-high">{copy.priceHigh}</option>
          </select>
        </label>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[245px_minmax(0,1fr)]">
        <aside className="hidden rounded-xl border border-[#e5e8eb] bg-white p-4 lg:block">
          <div className="flex items-center justify-between border-b border-[#edf0f2] pb-3"><h4 className="text-sm font-black">{ar ? "تصفية المنتجات" : "Filter products"}</h4><button type="button" onClick={() => {setAvailabilityFilter("all");setSelectedCategory("all");setSearchTerm("");}} className="text-[10px] font-bold text-[#e8751b]">{ar ? "مسح الكل" : "Clear all"}</button></div>
          <div className="border-b border-[#edf0f2] py-4">
            <h5 className="mb-3 text-xs font-extrabold">{ar ? "التوفر" : "Availability"}</h5>
            {[{value:"all",label:ar ? "كل المنتجات" : "All products"},{value:"available",label:copy.available},{value:"limited",label:copy.limited}].map(option => <label key={option.value} className="mb-3 flex cursor-pointer items-center gap-2 text-xs text-[#4e5863]"><input type="radio" name="availability-desktop" checked={availabilityFilter===option.value} onChange={() => setAvailabilityFilter(option.value as "all" | "available" | "limited")} className="accent-[#f27a1a]"/>{option.label}</label>)}
          </div>
          <div className="py-4">
            <h5 className="mb-3 text-xs font-extrabold">{ar ? "الفئات" : "Categories"}</h5>
            <div className="max-h-[340px] space-y-3 overflow-y-auto">{categories.map(category => <label key={category.slug} className="flex cursor-pointer items-center gap-2 text-xs text-[#4e5863]"><input type="radio" name="category-desktop" checked={selectedCategory===category.slug} onChange={() => setSelectedCategory(category.slug)} className="accent-[#f27a1a]"/>{ar ? category.ar : category.en}</label>)}</div>
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-3 rounded-lg bg-[#f0f1f2] px-3 py-2 lg:hidden">
            <span className="text-xs font-bold text-[#424b55]">{ar ? "تصفية المنتجات" : "Filter products"}</span>
            <div className="flex items-center gap-2">
              <select value={availabilityFilter} onChange={event => setAvailabilityFilter(event.target.value as "all" | "available" | "limited")} aria-label={ar ? "التوفر" : "Availability"} className="h-9 rounded-md border border-[#d9dde1] bg-white px-2 text-[10px]"><option value="all">{ar ? "الكل" : "All"}</option><option value="available">{copy.available}</option><option value="limited">{copy.limited}</option></select>
              <button type="button" onClick={() => {setAvailabilityFilter("all");setSelectedCategory("all");}} className="rounded-md border border-[#d9dde1] bg-white px-3 py-2 text-[10px] font-bold">{ar ? "مسح" : "Clear"}</button>
            </div>
          </div>

          {loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">{[1,2,3,4,5,6,7,8].map(item => <div key={item} className="overflow-hidden rounded-xl border border-[#e8eaed] bg-white"><div className="aspect-square animate-pulse bg-[#eceef0]"/><div className="space-y-3 p-3"><div className="h-3 w-3/4 animate-pulse rounded bg-[#eceef0]"/><div className="h-3 w-1/2 animate-pulse rounded bg-[#eceef0]"/></div></div>)}</div>
          : failed ? <div role="alert" className="rounded-xl border border-[#e5e8eb] bg-white px-6 py-14 text-center"><h3 className="text-lg font-black">{copy.unavailable}</h3><button type="button" onClick={() => setCatalogueRetry(value => value+1)} className="mt-4 rounded-lg bg-[#172b43] px-5 py-3 text-xs font-bold text-white">{ar ? "إعادة المحاولة" : "Try again"}</button></div>
          : visibleProducts.length===0 ? <div className="rounded-xl border border-[#e5e8eb] bg-white px-5 py-16 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-[#fff1e7] text-2xl text-[#e8751b]">⌕</div><h3 className="mt-4 text-lg font-black text-[#29323c]">{products.length>0 ? copy.noResults : catalogueCountry ? copy.emptyTitle : copy.catalogueCountry}</h3><p className="mx-auto mt-2 max-w-lg text-xs leading-6 text-[#7c8792]">{products.length>0 ? copy.noResultsHint : catalogueCountry ? copy.empty : copy.countryRequired}</p>{searchTerm && products.length>0 && <button type="button" onClick={() => setSearchTerm("")} className="mt-4 text-xs font-bold text-[#e8751b]">{ar ? "مسح البحث" : "Clear search"}</button>}</div>
          : <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
            {visibleProducts.map(product => <article key={product.id} className="group overflow-hidden rounded-xl border border-[#e5e8eb] bg-white transition hover:-translate-y-0.5 hover:border-[#f0a36b] hover:shadow-[0_8px_24px_rgba(30,40,50,.09)]">
              <div className="relative bg-[#f5f6f7]">
                <div className="absolute inset-x-2 top-2 z-10 flex justify-between gap-1"><span className="max-w-[65%] truncate rounded bg-white/95 px-2 py-1 text-[9px] font-bold text-[#59636e]">{categories.find(item => item.slug===product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</span><span className="rounded bg-white/95 px-2 py-1 text-[8px] font-bold text-[#3d6b4b]">{availabilityLabel(product.availability_status)}</span></div>
                {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-square w-full object-contain p-3 transition duration-300 group-hover:scale-[1.035]"/> : <div className="grid aspect-square place-items-center text-5xl font-black text-[#c7cbd0]">W</div>}
              </div>
              <div className="p-3">
                <h4 className="line-clamp-2 min-h-[2.5rem] text-[11px] font-semibold leading-5 text-[#343d47] sm:text-xs">{ar ? product.title_ar : product.title_en}</h4>
                <p className="mt-1 line-clamp-2 min-h-[2rem] text-[9px] leading-4 text-[#818b96]">{(ar ? product.description_ar : product.description_en) || ""}</p>
                <div className="mt-3 border-t border-[#f0f1f2] pt-3">
                  <strong className="block text-base font-black text-[#222b35]">{product.price} <span className="text-[10px] font-bold text-[#65717d]">{product.currency}</span></strong>
                  <button type="button" onClick={() => {setSelected(product);setDestinationCountry(catalogueCountry);setCustomerNote("");setRequestMessage("");setRequestError(false);}} className="mt-3 w-full rounded-lg bg-[#f27a1a] px-3 py-2.5 text-[10px] font-extrabold text-white transition hover:bg-[#df6810]">{copy.details}</button>
                </div>
              </div>
            </article>)}
          </div>}
        </div>
      </div>
      <p className="mt-6 rounded-lg bg-[#fff8ef] p-3 text-[10px] leading-6 text-[#806a51]">{copy.note}</p>
    </section>

    <footer className="border-t border-[#e6e8ea] bg-white px-5 py-7 text-center text-[10px] text-[#7a838d]">{copy.footer}<div className="mt-2 font-black tracking-[.18em] text-[#172b43]">WASLA / OFFICIAL STORE</div></footer>

    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#111923]/70 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={event => {if(event.target===event.currentTarget)setSelected(null);}}>
      <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4"><div><span className="text-[9px] font-black tracking-[.16em] text-[#e8751b]">WASLA / PRODUCT</span><h2 className="mt-2 text-xl font-black text-[#252d36] sm:text-2xl">{ar ? selected.title_ar : selected.title_en}</h2></div><button type="button" onClick={() => setSelected(null)} className="rounded-lg border border-[#e4e7ea] px-3 py-2 text-sm font-bold">{copy.close} ×</button></div>
        {selected.image_url && <img src={selected.image_url} alt={ar ? selected.title_ar : selected.title_en} className="mt-5 max-h-64 w-full rounded-xl bg-[#f5f6f7] object-contain p-4"/>}
        <p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#657184]">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
        <p className="mt-5 text-xl font-black text-[#222b35]">{selected.price} {selected.currency}</p>
        <p className="mt-3 text-xs font-semibold text-[#4c596c]">{copy.availability}: {availabilityLabel(selected.availability_status)}</p>
        <div className="mt-4 rounded-xl bg-[#f5f6f7] p-4 text-xs leading-7 text-[#4c596c]"><p><strong>{copy.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p><p><strong>{copy.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {copy.days}</p></div>
        <div className="mt-5 space-y-3">
          <label className="block text-xs font-bold text-[#4c596c]">{copy.chooseDestination}<select value={destinationCountry} onChange={event => setDestinationCountry(event.target.value)} className="mt-2 w-full rounded-lg border border-[#dfe3e7] bg-white px-3 py-3 text-sm text-[#17263b]">{selected.deliveryCountries.map(country => <option key={country} value={country}>{country}</option>)}</select></label>
          <label className="block text-xs font-bold text-[#4c596c]">{copy.customerNote}<textarea value={customerNote} onChange={event => setCustomerNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-lg border border-[#dfe3e7] bg-white px-3 py-3 text-sm text-[#17263b]"/></label>
          <p className="text-[10px] leading-6 text-[#7b8695]">{copy.requestDisclaimer}</p>
          {requestMessage && <p role={requestError ? "alert" : "status"} className={"rounded-lg p-3 text-xs leading-7 " + (requestError ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800")}>{requestMessage}</p>}
          {requestMessage && !requestError && <Link href="/account/orders" className="inline-flex text-xs font-bold text-[#e8751b] underline">{copy.myRequests}</Link>}
          <button type="button" disabled={requesting || !destinationCountry} onClick={submitSupplierConfirmationRequest} className="w-full rounded-lg bg-[#f27a1a] px-5 py-3.5 text-xs font-black text-white transition hover:bg-[#df6810] disabled:opacity-50">{requesting ? copy.requestPending : copy.requestConfirmation}</button>
        </div>
      </section>
    </div>}
  </main>;
}
