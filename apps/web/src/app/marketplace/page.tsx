"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLocale } from "@/components/locale-provider";
import WorkspaceHeader from "@/components/workspace-header";

type Category={slug:string;ar:string;en:string;icon:string};
type Product={id:string;title:string;description:string|null;price:string;currency:string;imageUrl:string|null;categorySlug:string;storeName:string;storeSlug:string;businessName:string;createdAt:string};
type CatalogResponse={success:boolean;products:Product[];total:number;page:number;pageSize:number;totalPages:number;categories:Category[]};

export default function MarketplacePage(){
 const {locale}=useLocale();const ar=locale==="ar";
 const [products,setProducts]=useState<Product[]>([]);const [categories,setCategories]=useState<Category[]>([]);
 const [category,setCategory]=useState("all");const [searchInput,setSearchInput]=useState("");const [search,setSearch]=useState("");
 const [sort,setSort]=useState("newest");const [page,setPage]=useState(1);const [total,setTotal]=useState(0);const [totalPages,setTotalPages]=useState(0);
 const [loading,setLoading]=useState(true);const [failed,setFailed]=useState(false);const [retry,setRetry]=useState(0);
 useEffect(()=>{const p=new URLSearchParams(window.location.search);const cat=p.get("category");if(cat)setCategory(cat);const q=p.get("q")??"";setSearchInput(q);setSearch(q);const s=p.get("sort");if(s&&["newest","price_asc","price_desc","name_asc"].includes(s))setSort(s);},[]);
 const load=useCallback(async()=>{setLoading(true);setFailed(false);const p=new URLSearchParams({page:String(page),sort});if(category!=="all")p.set("category",category);if(search)p.set("q",search);try{const r=await fetch(`/api/public/catalog?${p.toString()}`,{cache:"no-store"});const d=await r.json() as CatalogResponse;if(!r.ok||!d.success||!Array.isArray(d.products))throw new Error("catalog");setProducts(d.products);setCategories(d.categories??[]);setTotal(d.total??0);setTotalPages(d.totalPages??0);}catch{setFailed(true);}finally{setLoading(false);}},[page,sort,category,search]);
 useEffect(()=>{void load();},[load,retry]);
 useEffect(()=>{const p=new URLSearchParams();if(category!=="all")p.set("category",category);if(search)p.set("q",search);if(sort!=="newest")p.set("sort",sort);if(page>1)p.set("page",String(page));const q=p.toString();window.history.replaceState(null,"",q?`/marketplace?${q}`:"/marketplace");},[category,search,sort,page]);
 const selected=useMemo(()=>categories.find(x=>x.slug===category),[categories,category]);
 const t=ar?{eyebrow:"WASLA GLOBAL MARKETPLACE",title:"كل المنتجات. في مكان واحد.",intro:"اكتشف منتجات المتاجر الموثّقة في وصلة، وتصفّح الأقسام أو ابحث عن المنتج الذي تريده.",search:"ابحث عن منتج أو متجر أو علامة تجارية...",searchButton:"بحث",all:"كل المنتجات",count:"منتج متاح",sort:"ترتيب المنتجات",newest:"الأحدث",low:"السعر: الأقل أولاً",high:"السعر: الأعلى أولاً",name:"الاسم: أ إلى ي",loading:"جارٍ تحميل المنتجات...",failed:"تعذر تحميل الكتالوج. حاول مرة أخرى.",empty:"لا توجد منتجات في هذا القسم حالياً.",emptyHint:"جرّب قسماً آخر أو غيّر كلمات البحث.",store:"المتجر",view:"عرض المنتج",previous:"السابق",next:"التالي",page:"صفحة",official:"المتجر الرسمي",affiliate:"توصيات المنتجات"}:{eyebrow:"WASLA GLOBAL MARKETPLACE",title:"Every product. One destination.",intro:"Discover products from verified WASLA shops. Browse categories or search for the product you need.",search:"Search products, shops or brands...",searchButton:"Search",all:"All products",count:"available products",sort:"Sort products",newest:"Newest",low:"Price: low to high",high:"Price: high to low",name:"Name: A to Z",loading:"Loading products...",failed:"The catalog could not be loaded. Please try again.",empty:"No products are currently listed in this category.",emptyHint:"Try another category or adjust your search.",store:"Shop",view:"View product",previous:"Previous",next:"Next",page:"Page",official:"Official store",affiliate:"Product recommendations"};
 function submit(event:FormEvent<HTMLFormElement>){event.preventDefault();setPage(1);setSearch(searchInput.trim());}
 return <main dir={ar?"rtl":"ltr"} lang={locale} className="min-h-screen bg-[#f6f3ec] text-[#17253a]">
  <WorkspaceHeader section="account"/>
  <section className="relative overflow-hidden bg-[#17253a] px-5 pb-12 pt-12 text-white md:px-10 md:pb-16">
   <div className="pointer-events-none absolute -end-20 -top-28 h-80 w-80 rounded-full border border-[#b89545]/30"/>
   <div className="relative mx-auto max-w-7xl">
    <div className="flex flex-wrap items-center justify-between gap-4"><span className="text-xs font-bold tracking-[.22em] text-[#d8bd7c]">{t.eyebrow}</span><span className="rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-[#e9d9af]">{ar?"متاجر موثّقة":"Verified shops"}</span></div>
    <div className="mt-5 grid gap-8 md:grid-cols-[1fr_400px] md:items-end"><div><h1 className="max-w-3xl text-3xl font-bold leading-tight md:text-5xl">{t.title}</h1><p className="mt-4 max-w-2xl leading-8 text-[#e2e7ef]">{t.intro}</p></div>
     <form onSubmit={submit} className="flex rounded-2xl bg-white p-2 shadow-xl"><input value={searchInput} onChange={e=>setSearchInput(e.target.value)} placeholder={t.search} aria-label={t.search} className="min-w-0 flex-1 bg-transparent px-3 py-3 text-sm text-[#17253a] outline-none placeholder:text-slate-400"/><button type="submit" className="rounded-xl bg-[#d8bd7c] px-5 py-3 text-sm font-bold text-[#17253a]">{t.searchButton}</button></form>
    </div>
    <div className="mt-8 flex flex-wrap gap-3"><button type="button" onClick={()=>{setCategory("all");setPage(1);}} className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${category==="all"?"border-[#d8bd7c] bg-[#d8bd7c] text-[#17253a]":"border-white/25 bg-white/5 text-white hover:bg-white/10"}`}>{t.all}</button>
     {categories.map(x=><button key={x.slug} type="button" onClick={()=>{setCategory(x.slug);setPage(1);}} className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${category===x.slug?"border-[#d8bd7c] bg-[#d8bd7c] text-[#17253a]":"border-white/25 bg-white/5 text-white hover:bg-white/10"}`}><span className="me-2">{x.icon}</span>{ar?x.ar:x.en}</button>)}
    </div>
   </div>
  </section>
  <section className="mx-auto max-w-7xl px-5 py-8 md:px-8 md:py-12">
   <div className="mb-6 flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl font-bold">{category==="all"?t.all:(ar?selected?.ar:selected?.en)??t.all}</h2><p className="mt-1 text-sm text-slate-500">{total} {t.count}</p></div>
    <label className="flex items-center gap-3 text-sm font-medium">{t.sort}<select value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}} className="rounded-xl border border-[#ded6c7] bg-white px-3 py-2.5"><option value="newest">{t.newest}</option><option value="price_asc">{t.low}</option><option value="price_desc">{t.high}</option><option value="name_asc">{t.name}</option></select></label>
   </div>
   {loading?<div className="rounded-2xl bg-white p-14 text-center">{t.loading}</div>:failed?<div role="alert" className="rounded-2xl bg-white p-14 text-center text-red-700">{t.failed}<div><button type="button" onClick={()=>setRetry(x=>x+1)} className="mt-4 rounded-full bg-[#17253a] px-5 py-2.5 font-semibold text-white">{ar?"إعادة المحاولة":"Try again"}</button></div></div>:products.length===0?<div className="rounded-2xl border border-[#e5dece] bg-white p-14 text-center"><div className="text-5xl text-[#b89545]">⌕</div><p className="mt-4 text-lg font-bold">{t.empty}</p><p className="mt-2 text-sm text-slate-500">{t.emptyHint}</p></div>:<div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
    {products.map(x=><article key={x.id} className="group overflow-hidden rounded-2xl border border-[#e7e0d3] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"><Link href={`/product/${x.id}`} className="block"><div className="flex h-64 items-center justify-center bg-[#f8f7f3] p-5">{x.imageUrl?<img src={x.imageUrl} alt={x.title} loading="lazy" className="h-full w-full object-contain transition duration-300 group-hover:scale-105"/>:<span className="text-6xl font-black text-[#b89545]">W</span>}</div><div className="p-5"><span className="text-xs font-semibold text-[#96732e]">{t.store} · {x.storeName}</span><h3 className="mt-2 min-h-12 font-bold leading-6 group-hover:text-[#96732e]">{x.title}</h3><p className="mt-2 line-clamp-2 min-h-12 text-sm leading-6 text-slate-600">{x.description??""}</p><div className="mt-4 flex items-center justify-between gap-3"><strong className="text-lg text-[#8b6828]">{x.price} {x.currency}</strong><span className="text-sm font-bold text-[#96732e]">{t.view} ↗</span></div></div></Link></article>)}
   </div>}
   {totalPages>1&&<div className="mt-8 flex items-center justify-center gap-4"><button type="button" disabled={page<=1||loading} onClick={()=>setPage(x=>Math.max(1,x-1))} className="rounded-xl border border-[#d8cdb8] bg-white px-5 py-3 text-sm font-semibold disabled:opacity-40">{t.previous}</button><span className="text-sm text-slate-600">{t.page} {page} / {totalPages}</span><button type="button" disabled={page>=totalPages||loading} onClick={()=>setPage(x=>Math.min(totalPages,x+1))} className="rounded-xl border border-[#d8cdb8] bg-white px-5 py-3 text-sm font-semibold disabled:opacity-40">{t.next}</button></div>}
   <div className="mt-10 flex flex-wrap gap-3 border-t border-[#e2d9c8] pt-6 text-sm"><Link href="/official-store" className="font-semibold text-[#96732e] underline underline-offset-4">{t.official} ↗</Link><Link href="/affiliate-store" className="font-semibold text-[#96732e] underline underline-offset-4">{t.affiliate} ↗</Link></div>
  </section>
 </main>;
}
