"use client";

import Link from "next/link";
import { useLocale } from "@/components/locale-provider";

const contents = [
  { icon: "▤", ar: "قالب الفاتورة وعرض السعر", en: "Invoice and quotation template", detailAr: "بنود متعددة مع حساب الإجمالي والضريبة.", detailEn: "Multiple line items with subtotal and tax calculations." },
  { icon: "▦", ar: "كتالوج المنتجات", en: "Product catalog", detailAr: "رموز SKU والأسعار والتكاليف والمخزون والحالة.", detailEn: "SKUs, prices, costs, stock and product status." },
  { icon: "↗", ar: "متابعة الطلبات", en: "Order tracker", detailAr: "متابعة الدفع والتجهيز والتسليم.", detailEn: "Track payment, fulfilment and delivery statuses." },
  { icon: "∑", ar: "حاسبة الأرباح", en: "Profit calculator", detailAr: "تقدير التكاليف وصافي الربح وهامش الربح.", detailEn: "Estimate costs, net profit and profit margin." },
];

export default function SmartMerchantToolkitPage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  return <main lang={locale} dir={ar ? "rtl" : "ltr"} className="min-h-screen bg-[#f7f4ed] text-[#17233a]">
    <header className="border-b border-[#e8e0d1] bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/official-store" className="text-sm font-black tracking-wide">WASLA <span className="text-[#b18a3c]">OFFICIAL STORE</span></Link>
        <Link href="/official-store" className="text-xs font-bold text-[#8a682a] underline underline-offset-4">{ar ? "العودة إلى المتجر" : "Back to store"} ↗</Link>
      </div>
    </header>
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <div className="grid overflow-hidden rounded-[2rem] border border-[#d9c79e] bg-white shadow-[0_24px_70px_rgba(20,35,59,.09)] lg:grid-cols-[1fr_.9fr]">
        <section className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <span className="w-fit rounded-full border border-[#d8c18b] bg-[#fbf7ed] px-4 py-2 text-[10px] font-black tracking-[.18em] text-[#8a682a]">WASLA DIGITAL PRODUCT · VERSION 1.1</span>
          <h1 className="mt-6 text-3xl font-black leading-tight sm:text-4xl">{ar ? "حزمة أدوات التاجر الذكي" : "Smart Merchant Toolkit"}</h1>
          <p className="mt-4 text-sm leading-8 text-[#68665f]">{ar ? "مجموعة عملية قابلة للتعديل تساعد أصحاب المتاجر والمشاريع الصغيرة على تنظيم العمل اليومي من مكان واحد." : "An editable, practical set that helps shop owners and small businesses organize everyday operations in one place."}</p>
          <div className="mt-7 flex flex-wrap gap-2 text-[11px] font-bold text-[#5c574d]">
            <span className="rounded-full bg-[#f5f0e6] px-3 py-2">Excel</span>
            <span className="rounded-full bg-[#f5f0e6] px-3 py-2">{ar ? "دليل عربي وإنجليزي" : "Arabic + English guide"}</span>
            <span className="rounded-full bg-[#f5f0e6] px-3 py-2">Version 1.1</span>
          </div>
          <div className="mt-8 rounded-2xl border border-[#e6ddca] bg-[#fbfaf6] p-4">
            <p className="text-sm font-black">{ar ? "حالة المنتج" : "Product status"}</p>
            <p className="mt-2 text-sm font-semibold text-[#8a682a]">{ar ? "قريباً — البيع والتسليم الآمن غير مفعّلين بعد" : "Coming soon — checkout and secure delivery are not enabled yet"}</p>
            <p className="mt-2 text-xs leading-6 text-[#777064]">{ar ? "لن يظهر زر شراء أو رابط تنزيل حتى يتم ربط مزود دفع معتمد والتحقق من الدفع وإتاحة تنزيل خاص للمشتري." : "No purchase button or download link will appear until an approved payment provider, payment verification and private buyer-only downloads are implemented."}</p>
          </div>
        </section>
        <section className="relative flex min-h-[300px] items-center justify-center overflow-hidden bg-[#14233b] p-6 sm:p-10">
          <div className="absolute -right-16 -top-20 h-80 w-80 rounded-full border border-[#d8bb7a]/20" />
          <div className="absolute -bottom-24 left-0 h-72 w-72 rounded-full bg-[#b18a3c]/20 blur-3xl" />
          <div className="relative w-full max-w-md rounded-2xl border border-[#d8bb7a]/35 bg-[#fffdf8] p-5 text-[#17233a] shadow-2xl sm:p-7">
            <div className="flex items-center justify-between border-b border-[#e9e1d2] pb-4"><span className="text-xs font-black tracking-widest">WASLA</span><span className="text-[9px] font-bold text-[#9b742d]">MERCHANT TOOLS</span></div>
            <div className="mt-5 grid grid-cols-2 gap-3">
              {contents.map(item => <div key={item.en} className="rounded-xl border border-[#e9e1d2] bg-[#fbfaf6] p-3"><span className="text-2xl font-black text-[#b18a3c]">{item.icon}</span><p className="mt-2 text-xs font-black">{ar ? item.ar : item.en}</p></div>)}
            </div>
            <p className="mt-5 text-center text-[9px] font-bold tracking-[.18em] text-[#9b742d]">ORGANIZE · TRACK · GROW</p>
          </div>
        </section>
      </div>
      <section className="mt-10">
        <p className="text-[10px] font-black tracking-[.18em] text-[#9b742d]">WHAT'S INCLUDED</p>
        <h2 className="mt-2 text-2xl font-black">{ar ? "ماذا تتضمن الحزمة؟" : "What's inside the toolkit?"}</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {contents.map(item => <article key={item.en} className="rounded-2xl border border-[#e8e0d1] bg-white p-5"><span className="text-2xl font-black text-[#b18a3c]">{item.icon}</span><h3 className="mt-3 font-black">{ar ? item.ar : item.en}</h3><p className="mt-2 text-sm leading-7 text-[#777064]">{ar ? item.detailAr : item.detailEn}</p></article>)}
        </div>
      </section>
      <section className="mt-8 rounded-2xl border border-[#e8e0d1] bg-white p-5 sm:p-7">
        <h2 className="text-lg font-black">{ar ? "مهم قبل الاستخدام" : "Before using the toolkit"}</h2>
        <p className="mt-3 text-sm leading-7 text-[#6d6a63]">{ar ? "هذه الحزمة أداة تنظيمية وليست برنامج محاسبة أو فاتورة ضريبية معتمدة. لا تعالج المدفوعات ولا تنفذ الطلبات ولا تتصل بمنصة WASLA تلقائياً. تحقق من المتطلبات المحلية واحتفظ ببياناتك آمنة." : "This toolkit is an organizational aid, not accounting software or a certified tax invoice. It does not process payments, fulfil orders or connect to WASLA automatically. Check local requirements and keep your records secure."}</p>
      </section>
      <div className="mt-8 text-center"><Link href="/official-store" className="inline-flex rounded-full bg-[#17233a] px-7 py-3 text-xs font-black text-white">{ar ? "العودة إلى متجر وصلة الرسمي" : "Return to WASLA Official Store"} ↗</Link></div>
    </div>
  </main>;
}
