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

  return <main className="min-h-screen overflow-x-hidden bg-[#f6f3ed] text-[#17263b]" dir={ar ? "rtl" : "ltr"} lang={locale}>
    <WorkspaceHeader section="account" />
    <div className="border-b border-[#e8e2d8] bg-[#fbfaf7]">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 text-[11px] font-semibold text-[#687486] sm:px-7 lg:px-10">
        <span>{ar ? "وجهتك العالمية للاكتشاف والتسوق" : "YOUR GLOBAL DESTINATION FOR DISCOVERY"}</span>
        <span className="hidden items-center gap-2 sm:flex"><span className="h-1.5 w-1.5 rounded-full bg-[#b99555]" />{ar ? "تجربة وصلة الرسمية" : "THE OFFICIAL WASLA EXPERIENCE"}</span>
        <Link href="/" className="font-extrabold text-[#9b793f] transition hover:text-[#17263b]">{copy.back} ↗</Link>
      </div>
    </div>

    <section className="relative isolate overflow-hidden bg-[#101d2e] text-white">
      <div className="absolute inset-0 -z-10 opacity-70" style={{backgroundImage:"radial-gradient(ellipse at 78% 18%,rgba(193,157,91,.27),transparent 34%),radial-gradient(ellipse at 8% 90%,rgba(48,87,119,.35),transparent 36%),linear-gradient(115deg,#101d2e 0%,#172d45 56%,#0e1a2a 100%)"}} />
      <div className="pointer-events-none absolute -right-36 -top-44 h-[34rem] w-[34rem] rounded-full border border-[#d6b978]/10" />
      <div className="pointer-events-none absolute -right-16 -top-24 h-[26rem] w-[26rem] rounded-full border border-[#d6b978]/15" />
      <div className="mx-auto grid max-w-[1440px] items-center gap-10 px-5 pb-14 pt-12 sm:px-8 md:grid-cols-[.92fr_1.08fr] md:gap-5 md:px-12 md:py-20 lg:px-16">
        <div className="relative z-10 max-w-[610px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#d6b978]/35 bg-white/[.06] px-4 py-2 text-[9px] font-black tracking-[.22em] text-[#e8d4a9] sm:text-[10px]"><span className="h-1.5 w-1.5 rounded-full bg-[#d8b978] shadow-[0_0_12px_#d8b978]" />{ar ? "المتجر الرسمي من وصلة" : "THE OFFICIAL WASLA STORE"}</div>
          <h1 className="mt-7 text-[clamp(2.7rem,6vw,5.8rem)] font-black leading-[.98] tracking-[-.065em]">WASLA<span className="text-[#d9b978]">.</span><br/><span className="mt-3 block bg-gradient-to-r from-[#fff] via-[#e8d8b5] to-[#b98c4b] bg-clip-text pb-2 text-[.66em] tracking-[-.045em] text-transparent">{ar ? "اكتشف أبعد." : "DISCOVER BEYOND."}</span></h1>
          <p className="mt-6 max-w-[510px] text-sm leading-8 text-[#c4cfda] sm:text-base">{ar ? "من التقنية التي تدهشك إلى التفاصيل التي تصنع يومك. اكتشف عالماً من الاختيارات في تجربة تسوق صُممت لتكون مختلفة." : "From technology that inspires to the details that elevate every day. Explore a world of finds in a shopping experience designed to feel different."}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#catalog" className="inline-flex min-h-12 items-center justify-center gap-4 rounded-xl bg-gradient-to-r from-[#ead5a7] to-[#c39a58] px-6 text-sm font-black text-[#17263b] shadow-[0_12px_35px_rgba(195,154,88,.2)] transition hover:-translate-y-1 hover:shadow-[0_18px_42px_rgba(195,154,88,.3)]">{ar ? "ابدأ الاكتشاف" : "START EXPLORING"} <span className="text-lg">↗</span></a>
            <span className="text-[11px] font-semibold text-[#aab8c7]">{ar ? "اختيارات عالمية. تجربة واحدة." : "GLOBAL FINDS. ONE EXPERIENCE."}</span>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-7 gap-y-3 border-t border-white/10 pt-6 text-[10px] font-bold tracking-[.12em] text-[#c4cfda]">
            <span>✦ {ar ? "اكتشاف متجدد" : "FRESH DISCOVERY"}</span><span>✧ {ar ? "تفاصيل واضحة" : "CLEAR DETAILS"}</span><span>◇ {ar ? "هوية وصلة" : "THE WASLA EDIT"}</span>
          </div>
        </div>

        <div className="relative mx-auto min-h-[390px] w-full max-w-[690px] sm:min-h-[470px]">
          <div className="absolute inset-[10%] rounded-full bg-[#c59b5b]/15 blur-[75px]" />
          <div className="absolute left-[7%] top-[9%] h-[78%] w-[78%] rounded-full border border-[#d8bd7c]/20" />
          <div className="absolute left-[14%] top-[16%] h-[64%] w-[64%] rounded-full border border-[#d8bd7c]/15" />
          <div className="absolute left-[23%] top-[4%] h-[85%] w-[48%] rotate-[28deg] rounded-[48%] border border-white/10" />
          <div className="absolute relative left-[5%] top-[14%] w-[48%] overflow-hidden rounded-[1.4rem] border border-white/20 bg-[#e9e6df] shadow-[0_28px_70px_rgba(0,0,0,.35)] sm:w-[43%]">
            <img src="https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=85" alt="Premium headphones" className="aspect-[.94/1] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101d2e]/90 to-transparent p-3 pt-10 sm:p-4 sm:pt-12"><span className="text-[8px] font-black tracking-[.2em] text-[#e8d4a9] sm:text-[9px]">TECH / SOUND</span><p className="mt-1 text-xs font-extrabold text-white sm:text-sm">{ar ? "صوت يرافقك" : "SOUND, REIMAGINED"}</p></div>
          </div>
          <div className="absolute relative right-[5%] top-[2%] w-[42%] overflow-hidden rounded-[1.4rem] border border-white/20 bg-[#e9e6df] shadow-[0_28px_70px_rgba(0,0,0,.32)] sm:right-[9%] sm:w-[39%]">
            <img src="https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=800&q=85" alt="Minimal wristwatch" className="aspect-[1.12/1] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101d2e]/90 to-transparent p-3 pt-8"><span className="text-[8px] font-black tracking-[.18em] text-[#e8d4a9]">STYLE / TIME</span><p className="mt-1 text-xs font-extrabold text-white">{ar ? "تفاصيل تصنع الفرق" : "DETAILS THAT MATTER"}</p></div>
          </div>
          <div className="absolute relative bottom-[3%] right-[13%] w-[43%] overflow-hidden rounded-[1.4rem] border border-white/20 bg-[#e9e6df] shadow-[0_28px_70px_rgba(0,0,0,.35)] sm:bottom-[1%] sm:right-[17%] sm:w-[39%]">
            <img src="https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=85" alt="Red athletic sneaker" className="aspect-[1.2/1] w-full object-cover" />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#101d2e]/90 to-transparent p-3 pt-8"><span className="text-[8px] font-black tracking-[.18em] text-[#e8d4a9]">MOVE / EVERYDAY</span><p className="mt-1 text-xs font-extrabold text-white">{ar ? "جاهز لخطوتك التالية" : "MADE FOR YOUR NEXT MOVE"}</p></div>
          </div>
          <div className="absolute bottom-[12%] left-[1%] rounded-xl border border-[#d8bd7c]/30 bg-[#182d44]/95 px-4 py-3 shadow-xl backdrop-blur sm:left-0 sm:px-5"><span className="block text-[8px] font-black tracking-[.2em] text-[#d8bd7c]">WASLA / EDITION 01</span><span className="mt-1 block text-[10px] font-bold text-white sm:text-xs">{ar ? "العالم أقرب مع وصلة" : "THE WORLD, CLOSER."}</span></div>
          <div className="absolute right-[2%] top-[46%] grid h-12 w-12 place-items-center rounded-full border border-[#e8d4a9]/40 bg-[#d8bd7c] text-xl text-[#14243a] shadow-[0_0_35px_rgba(216,189,124,.25)] sm:right-[1%] sm:h-14 sm:w-14">✳</div>
        </div>
      </div>
    </section>

    <section className="border-b border-[#e9e2d6] bg-[#fffefa]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-3 divide-x divide-[#e9e2d6] px-3 py-5 sm:px-8 md:px-12">
        <div className="px-2 text-center sm:px-5"><span className="block text-[9px] font-black tracking-[.16em] text-[#a17c43] sm:text-[10px]">{ar ? "اكتشف" : "DISCOVER"}</span><span className="mt-1 block text-[10px] font-semibold text-[#455367] sm:text-xs">{ar ? "فئات تلهمك" : "Find your next favourite"}</span></div>
        <div className="px-2 text-center sm:px-5"><span className="block text-[9px] font-black tracking-[.16em] text-[#a17c43] sm:text-[10px]">{ar ? "قارن" : "EXPLORE"}</span><span className="mt-1 block text-[10px] font-semibold text-[#455367] sm:text-xs">{ar ? "تفاصيل واضحة" : "Know before you request"}</span></div>
        <div className="px-2 text-center sm:px-5"><span className="block text-[9px] font-black tracking-[.16em] text-[#a17c43] sm:text-[10px]">{ar ? "تواصل" : "CONNECT"}</span><span className="mt-1 block text-[10px] font-semibold text-[#455367] sm:text-xs">{ar ? "تأكيد قبل الشراء" : "Confirm before purchase"}</span></div>
      </div>
    </section>

    <section id="catalog" className="mx-auto max-w-[1440px] px-4 py-12 sm:px-7 md:px-12 md:py-16 lg:px-16">
      <div className="mb-9 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div><span className="text-[10px] font-black tracking-[.22em] text-[#a17c43]">{ar ? "مجموعة وصلة" : "THE WASLA COLLECTION"}</span><h2 className="mt-2 text-3xl font-black tracking-tight text-[#17263b] sm:text-4xl">{ar ? "اعثر على ما يناسب عالمك" : "Find your kind of extraordinary."}</h2><p className="mt-3 max-w-2xl text-xs leading-7 text-[#778293] sm:text-sm">{ar ? "تصفّح الأقسام، اكتشف المنتجات المتاحة لوجهتك، واطلب تأكيد التفاصيل قبل اتخاذ قرارك." : "Browse categories, discover products available for your destination, and request confirmation before making a decision."}</p></div>
        <div className="w-full rounded-2xl border border-[#e6dfd2] bg-white p-4 shadow-[0_10px_35px_rgba(23,38,59,.04)] md:max-w-[290px]">
          <label className="block text-[10px] font-extrabold text-[#667386]">{copy.catalogueCountry}</label>
          <div className="mt-2 flex items-center gap-2"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#f4efe4] text-lg text-[#9a763f]">◎</span><input value={catalogueCountry} onChange={event => setCatalogueCountry(event.target.value.toUpperCase().slice(0,2))} maxLength={2} pattern="[A-Za-z]{2}" placeholder="TR" aria-label={copy.catalogueCountry} className="h-11 min-w-0 flex-1 rounded-xl border border-[#e5dfd4] bg-[#fcfbf8] px-4 text-sm font-bold uppercase text-[#17263b] outline-none transition focus:border-[#b99555] focus:ring-4 focus:ring-[#c6a15b]/10" /></div>
          <p className="mt-2 text-[10px] leading-5 text-[#87909d]">{copy.countryRequired}</p>
        </div>
      </div>

      <div className="mb-10">
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-black text-[#17263b]">{ar ? "تسوّق حسب الفئة" : "Shop by category"}</h3><span className="text-[10px] font-bold tracking-[.12em] text-[#9a763f]">{ar ? "اختر عالمك" : "CHOOSE YOUR WORLD"}</span></div>
        <div className="flex snap-x gap-3 overflow-x-auto pb-3 [scrollbar-width:thin]">
          <button type="button" onClick={() => setSelectedCategory("all")} aria-pressed={selectedCategory === "all"} className={"min-w-[145px] snap-start rounded-2xl border p-4 text-start transition sm:min-w-[170px] " + (selectedCategory === "all" ? "border-[#17263b] bg-[#17263b] text-white shadow-lg" : "border-[#e5dfd3] bg-white text-[#17263b] hover:border-[#b99555]")}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#d8bd7c]/20 text-xl text-[#b18a4c]">✳</span><span className="mt-4 block text-xs font-black">{ar ? "كل المنتجات" : "All products"}</span><span className="mt-1 block text-[9px] opacity-65">{ar ? "المجموعة كاملة" : "The full collection"}</span>
          </button>
          {categories.map(category => <button key={category.slug} type="button" onClick={() => setSelectedCategory(category.slug)} aria-pressed={selectedCategory === category.slug} className={"min-w-[145px] snap-start rounded-2xl border p-4 text-start transition sm:min-w-[170px] " + (selectedCategory === category.slug ? "border-[#c4a269] bg-[#f7eedc] text-[#765a2d] shadow-md" : "border-[#e5dfd3] bg-white text-[#17263b] hover:-translate-y-0.5 hover:border-[#b99555] hover:shadow-md")}>
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#f4f0e7] text-xl text-[#a17c43]">{category.icon}</span><span className="mt-4 block text-xs font-black">{ar ? category.ar : category.en}</span><span className="mt-1 block text-[9px] text-[#87909d]">{ar ? "اكتشف القسم" : "Explore category"} ↗</span>
          </button>)}
        </div>
      </div>

      <div className="mb-6 grid gap-3 rounded-2xl border border-[#e7e0d4] bg-white p-3 shadow-[0_8px_30px_rgba(23,38,59,.035)] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:p-4">
        <label className="block min-w-0 text-[10px] font-extrabold text-[#697689]">{copy.search}
          <input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} type="search" placeholder={ar ? "مثلاً: سماعات، ساعة، منزل..." : "Try headphones, watch, home..."} className="mt-2 h-12 w-full rounded-xl border border-[#e7e1d7] bg-[#faf9f6] px-4 text-sm font-normal text-[#17263b] outline-none transition placeholder:text-[#a2a9b2] focus:border-[#b99555] focus:ring-4 focus:ring-[#c6a15b]/10" />
        </label>
        <label className="block text-[10px] font-extrabold text-[#697689]">{copy.sort}
          <select value={sortBy} onChange={event => setSortBy(event.target.value)} className="mt-2 h-12 w-full rounded-xl border border-[#e7e1d7] bg-[#faf9f6] px-4 text-xs font-bold text-[#17263b] sm:min-w-[205px]">
            <option value="newest">{copy.newest}</option><option value="price-low">{copy.priceLow}</option><option value="price-high">{copy.priceHigh}</option>
          </select>
        </label>
      </div>

      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><span className="text-[9px] font-black tracking-[.2em] text-[#a17c43]">WASLA / OFFICIAL</span><h3 className="mt-1 text-xl font-black text-[#17263b]">{selectedCategory === "all" ? copy.products : (ar ? categories.find(item => item.slug === selectedCategory)?.ar : categories.find(item => item.slug === selectedCategory)?.en)}</h3></div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={ar ? "تصفية التوفر" : "Filter availability"}>{[{value:"all",label:ar ? "الكل" : "All"},{value:"available",label:ar ? "متوفر" : "Available"},{value:"limited",label:ar ? "محدود" : "Limited"}].map(option => <button key={option.value} type="button" onClick={() => setAvailabilityFilter(option.value as "all" | "available" | "limited")} aria-pressed={availabilityFilter === option.value} className={"rounded-full border px-4 py-2 text-[10px] font-extrabold transition " + (availabilityFilter === option.value ? "border-[#17263b] bg-[#17263b] text-white" : "border-[#e4ddd1] bg-white text-[#687486] hover:border-[#b99555]")}>{option.label}</button>)}</div>
      </div>

      {loading ? <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{[1,2,3,4].map(item => <div key={item} className="overflow-hidden rounded-2xl border border-[#ece6dc] bg-white"><div className="aspect-[.92/1] animate-pulse bg-[#eeeae2]" /><div className="space-y-3 p-4"><div className="h-3 w-3/4 animate-pulse rounded bg-[#eeeae2]" /><div className="h-3 w-1/2 animate-pulse rounded bg-[#eeeae2]" /></div></div>)}</div>
        : failed ? <div role="alert" className="rounded-3xl border border-[#eadfd3] bg-white px-6 py-14 text-center"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#f6eee2] text-2xl text-[#9c7540]">!</div><h3 className="mt-5 text-xl font-black text-[#17263b]">{copy.unavailable}</h3><button type="button" onClick={() => setCatalogueRetry(value => value + 1)} className="mt-5 rounded-xl bg-[#17263b] px-6 py-3 text-xs font-black text-white">{ar ? "إعادة المحاولة" : "Try again"}</button></div>
        : visibleProducts.length === 0 ? <div className="rounded-3xl border border-[#e8e1d6] bg-white px-5 py-16 text-center shadow-[0_10px_35px_rgba(23,38,59,.035)]">
            <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-[#17263b] text-3xl font-black text-[#d8bd7c]">W</div>
            <h3 className="mt-6 text-xl font-black text-[#17263b]">{products.length > 0 ? copy.noResults : catalogueCountry ? copy.emptyTitle : copy.catalogueCountry}</h3>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-8 text-[#788394]">{products.length > 0 ? copy.noResultsHint : catalogueCountry ? copy.empty : copy.countryRequired}</p>
            {searchTerm && products.length > 0 && <button type="button" onClick={() => setSearchTerm("")} className="mt-5 rounded-xl bg-[#17263b] px-5 py-3 text-xs font-bold text-white">{ar ? "مسح البحث" : "Clear search"}</button>}
          </div>
        : <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 xl:grid-cols-4">
          {visibleProducts.map(product => <article key={product.id} className="group relative overflow-hidden rounded-2xl border border-[#e9e3d9] bg-white transition duration-300 hover:-translate-y-1 hover:border-[#c9ad7b] hover:shadow-[0_22px_50px_rgba(23,38,59,.11)] sm:rounded-[1.35rem]">
            <div className="relative overflow-hidden bg-[#f5f2ec]">
              <div className="absolute inset-x-2 top-2 z-10 flex items-start justify-between gap-1 sm:inset-x-3 sm:top-3"><span className="max-w-[65%] truncate rounded-full border border-white/70 bg-white/90 px-2 py-1 text-[8px] font-black text-[#80643a] backdrop-blur sm:px-3 sm:text-[9px]">{categories.find(item => item.slug === product.category_slug)?.[ar ? "ar" : "en"] || (ar ? "أخرى" : "Other")}</span><span className="rounded-full bg-[#17263b]/90 px-2 py-1 text-[7px] font-bold text-white sm:px-3 sm:text-[8px]">{availabilityLabel(product.availability_status)}</span></div>
              {product.image_url ? <img src={product.image_url} alt={ar ? product.title_ar : product.title_en} loading="lazy" className="aspect-[.92/1] w-full object-contain p-4 transition duration-700 group-hover:scale-[1.06] sm:p-7" /> : <div className="grid aspect-[.92/1] place-items-center text-6xl font-black text-[#c1a36c]/60">W</div>}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-white/30 to-transparent" />
            </div>
            <div className="p-3 sm:p-4">
              <h4 className="line-clamp-2 min-h-[2.7rem] text-[11px] font-extrabold leading-5 text-[#17263b] sm:text-sm sm:leading-6">{ar ? product.title_ar : product.title_en}</h4>
              <p className="mt-1 line-clamp-2 min-h-[2.3rem] text-[9px] leading-5 text-[#7b8695] sm:text-[11px] sm:leading-6">{(ar ? product.description_ar : product.description_en) || ""}</p>
              <div className="mt-3 border-t border-[#eee9e1] pt-3">
                <div className="flex items-center justify-between gap-1"><div className="min-w-0"><span className="block text-[7px] font-black tracking-[.12em] text-[#a17c43] sm:text-[8px]">{ar ? "السعر المعروض" : "LISTED PRICE"}</span><strong className="mt-1 block truncate text-sm font-black text-[#17263b] sm:text-lg">{product.price} <span className="text-[9px] font-bold text-[#9b7843]">{product.currency}</span></strong></div><button type="button" onClick={() => { setSelected(product); setDestinationCountry(catalogueCountry); setCustomerNote(""); setRequestMessage(""); setRequestError(false); }} className="shrink-0 rounded-lg bg-[#17263b] px-3 py-2.5 text-[9px] font-black text-[#f1dfba] transition hover:bg-[#2b4562] sm:rounded-xl sm:px-4 sm:text-[10px]">{copy.details} ↗</button></div>
              </div>
            </div>
          </article>)}
        </div>}
      <p className="mt-7 rounded-2xl border border-[#e9e1d4] bg-[#f0eadf] p-4 text-[11px] leading-7 text-[#655d50] sm:text-xs">{copy.note}</p>
    </section>

    <footer className="border-t border-[#e7e0d4] bg-[#101d2e] px-5 py-8 text-center text-[10px] leading-6 text-[#c4cfda] sm:text-xs">{copy.footer}<div className="mt-2 font-black tracking-[.2em] text-[#d8bd7c]">WASLA / OFFICIAL STORE</div></footer>

    {selected && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#0d1725]/80 p-3 backdrop-blur-sm sm:p-5" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelected(null); }}>
      <section role="dialog" aria-modal="true" aria-label={ar ? selected.title_ar : selected.title_en} className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-[1.5rem] border border-white/20 bg-white p-5 shadow-2xl sm:p-7">
        <div className="flex items-start justify-between gap-4"><div><span className="text-[9px] font-black tracking-[.18em] text-[#a17c43]">WASLA / PRODUCT DETAILS</span><h2 className="mt-2 text-xl font-black text-[#17263b] sm:text-2xl">{ar ? selected.title_ar : selected.title_en}</h2></div><button type="button" onClick={() => setSelected(null)} className="rounded-xl border border-[#e7e0d4] px-3 py-2 text-sm font-bold text-[#17263b]">{copy.close} ×</button></div>
        {selected.image_url && <img src={selected.image_url} alt={ar ? selected.title_ar : selected.title_en} className="mt-5 max-h-64 w-full rounded-2xl bg-[#f5f2ec] object-contain p-4" />}
        <p className="mt-4 whitespace-pre-wrap text-sm leading-8 text-[#657184]">{(ar ? selected.description_ar : selected.description_en) || ""}</p>
        <p className="mt-5 text-xl font-black text-[#8b6828]">{selected.price} {selected.currency}</p>
        <p className="mt-3 text-xs font-semibold text-[#4c596c]">{copy.availability}: {availabilityLabel(selected.availability_status)}</p>
        <div className="mt-4 rounded-2xl bg-[#f5f1e8] p-4 text-xs leading-7 text-[#4c596c]"><p><strong>{copy.delivery}:</strong> {selected.deliveryCountries.join(", ")}</p><p><strong>{copy.deliveryTime}:</strong> {selected.estimatedDeliveryDaysMin}–{selected.estimatedDeliveryDaysMax} {copy.days}</p></div>
        <div className="mt-5 space-y-3">
          <label className="block text-xs font-bold text-[#4c596c]">{copy.chooseDestination}<select value={destinationCountry} onChange={event => setDestinationCountry(event.target.value)} className="mt-2 w-full rounded-xl border border-[#ded7cb] bg-white px-3 py-3 text-sm text-[#17263b]">{selected.deliveryCountries.map(country => <option key={country} value={country}>{country}</option>)}</select></label>
          <label className="block text-xs font-bold text-[#4c596c]">{copy.customerNote}<textarea value={customerNote} onChange={event => setCustomerNote(event.target.value)} maxLength={1000} rows={2} className="mt-2 w-full rounded-xl border border-[#ded7cb] bg-white px-3 py-3 text-sm text-[#17263b]" /></label>
          <p className="text-[10px] leading-6 text-[#7b8695]">{copy.requestDisclaimer}</p>
          {requestMessage && <p role={requestError ? "alert" : "status"} className={"rounded-xl p-3 text-xs leading-7 " + (requestError ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800")}>{requestMessage}</p>}
          {requestMessage && !requestError && <Link href="/account/orders" className="inline-flex text-xs font-bold text-[#8b6828] underline">{copy.myRequests}</Link>}
          <button type="button" disabled={requesting || !destinationCountry} onClick={submitSupplierConfirmationRequest} className="w-full rounded-xl bg-[#17263b] px-5 py-3.5 text-xs font-black text-white transition hover:bg-[#2b4562] disabled:opacity-50">{requesting ? copy.requestPending : copy.requestConfirmation}</button>
        </div>
      </section>
    </div>}
  </main>;
}
