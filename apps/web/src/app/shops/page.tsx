"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useLocale } from "../../components/locale-provider";
import WorkspaceHeader from "../../components/workspace-header";

type Account = { id: string; display_name: string; legal_name: string; role: string; status: string; verification_status: string | null };
type Store = {
  id: string; account_id: string; name: string; slug: string; status: string;
  account_name: string; account_role: string; store_role: string | null;
  account_status: string; verification_status: string | null;
};

const copy = {
  ar: {
    title: "متاجري الخاصة", subtitle: "أنشئ متجرك الشخصي أو اربطه بحساب تجاري تملكه. متجر واحد لكل مستخدم.",
    home: "الرئيسية", business: "إدارة الأعمال", create: "إنشاء متجر جديد", storeName: "اسم المتجر",
    account: "نوع المتجر والحساب المالك", choose: "متجر شخصي — لا يحتاج حساباً تجارياً", submit: "إنشاء المتجر", creating: "جارٍ الإنشاء...",
    empty: "لا تملك متاجر حتى الآن. ابدأ بإنشاء متجرك الأول.", loading: "جارٍ تحميل متاجرك...",
    noAccounts: "يمكنك إنشاء متجر شخصي مباشرة، أو اختيار أحد حساباتك التجارية.",
    retry: "إعادة المحاولة", error: "تعذر إكمال الطلب. تحقق من تسجيل الدخول وصلاحيات الحساب.",
    active: "نشط", suspended: "موقوف", slug: "رابط المتجر", owner: "حساب النشاط",
    success: "تم إنشاء المتجر بنجاح.", intro: "مساحة عمل التاجر", viewPublic: "معاينة المتجر العام",
    publicUnavailable: "المتجر خاص حتى يكتمل التحقق من الحساب وصاحب المتجر.", verified: "موثّق", unverified: "غير موثّق",
  },
  en: {
    title: "My private shops", subtitle: "Create a personal shop or connect one to a business account you own. One shop per user.",
    home: "Home", business: "Business management", create: "Create a new shop", storeName: "Shop name",
    account: "Shop type and owning account", choose: "Personal shop — no business account required", submit: "Create shop", creating: "Creating...",
    empty: "You do not have any shops yet. Create your first shop to get started.", loading: "Loading your shops...",
    noAccounts: "You can create a personal shop directly or choose one of your business accounts.",
    retry: "Try again", error: "Could not complete the request. Check your sign-in and account permissions.",
    active: "Active", suspended: "Suspended", slug: "Shop address", owner: "Business account",
    success: "Your shop was created successfully.", intro: "Seller workspace", viewPublic: "View public shop",
    publicUnavailable: "This shop stays private until the account and store owner are verified.", verified: "Verified", unverified: "Unverified",
  },
};

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options, credentials: "include",
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  let data: Record<string, unknown>;
  try {
    data = await response.json() as Record<string, unknown>;
  } catch {
    throw new Error(`${path}: server returned a non-JSON response (HTTP ${response.status})`);
  }
  if (!response.ok || data.success !== true) {
    const detail = typeof data.error === "string" ? data.error : "Request failed";
    throw new Error(`${path}: HTTP ${response.status} — ${detail}`);
  }
  return data as T;
}

export default function ShopsPage() {
  const { locale } = useLocale();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [stores, setStores] = useState<Store[]>([]);
  const [accountId, setAccountId] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const t = copy[locale];
  const dir = locale === "ar" ? "rtl" : "ltr";

  const load = useCallback(async (signal?: AbortSignal) => {
    setLoading(true); setError("");
    try {
      const [accountData, storeData] = await Promise.all([
        request<{ accounts: Account[] }>("/api/accounts", { signal }),
        request<{ stores: Store[] }>("/api/stores", { signal }),
      ]);
      if (signal?.aborted) return;
      setAccounts(accountData.accounts);
      setStores(storeData.stores);
      setAccountId(current => current && accountData.accounts.some(a => a.id === current)
        ? current : "");
    } catch (cause) {
      if (signal?.aborted || (cause instanceof Error && cause.name === "AbortError")) return;
      setError(cause instanceof Error ? cause.message : t.error);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [t.error]);

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function createStore(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setCreating(true); setError(""); setMessage("");
    try {
      await request("/api/stores", {
        method: "POST", body: JSON.stringify({ accountId, name: name.trim() }),
      });
      setName(""); setMessage(t.success); await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t.error);
    } finally { setCreating(false); }
  }

  return (
    <main className="shops-page" lang={locale} dir={dir}>
      <WorkspaceHeader section="shops" />
      <header className="shops-header" style={{ display: "none" }}>
        <Link href="/" className="shops-brand"><span className="shops-mark">W</span><span>WASLA <small>وصلة</small></span></Link>
        <nav><Link href="/">{t.home}</Link><Link href="/business">{t.business}</Link></nav>
        
      </header>

      <section className="shops-main">
        <div className="shops-heading">
          <div><span className="shops-eyebrow">{t.intro}</span><h1>{t.title}</h1><p>{t.subtitle}</p></div>
          <div className="shops-heading-icon" aria-hidden="true">W</div>
        </div>

        {error && <div className="shops-alert" role="alert">{error} <button type="button" onClick={() => void load()}>{t.retry}</button></div>}
        {message && <div className="shops-success" role="status">{message}</div>}

        <div className="shops-layout">
          <section className="shops-list-section">
            <div className="shops-section-title"><div><span>{locale === "ar" ? "01 / عالم المتاجر" : "01 / WASLA SHOPS"}</span><h2>{t.title}</h2></div><b>{stores.length}</b></div>
            {loading ? <div className="shops-empty">{t.loading}</div> : stores.length === 0 ? (
              <div className="shops-empty"><span className="shops-empty-mark">W</span><p>{t.empty}</p></div>
            ) : (
              <div className="shops-grid">
                {stores.map(store => (
                  <article className="shops-card" key={store.id}>
                    <div className="shops-card-top"><span className="shops-card-mark">W</span><span className={`shops-status ${store.status === "active" ? "is-active" : ""}`}>{store.status === "active" ? t.active : t.suspended}</span></div>
                    <h3><Link href={`/shops/${encodeURIComponent(store.slug)}`}>{store.name}</Link></h3><p>{t.owner}: {store.account_name}</p>
                    <div className="shops-slug"><small>{t.slug}</small><strong dir="ltr">/store/{store.slug}</strong></div>{store.account_status === "active" && store.verification_status === "verified" ? <Link href={`/store/${encodeURIComponent(store.slug)}`} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-lg border border-[#b89545] px-3 py-2 text-xs font-bold text-[#92713a] hover:bg-[#f7f4ec]">{t.viewPublic} ↗</Link> : <p className="shops-note" role="status">{t.publicUnavailable}</p>}
                  </article>
                ))}
              </div>
            )}
          </section>

          {!loading && !stores.some(store => store.store_role === "store_owner") && (
            <aside className="shops-create-card">
              <span className="shops-eyebrow">{locale === "ar" ? "02 / ابدأ رحلتك" : "02 / GET STARTED"}</span><h2>{t.create}</h2>
              <form onSubmit={createStore}>
                <label>{t.storeName}<input value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={120} required placeholder={locale === "ar" ? "مثال: متجر الأناقة" : "e.g. Elegance Store"} /></label>
                <label>{t.account}<select value={accountId} onChange={e => setAccountId(e.target.value)}>
                  <option value="">{t.choose}</option>
                  {accounts.map(account => <option key={account.id} value={account.id}>{account.display_name}{account.status !== "active" || account.verification_status !== "verified" ? ` · ${t.unverified}` : ` · ${t.verified}`}</option>)}
                </select></label>
                <p className="shops-note">{t.noAccounts}</p>
                <button type="submit" disabled={creating || name.trim().length < 2}>{creating ? t.creating : t.submit}<span>↗</span></button>
              </form>
            </aside>
          )}
          {!loading && stores.some(store => store.store_role === "store_owner") && <p className="shops-note" role="status">{locale === "ar" ? "لديك متجر بالفعل. يسمح لكل مستخدم بامتلاك متجر واحد فقط." : "You already own a shop. Each user may own one shop only."}</p>}
        </div>
        <footer className="shops-footer">{locale === "ar" ? "وصلة · منصة عالمية للتجارة والأعمال" : "WASLA · A global platform for commerce and business"}</footer>
      </section>
    </main>
  );
}
