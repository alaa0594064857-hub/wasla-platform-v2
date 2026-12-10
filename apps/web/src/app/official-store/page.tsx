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

  return <main className="min-h-screen bg-[#f5f1e8] text-[#17253a]" dir={ar ? "rtl" : "ltr"} lang={locale}>
    <WorkspaceHeader section="account" />
    <section className="relative isolate overflow-hidden bg-[#101d30] text-white">
      <div className="pointer-events-none absolute inset-0 opacity-70" style={{backgroundImage:"radial-gradient(circle at 78% 24%, rgba(210,178,112,.25), transparent 28%), radial-gradient(circle at 12% 90%, rgba(71,113,151,.3), transparent 32%), linear-gradient(125deg,#101d30 0%,#1a3450 54%,#101d30 100%)"}} />
      <div className="pointer-events-none absolute -end-24 top-10 h-80 w-80 rounded-full border border-[#d8bd7c]/20" />
      <div className="pointer-events-none absolute -end-8 top-24 h-56 w-56 rounded-full border border-[#d8bd7c]/25" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 py-14 md:grid-cols-[1.05fr_.95fr] md:px-10 md:py-24">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#d8bd7c]/35 bg-white/5 px-4 py-2 text-[10px] font-black tracking-[.22em] text-[#e8d5a8]"><span className="h-1.5 w-1.5 rounded-full bg-[#d8bd7c] shadow-[0_0_12px_#d8bd7c]" />{copy.eyebrow}</span>
          <h1 className="mt-6 text-5xl font-black leading-[1.05] tracking-[-.055em] md:text-7xl">WASLA<span className="text-[#d8bd7c]">.</span><br/><span className="bg-gradient-to-r from-white via-[#f1dfb8] to-[#c39b55] bg-clip-text text-transparent">{ar ? "اكتشف عالماً أوسع" : "A world beyond shopping"}</span></h1>
          <p className="mt-6 max-w-xl text-sm leading-8 text-[#d2dbe5] md:text-base">{ar ? "وجهتك لاكتشاف منتجات مختارة من حول العالم. تجربة واحدة تجمع الإلهام والاختيار والثقة — بهوية وصلة." : "Discover selected finds from around the world. One destination bringing inspiration, discovery and confidence together — the WASLA way."}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#catalog" className="inline-flex items-center gap-3 rounded-xl bg-gradient-to-r from-[#e7ce98] to-[#c59b53] px-7 py-4 text-sm font-black text-[#17253a] shadow-[0_12px_35px_rgba(197,155,83,.22)] transition hover:-translate-y-1">{ar ? "اكتشف المجموعة" : "Discover the collection"} <span className="text-lg">↗</span></a>
            <Link href="/" className="inline-flex items-center rounded-xl border border-white/20 bg-white/5 px-6 py-4 text-sm font-bold text-white backdrop-blur transition hover:bg-white/10">{copy.back}</Link>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-[10px] font-bold tracking-[.12em] text-[#c5d0dc]">
            <span>✦ {ar ? "اكتشاف عالمي" : "GLOBAL DISCOVERY"}</span><span>✧ {ar ? "اختيارات منتقاة" : "CURATED FINDS"}</span><span>◇ {ar ? "وضوح وثقة" : "CLARITY & TRUST"}</span>
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-[540px]">
          <div className="absolute inset-8 rounded-[2rem] bg-[#d8bd7c]/10 blur-3xl" />
          <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-gradient-to-br from-white/15 to-white/[.03] p-3 shadow-[0_30px_100px_rgba(0,0,0,.35)] backdrop-blur">
            <div className="relative overflow-hidden rounded-[1.5rem] bg-[#eae4d8]">
              <div className="absolute inset-0" style={{backgroundImage:"radial-gradient(circle at 75% 25%,rgba(202,168,103,.5),transparent 30%),linear-gradient(145deg,#f6f1e7,#d9d0bf)"}} />
              <div className="relative flex min-h-[330px] flex-col justify-between p-6 text-[#17253a] md:min-h-[410px] md:p-9">
                <div className="flex items-center justify-between"><span className="text-[10px] font-black tracking-[.24em] text-[#8b6b36]">WASLA / EDITION 01</span><span className="rounded-full border border-[#17253a]/15 px-3 py-1.5 text-[9px] font-bold">{ar ? "مختارات وصلة" : "THE WASLA EDIT"}</span></div>
                <div className="relative mx-auto my-4 grid h-48 w-48 place-items-center rounded-full border border-[#b99a61]/40 bg-gradient-to-br from-white/80 to-[#d6c7a8]/70 shadow-[inset_0_0_45px_rgba(255,255,255,.7),0_25px_55px_rgba(83,66,37,.16)] md:h-60 md:w-60">
                  <div className="absolute inset-4 rounded-full border border-[#b99a61]/35" /><div className="absolute inset-8 rounded-full border border-[#b99a61]/25" />
                  <span className="font-serif text-8xl font-bold tracking-[-.1em] text-[#1a3048] md:text-9xl">W</span><span className="absolute bottom-7 end-7 h-5 w-5 rounded-full bg-[#c39b55] shadow-[0_0_25px_#c39b55]" />
                </div>
                <div className="flex items-end justify-between gap-4"><div><p className="text-[9px] font-black tracking-[.22em] text-[#9a783e]">{ar ? "تجربة تسوّق جديدة" : "A NEW WAY TO DISCOVER"}</p><p className="mt-2 max-w-xs text-2xl font-black leading-tight md:text-3xl">{ar ? "العالم أقرب مع وصلة" : "The world, closer with WASLA"}</p></div><span className="mb-1 text-3xl text-[#9a783e]">✳</span></div>
              </div>
            </div>
          </div>
          <div className="absolute -bottom-5 -start-3 rounded-2xl border border-white/15 bg-[#172b43]/95 px-5 py-3 shadow-xl backdrop-blur md:-start-8"><span className="block text-[9px] font-bold tracking-[.18em] text-[#d8bd7c]">DISCOVER MORE</span><span className="mt-1 block text-xs font-extrabold text-white">{ar ? "كل يوم، شيء يستحق الاكتشاف" : "Something worth finding, every day"}</span></div>
        </div>
      </div>
    </section>
    <div className="border-b border-[#e6dfd1] bg-[#fbf8f1]">
      <div className="mx-auto grid max-w-7xl grid-cols-1 divide-y divide-[#e6dfd1] px-5 py-4 text-center sm:grid-cols-3 sm:divide-x sm:divide-y-0 md:px-10">
        <div className="px-4 py-2"><span className="block text-[10px] font-black tracking-[.16em] text-[#94713b]">{ar ? "اكتشف" : "DISCOVER"}</span><span className="mt-1 block text-xs font-semibold text-[#34445a]">{ar ? "منتجات من فئات متنوعة" : "Explore across categories"}</span></div>
        <div className="px-4 py-2"><span className="block text-[10px] font-black tracking-[.16em] text-[#94713b]">{ar ? "اختر" : "CHOOSE"}</span><span className="mt-1 block text-xs font-semibold text-[#34445a]">{ar ? "تفاصيل واضحة قبل الطلب" : "Clear details before requesting"}</span></div>
        <div className="px-4 py-2"><span className="block text-[10px] font-black tracking-[.16em] text-[#94713b]">{ar ? "تواصل" : "CONNECT"}</span><span className="mt-1 block text-xs font-semibold text-[#34445a]">{ar ? "تأكيد التوفر والتوصيل" : "Confirm availability and delivery"}</span></div>
      </div>
    </div>
    <section id="catalog" className="mx-auto max-w-7xl px-5 py-12 md:px-8">
      <div className="mb-6 max-w-sm">
        <label className="block text-sm font-semibold">{copy.catalogueCountry}
          <input value={catalogueCountry} onChange={event => setCatalogueCountry(event.target.value.toUpperCase().slice(0,2))} maxLength={2} pattern="[A-Za-z]{2}" placeholder="TR" className="mt-2 w-full rounded-xl border border-[#d9cfbb] bg-white px-4 py-3 text-base text-[#17253a]" />
        </label>
        <p className="mt-2 text-xs text-slate-500">{copy.countryRequired}</p>
      </div>
      <div className="mb-10">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3"><div><span className="text-[10px] font-black tracking-[.22em] text-[#9a742d]">{ar ? "اعثر على ما يلهمك" : "FIND YOUR NEXT FAVOURITE"}</span><h2 className="mt-2 text-2xl font-black tracking-tight md:text-3xl">{ar ? "تسوّق حسب الاهتمام" : "Explore every interest"}</h2></div><span className="text-xs text-slate-500">{ar ? "عالم من الاختيارات، في مكان واحد" : "A world of choices, in one place"}</span></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          <button type="button" onClick={() => setSelectedCategory("all")} aria-pressed={selectedCategory === "all"} className={"group relative min-h-28 overflow-hidden rounded-2xl border p-4 text-start transition duration-300 hover:-translate-y-1 hover:shadow-xl " + (selectedCategory === "all" ? "border-[#17253a] bg-[#17253a] text-white shadow-lg" : "border-[#e4ddcf] bg-white text-[#17253a] hover:border-[#c5a66c]")}>
            <span className="absolute -end-3 -top-5 text-7xl opacity-[.08]">✳</span><span className="relative block text-2xl">✦</span><span className="relative mt-3 block text-sm font-black">{ar ? "كل المنتجات" : "All products"}</span><span className="relative mt-1 block text-[10px] opacity-65">{ar ? "اكتشف المجموعة كاملة" : "Explore the full collection"}</span>
          </button>
          {categories.map((category,index) => <button key={category.slug} type="button" onClick={() => setSelectedCategory(category.slug)} aria-pressed={selectedCategory === category.slug} className={"group relative min-h-28 overflow-hidden rounded-2xl border p-4 text-start transition duration-300 hover:-translate-y-1 hover:shadow-xl " + (selectedCategory === category.slug ? "border-[#c5a66c] bg-[#fff4dc] text-[#755b29] shadow-md" : "border-[#e4ddcf] bg-white text-[#17253a] hover:border-[#c5a66c]")}>
            <span className="absolute -end-3 -top-5 text-7xl opacity-[.07]">{category.icon}</span><span className="relative grid h-9 w-9 place-items-center rounded-xl bg-[#f4efe4] text-lg text-[#98733c] transition group-hover:scale-110">{category.icon}</span><span className="relative mt-3 block text-sm font-black">{ar ? category.ar : category.en}</span><span className="relative mt-1 block text-[10px] text-slate-500">{ar ? "استكشف القسم" : "Explore category"} <span className="text-[#9a742d]">↗</span></span>
          </button>)}
        </div>
      </div>
      <div className="mb-7 grid gap-4 rounded-2xl border border-[#e4ddcf] bg-white p-4 shadow-sm sm:grid-cols-[1fr_auto] sm:items-center">
        <label className="block min-w-0 text-xs font-bold text-[#6d7580]">{copy.search}
          <input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} type="search" className="mt-2 h-12 w-full rounded-xl border border-[#e4ddcf] bg-[#fbfaf7] px-4 text-sm font-normal text-[#17253a] outline-none transition focus:border-[#b89545] focus:ring-4 focus:ring-[#c6a15b]/15" />
        </label>
        <label className="block text-xs font-bold text-[#6d7580]">{copy.sort}
          <select value={sortBy} onChange={event => setSortBy(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#e4ddcf] bg-[#fbfaf7] px-4 text-sm font-semibold text-[#17253a] sm:min-w-52">
            <option value="newest">{copy.newest}</option><option value="price-low">{copy.priceLow}</option><option value="price-high">{copy.priceHigh}</option>
          </select>
        </label>
      </div>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
        <div><span className="text-xs font-bold tracking-widest text-[#9a742d]">WASLA OFFICIAL</span><h2 className="mt-2 text-2xl font-bold">{selectedCategory === "all" ? copy.products : (ar ? categories.find(item => item.slug === selectedCategory)?.ar : categories.find(item => item.slug === selectedCategory)?.en)}</h2><p className="mt-1 text-xs text-slate-500">{ar ? "يعرض الكتالوج المنتجات المنشورة ذات السعر المعتمد لوجهة التوصيل المختارة فقط." : "Only published products with an approved price for your selected destination are shown."}</p></div>
        <span className="rounded-full border border-[#d7c79f] bg-[#fffaf0] px-4 py-2 text-xs font-semibold text-[#755b29]">{copy.storePromise}</span>
      </div>
      <div className="mb-7 flex flex-wrap gap-2" role="group" aria-label={ar ? "تصفية التوفر" : "Filter availability"}>{[{value:"all",label:ar ? "كل المنتجات" : "All products"},{value:"available",label:ar ? "متوفر الآن" : "Available now"},{value:"limited",label:ar ? "توفر محدود" : "Limited availability"}].map(option => <button key={option.value} type="button" onClick={() => setAvailabilityFilter(option.value as "all" | "available" | "limited")} aria-pressed={availabilityFilter === option.value} className={"rounded-full border px-5 py-2.5 text-xs font-bold transition " + (availabilityFilter === option.value ? "border-[#17253a] bg-[#17253a] text-white shadow-md" : "border-[#ded6c7] bg-white text-[#596477] hover:border-[#b89545]")}>{option.label}</button>)}</div>
      {loading ? <p className="rounded-2xl bg-white p-8 text-center">{copy.loading}</p>
        : failed ? <div role="alert" className="rounded-2xl bg-white p-8 text-center text-[#963f35]">{copy.unavailable}<div><button type="button" onClick={() => setCatalogueRetry(value => value + 1)} className="mt-4 rounded-xl bg-[#17253a] px-5 py-3 text-sm font-bold text-white">{ar ? "إعادة المحاولة" : "Try again"}</button></div></div>
        : visibleProducts.length === 0 ? <div className="rounded-3xl border border-[#e0d7c6] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#17253a] text-3xl font-black text-[#d8bd7c]">W</div>
            <h3 className="mt-6 text-2xl font-bold">{products.length > 0 ? copy.noResults : catalogueCountry ? copy.emptyTitle : copy.catalogueCountry}</h3>
            <p className="mx-auto mt-3 max-w-xl leading-8 text-slate-600">{products.length > 0 ? copy.noResultsHint : catalogueCountry ? copy.empty : copy.countryRequired}</p>
            {searchTerm && products.length > 0 && <button type="button" onClick={() => setSearchTerm("")} className="mt-5 rounded-xl bg-[#17253a] px-5 py-3 text-sm font-bold text-white">{ar ? "مسح البحث" : "Clear search"}</button>}
          </div>
        : <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {visibleProducts.map(product => <article key={product.id} className="group relative overflow-hidden rounded-[1.4rem] border border-[#e5dfd3] bg-white shadow-[0_8px_28px_rgba(23,37,58,.055)] transition duration-300 hover:-translate-y-1.5 hover:border-[#cbb27e] hover:shadow-[0_24px_55px_rgba(23,37,58,.13)]">
            <div className="relative overflow-hidden bg-gradient-to-br from-[#f7f4ed] to-[#eae4d8]">
              <div className="absolute inset-x-5 top-4 z-10 flex items-center justify-between"><span className="rounded-full border border-white/80 bg-white/85 px-3 py-1.5 text-[9px] font-black tracking-[.12em] text-[#72572e] backdrop-blur">{categories.find(item => item.slug === product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</span><span className="rounded-full bg-[#172b43]/90 px-3 py-1.5 text-[9px] font-bold text-white">{availabilityLabel(product.availability_status)}</span></div>
              {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[4/3] w-full object-contain p-7 transition duration-500 group-hover:scale-105" /> : <div className="grid aspect-[4/3] place-items-center text-7xl font-black text-[#b89545]/60">W</div>}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white/30 to-transparent" />
            </div>
            <div className="p-5">
              <h3 className="line-clamp-2 min-h-12 text-base font-extrabold leading-6 text-[#17253a]">{ar ? product.title_ar : product.title_en}</h3>
              <p className="mt-2 line-clamp-2 min-h-12 text-xs leading-6 text-slate-500">{(ar ? product.description_ar : product.description_en) || ""}</p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#eee8dc] pt-4">
                <div><span className="block text-[9px] font-bold tracking-[.14em] text-[#9a742d]">{ar ? "السعر المعروض" : "LISTED PRICE"}</span><strong className="mt-1 block text-xl font-black tracking-tight text-[#172b43]">{product.price} <span className="text-xs font-bold text-[#8b6828]">{product.currency}</span></strong></div>
                <button type="button" onClick={() => { setSelected(product); setDestinationCountry(catalogueCountry); setCustomerNote(""); setRequestMessage(""); setRequestError(false); }} className="rounded-xl bg-[#172b43] px-4 py-3 text-xs font-extrabold text-[#f1ddb2] shadow-md transition hover:bg-[#294563]">{copy.details} ↗</button>
              </div>
            </div>
          </article>)}
        </div>}
      <p className="mt-8 rounded-xl bg-[#eee7d8] p-4 text-sm leading-7 text-[#5c5548]">{copy.note}</p>
    </section>
    <footer className="border-t border-[#ddd4c3] px-5 py-7 text-center text-sm text-slate-600">{copy.footer}</footer>
    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#101a2a]/70 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
      <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4"><h2 className="text-2xl font-bold">{ar ? selected.title_ar : selected.title_en}</h2><button type="button" onClick={() => setSelected(null)} className="rounded-lg border px-3 py-1.5 text-sm">{copy.close} ×</button></div>
        <p className="mt-4 whitespace-pre-wrap leading-8 text-slate-700">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
        <p className="mt-5 text-xl font-bold text-[#8b6828]">{selected.price} {selected.currency}</p>
        <p className="mt-3 text-sm">{copy.availability}: {availabilityLabel(selected.availability_status)}</p>
        <div className="mt-4 rounded-xl bg-[#f5f1e8] p-4 text-sm leading-7">
          <p><strong>{copy.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p>
          <p><strong>{copy.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {copy.days}</p>
        </div>
        <div className="mt-5 space-y-3">
          <label className="block text-sm font-semibold">{copy.chooseDestination}
            <select value={destinationCountry} onChange={event => setDestinationCountry(event.target.value)} className="mt-2 w-full rounded-xl border border-[#d9cfbb] bg-white px-3 py-3 text-base text-[#17253a]">
              {selected.deliveryCountries.map(country => <option key={country} value={country}>{country}</option>)}
            </select>
          </label>
          <label className="block text-sm font-semibold">{copy.customerNote}
            <textarea value={customerNote} onChange={event => setCustomerNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-xl border border-[#d9cfbb] bg-white px-3 py-3 text-base text-[#17253a]" />
          </label>
          <p className="text-xs leading-6 text-slate-500">{copy.requestDisclaimer}</p>
          {requestMessage && <p role={requestError ? "alert" : "status"} className={`rounded-xl p-3 text-sm leading-7 ${requestError ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{requestMessage}</p>}
          {requestMessage && !requestError && <Link href="/account/orders" className="inline-flex font-semibold text-[#8b6828] underline">{copy.myRequests}</Link>}
          <button type="button" disabled={requesting || !destinationCountry} onClick={submitSupplierConfirmationRequest} className="w-full rounded-xl bg-[#17253a] px-5 py-3 font-semibold text-white disabled:opacity-50">{requesting ? copy.requestPending : copy.requestConfirmation}</button>
        </div>
      </section>
    </div>}
  </main>;
}
