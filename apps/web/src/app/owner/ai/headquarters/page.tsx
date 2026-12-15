"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "../../../../components/locale-provider";
import "./headquarters.css";

type Task = { id: string; specialistKey: string; title: string; status: string; resultText?: string | null; errorCode?: string | null; createdAt: string; updatedAt?: string; startedAt?: string | null };
type AssistantStatus = { configured: boolean; managerEnabled: boolean };
type ProviderState = { cooldownUntil?: string | null; lastErrorCode?: string | null; updatedAt?: string | null } | null;

const team = [
  ["market_researcher", "باحث الأسواق", "Market Research", "يرصد الأسواق والطلب والفرص", "Studies markets, demand and opportunities", "◉"],
  ["product_analyst", "محلل المنتجات", "Product Analysis", "يحلل المواصفات والمنتجات", "Analyzes products and specifications", "◇"],
  ["supplier_researcher", "باحث الموردين", "Supplier Research", "يقارن أدلة الموردين والعروض", "Compares supplier evidence and offers", "⌂"],
  ["catalogue_manager", "مدير الكتالوج", "Catalogue Management", "يجهز بيانات المنتجات والكتالوج", "Prepares product data and catalogue", "▣"],
  ["sales_support", "المبيعات وخدمة العملاء", "Sales & Customer Care", "يدعم المبيعات وتجربة العملاء", "Supports sales and customer experience", "✧"],
  ["logistics_analyst", "الطلبات والشحن", "Orders & Logistics", "يراجع الشحن والتنفيذ والطلبات", "Reviews shipping and fulfilment", "⇄"],
  ["translator", "أخصائي الترجمة", "Translation", "يحافظ على دقة العربية والإنجليزية", "Maintains Arabic and English accuracy", "文"],
  ["financial_analyst", "المحلل المالي", "Finance", "يحسب التكلفة والربحية", "Calculates costs and profitability", "＄"],
  ["quality_risk_reviewer", "الجودة والمخاطر", "Quality & Risk", "يراجع الجودة والمخاطر والامتثال", "Reviews quality, risk and compliance", "✓"],
] as const;

export default function AiHeadquartersPage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [tasks, setTasks] = useState<Task[]>([]);
  const [taskCounts, setTaskCounts] = useState<Record<string, number>>({});
  const [status, setStatus] = useState<AssistantStatus | null>(null);
  const [providerState, setProviderState] = useState<ProviderState>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const [tasksResponse, statusResponse] = await Promise.all([
        fetch("/api/platform/ai/tasks?limit=50", { credentials: "include", cache: "no-store" }),
        fetch("/api/platform/ai/assistant", { credentials: "include", cache: "no-store" }),
      ]);
      const [tasksData, statusData] = await Promise.all([tasksResponse.json(), statusResponse.json()]);
      if (!tasksResponse.ok || !tasksData.success) throw new Error(tasksData.error || "Unable to load tasks");
      if (!statusResponse.ok || !statusData.success) throw new Error(statusData.error || "Unable to load AI status");
      setTasks(Array.isArray(tasksData.tasks) ? tasksData.tasks : []);
      setTaskCounts(tasksData.taskCounts && typeof tasksData.taskCounts === "object" ? tasksData.taskCounts : {});
      setProviderState(tasksData.providerState || null);
      setStatus(statusData);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load AI headquarters");
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const refreshTimer = window.setInterval(() => { void load(true); }, 30000);
    return () => window.clearInterval(refreshTimer);
  }, [load]);

  const stats = useMemo(() => ({
    total: Object.values(taskCounts).reduce((sum, count) => sum + count, 0),
    active: (taskCounts.queued || 0) + (taskCounts.running || 0),
    review: taskCounts.needs_owner_review || 0,
    failed: taskCounts.failed || 0,
    completed: taskCounts.completed || 0,
    providerLimited: tasks.some(task => task.errorCode === "PROVIDER_RATE_LIMIT")
      || Boolean(providerState?.cooldownUntil && new Date(providerState.cooldownUntil).getTime() > Date.now()),
  }), [tasks, taskCounts, providerState]);

  const copy = ar ? {
    eyebrow: "WASLA · AI OPERATIONS",
    title: "غرفة عمليات الذكاء الاصطناعي",
    subtitle: "مركز قيادة واحد لمتابعة المدير العام والأقسام والمهام والتقارير.",
    owner: "العودة إلى غرفة المالك",
    refresh: "تحديث البيانات",
    loading: "جارٍ تحميل بيانات التشغيل...",
    total: "إجمالي المهام المعروضة",
    active: "قيد التنفيذ أو الانتظار",
    review: "بانتظار مراجعتك",
    failed: "مهام متعثرة",
    completed: "مهام مكتملة بنتيجة محفوظة",
    status: "حالة النظام",
    engine: "إعداد محرك الذكاء",
    manager: "حالة المدير العام",
    configured: "إعداد المزود موجود",
    missing: "إعداد المزود غير مكتمل",
    enabled: "مفعّل إدارياً",
    paused: "متوقف إدارياً",
    limitation: "ضوابط التشغيل",
    limitationText: "تعرض هذه الغرفة الأعمال المحفوظة فعلياً وحالة مراجعة المالك. المهام المنتظرة ليست إنجازات مكتملة، ولا يُسمح بالنشر أو تنفيذ الإجراءات الخارجية قبل توثيق الأدلة واعتماد المالك.",
    workspaces: "غرف الإدارة",
    workspacesText: "كل وظيفة في غرفة مستقلة، بنفس أسلوب البطاقات المستخدم في مركز المالك.",
    managerTitle: "مكتب المدير العام",
    managerDesc: "وجّه الأهداف وتابع توزيع المهام وخطة الفريق.",
    reportsTitle: "مركز التقارير",
    reportsDesc: "راجع نتائج التشغيل والإنجازات والمهام التي تحتاج متابعة.",
    meetingTitle: "قاعة الاجتماعات",
    meetingDesc: "راجع ملخص الاجتماع وخطة العمل والتحديات.",
    departments: "الأقسام والمكاتب المتخصصة",
    departmentsText: "تسعة مكاتب متخصصة، ولكل مكتب مساحة مستقلة لمراجعة مهامه.",
    open: "فتح المكتب",
    recorded: "مهمة مسجلة",
    blockedOffice: "متوقف بسبب حصة Gemini",
    noData: "لا توجد بيانات مهام معروضة حالياً.",
    error: "تعذر تحميل بيانات غرفة الذكاء الاصطناعي.",
    quotaTitle: "توقف التنفيذ بسبب حصة مزود الذكاء الاصطناعي",
    quotaText: "المهام محفوظة، لكن Gemini رفض التنفيذ بسبب استنفاد الحصة (429). لن نعرض المهام كإنجازات حتى ينتج عنها عمل محفوظ فعلياً.",
    quotaUntil: "موعد إعادة المحاولة بعد: ",
    quotaUnknown: "موعد انتهاء الانتظار غير متاح حالياً.",
    quotaAttempts: "المهام التي استنفدت محاولاتها تبقى محفوظة ولا تُعاد تلقائياً من دون مراجعة آمنة.",
    footer: "حدود الصلاحيات: لا ينشر النظام المنتجات ولا يتواصل مع الموردين ولا ينفذ المدفوعات تلقائياً. هذه الإجراءات تبقى خاضعة للمراجعة والاعتماد.",
    liveTitle: "الفريق يعمل الآن", liveSubtitle: "حالة مباشرة من المهام المسجلة في النظام، وتتحدث تلقائياً كل 30 ثانية.", liveRunning: "ينفّذ الآن", liveQueued: "في قائمة الانتظار", liveReview: "بانتظار مراجعتك", liveFailed: "يحتاج متابعة", liveDone: "آخر إنجاز محفوظ", liveEmpty: "لا توجد مهمة نشطة لهذا الموظف حالياً.", liveUpdated: "تحديث تلقائي كل 30 ثانية",
  } : {
    eyebrow: "WASLA · AI OPERATIONS",
    title: "AI Operations Headquarters",
    subtitle: "One command center for the general manager, departments, tasks and reports.",
    owner: "Back to Owner Office",
    refresh: "Refresh data",
    loading: "Loading operational data...",
    total: "Tasks displayed",
    active: "Queued or in progress",
    review: "Awaiting your review",
    failed: "Needs attention",
    completed: "Completed with saved result",
    status: "System status",
    engine: "AI engine setup",
    manager: "General manager",
    configured: "Provider configured",
    missing: "Provider setup incomplete",
    enabled: "Administratively enabled",
    paused: "Administratively paused",
    limitation: "Operating principles",
    limitationText: "This headquarters shows saved platform work and owner-review status. Queued items are not completed work. External actions and publication remain blocked until evidence and owner approval are recorded.",
    workspaces: "Management rooms",
    workspacesText: "Every function has its own room, using the same card-based approach as the Owner Center.",
    managerTitle: "General Manager Office",
    managerDesc: "Set objectives and follow task allocation and team plans.",
    reportsTitle: "Reports Center",
    reportsDesc: "Review operating results, completed work and items needing attention.",
    meetingTitle: "Meeting Room",
    meetingDesc: "Review meeting summaries, plans and team challenges.",
    departments: "Specialist departments",
    departmentsText: "Nine specialist offices, each with its own workspace for reviewing assigned tasks.",
    open: "Open office",
    recorded: "recorded tasks",
    blockedOffice: "Paused by Gemini quota",
    noData: "No task data is currently available.",
    error: "Unable to load AI headquarters data.",
    quotaTitle: "Execution paused by AI provider quota",
    quotaText: "Tasks are safely retained, but Gemini rejected execution because the quota was exhausted (429). No task will be shown as completed without a saved result.",
    quotaUntil: "Retry window begins after: ",
    quotaUnknown: "The cooldown end time is not currently available.",
    quotaAttempts: "Tasks that exhausted their attempts remain saved and are not reset automatically.",
    footer: "Permission boundary: the system does not publish products, contact suppliers or execute payments automatically. These actions remain subject to review and approval.",
    liveTitle: "Team activity now", liveSubtitle: "Live status from tasks actually recorded in WASLA, refreshed automatically every 30 seconds.", liveRunning: "Working now", liveQueued: "Queued", liveReview: "Awaiting your review", liveFailed: "Needs attention", liveDone: "Latest saved result", liveEmpty: "No active task is recorded for this specialist right now.", liveUpdated: "Auto-refresh every 30 seconds",
    liveTitle: "Team activity now", liveSubtitle: "Live status from tasks actually recorded in WASLA, refreshed automatically every 30 seconds.", liveRunning: "Working now", liveQueued: "Queued", liveReview: "Awaiting your review", liveFailed: "Needs attention", liveDone: "Latest saved result", liveEmpty: "No active task is recorded for this specialist right now.", liveUpdated: "Auto-refresh every 30 seconds",
  };

  return (
    <main dir={ar ? "rtl" : "ltr"} lang={locale} className="wasla-ai-headquarters">
      <div className="wasla-ai-shell">
        <header className="wasla-ai-header">
          <div>
            <p className="text-[10px] font-extrabold tracking-[.18em] text-[#9b783d]">WASLA / AI OPERATIONS</p>
            <h1 className="mt-1 text-xl font-extrabold sm:text-2xl">{copy.title}</h1>
            <p className="mt-1 text-xs text-slate-500">{ar ? "لوحة الأقسام والإدارة والمهام" : "Departments, management and task dashboard"}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => void load()} disabled={loading} className="rounded-xl border border-[#e5e0d5] px-4 py-2.5 text-xs font-bold hover:border-[#b18d4d] disabled:opacity-50">{loading ? copy.loading : copy.refresh} ↻</button>
            <Link href="/owner" className="rounded-xl bg-[#14243a] px-4 py-2.5 text-xs font-bold text-white no-underline hover:bg-[#29425f]">{copy.owner} ↗</Link>
          </div>
        </header>

        <section aria-labelledby="ai-general-manager" className="wasla-ai-manager">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4 sm:gap-5">
              <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl border border-[#dfc58f]/50 bg-[#dfc58f]/15 text-4xl text-[#dfc58f] sm:h-20 sm:w-20">♛</div>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold tracking-[.2em] text-[#dfc58f]">WASLA · EXECUTIVE AI</p>
                <h2 id="ai-general-manager" className="mt-1 text-xl font-extrabold sm:text-3xl">{copy.managerTitle}</h2>
                <p className="mt-2 max-w-2xl text-xs leading-6 text-slate-200 sm:text-sm">{copy.managerDesc}</p>
                <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5">{status ? (status.configured ? copy.configured : copy.missing) : "—"}</span>
                  <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5">{status ? (status.managerEnabled ? copy.enabled : copy.paused) : "—"}</span>
                </div>
              </div>
            </div>
            <Link href="/owner/ai/chat" className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl border border-[#dfc58f] bg-[#dfc58f] px-6 py-3 text-sm font-extrabold text-[#14243a] no-underline transition hover:bg-[#f0dcae]">{ar ? "الدخول إلى مكتب المدير" : "Enter Manager Office"} ↗</Link>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 border-t border-white/15 pt-5 sm:grid-cols-5">
            {[
              { label: copy.total, value: stats.total, href: "/owner/ai/reports?scope=all" },
              { label: copy.active, value: stats.active, href: "/owner/ai/reports?scope=active" },
              { label: copy.review, value: stats.review, href: "/owner/ai/reports?scope=needs_owner_review" },
              { label: copy.failed, value: stats.failed, href: "/owner/ai/reports?scope=failed" },
              { label: copy.completed, value: stats.completed, href: "/owner/ai/reports?scope=completed" },
            ].map(item => (
              <Link key={item.label} href={item.href} className="wasla-ai-stat group block rounded-xl text-inherit no-underline transition hover:border-[#dfc58f] hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#dfc58f]" aria-label={item.label}>
                <span className="block text-[11px] leading-5 text-slate-300">{item.label}</span>
                <strong className="mt-1 block text-2xl font-extrabold tabular-nums text-[#dfc58f]">{loading ? "…" : item.value}</strong>
                <span className="mt-2 block text-[10px] font-bold text-[#dfc58f]">{ar ? "عرض التفاصيل ←" : "View details →"}</span>
              </Link>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link href="/owner/ai/reports" className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white no-underline hover:bg-white/10">{copy.reportsTitle} ↗</Link>
            <Link href="/owner/ai/meeting" className="rounded-lg border border-white/20 px-4 py-2 text-xs font-bold text-white no-underline hover:bg-white/10">{copy.meetingTitle} ↗</Link>
          </div>
        </section>

        <section className="wasla-ai-workspaces" aria-labelledby="ai-workspaces-heading">
          <div className="wasla-ai-workspaces-heading">
            <div>
              <p>WASLA · COMMAND ROOMS</p>
              <h2 id="ai-workspaces-heading">{copy.workspaces}</h2>
              <span>{copy.workspacesText}</span>
            </div>
          </div>
          <div className="wasla-ai-workspaces-grid">
            <Link href="/owner/ai/chat" className="wasla-ai-workspace-card">
              <span className="wasla-ai-workspace-icon">♛</span>
              <div><h3>{copy.managerTitle}</h3><p>{copy.managerDesc}</p></div>
              <strong>{copy.open} ↗</strong>
            </Link>
            <Link href="/owner/ai/reports" className="wasla-ai-workspace-card">
              <span className="wasla-ai-workspace-icon">▤</span>
              <div><h3>{copy.reportsTitle}</h3><p>{copy.reportsDesc}</p></div>
              <strong>{copy.open} ↗</strong>
            </Link>
            <Link href="/owner/ai/meeting" className="wasla-ai-workspace-card">
              <span className="wasla-ai-workspace-icon">◎</span>
              <div><h3>{copy.meetingTitle}</h3><p>{copy.meetingDesc}</p></div>
              <strong>{copy.open} ↗</strong>
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-sm sm:p-5" aria-labelledby="ai-live-activity">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <p className="text-[10px] font-extrabold tracking-[.18em] text-[#9b783d]">LIVE TEAM ACTIVITY</p>
              <h2 id="ai-live-activity" className="mt-1 text-lg font-extrabold">{copy.liveTitle}</h2>
              <p className="mt-1 text-xs leading-5 text-slate-500">{copy.liveSubtitle}</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e0d5] bg-[#f7f4ed] px-3 py-2 text-[10px] font-bold text-slate-600"><span className="h-2 w-2 rounded-full bg-emerald-500" />{copy.liveUpdated}</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {team.map(([key, arName, enName, arDesc, enDesc, icon]) => {
              const officeTasks = tasks.filter(task => task.specialistKey === key);
              const current = officeTasks.find(task => task.status === "running")
                || officeTasks.find(task => task.status === "queued")
                || officeTasks.find(task => task.status === "needs_owner_review")
                || officeTasks.find(task => task.status === "failed")
                || officeTasks[0];
              const label = !current ? copy.liveEmpty
                : current.status === "running" ? copy.liveRunning
                : current.status === "queued" ? copy.liveQueued
                : current.status === "needs_owner_review" ? copy.liveReview
                : current.status === "failed" ? copy.liveFailed
                : current.status === "completed" ? copy.liveDone
                : current.status;
              const tone = current?.status === "running" ? "bg-emerald-50 text-emerald-800"
                : current?.status === "queued" ? "bg-blue-50 text-blue-800"
                : current?.status === "needs_owner_review" ? "bg-amber-50 text-amber-800"
                : current?.status === "failed" ? "bg-rose-50 text-rose-800"
                : "bg-slate-100 text-slate-600";
              return <Link key={key} href={"/owner/ai/office/" + key} className="rounded-xl border border-[#eee9df] bg-[#fffefa] p-3 no-underline transition hover:border-[#c9aa70] hover:shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold text-[#14243a]">{ar ? arName : enName}</span>
                  <span className={"rounded-full px-2.5 py-1 text-[10px] font-bold " + tone}>{label}</span>
                </div>
                {current ? <><p className="mt-2 line-clamp-2 text-xs font-semibold leading-5 text-slate-700">{current.title}</p><p className="mt-2 text-[10px] text-slate-400">{current.updatedAt ? new Date(current.updatedAt).toLocaleString(ar ? "ar" : "en", { dateStyle: "medium", timeStyle: "short" }) : ""}</p></>
                  : <p className="mt-2 text-xs leading-5 text-slate-400">{copy.liveEmpty}</p>}
              </Link>;
            })}
          </div>
        </section>

        <section className="wasla-ai-departments" aria-labelledby="ai-team-heading">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div><p className="text-[10px] font-extrabold tracking-[.18em] text-[#9b783d]">AI TEAM · REPORTING TO GENERAL MANAGER</p><h2 id="ai-team-heading" className="mt-1 text-lg font-extrabold">{copy.departments}</h2><p className="mt-1 text-xs text-slate-500">{copy.departmentsText}</p></div>
            <span className="rounded-full border border-[#e5e0d5] bg-white px-3 py-1.5 text-xs font-bold text-[#9b783d]">{ar ? "9 موظفين متخصصين" : "9 specialist employees"}</span>
          </div>
          <div className="wasla-ai-team-grid">
            {team.map(([key, arName, enName, arDesc, enDesc, icon], index) => {
              const officeTasks = tasks.filter(task => task.specialistKey === key);
              const count = officeTasks.length;
              const quotaBlocked = officeTasks.some(task => task.errorCode === "PROVIDER_RATE_LIMIT");
              return <Link key={key} href={"/owner/ai/office/" + key} className="wasla-ai-team-card">
                <div className="flex items-center justify-between gap-2">
                  <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#f4efe2] text-xl text-[#9b783d]">{icon}</span>
                  <span className="rounded-full bg-[#f7f4ed] px-2.5 py-1 text-[10px] font-bold text-slate-500">{ar ? "موظف" : "SPECIALIST"} {index + 1}</span>
                </div>
                <h3 className="mt-3 text-sm font-extrabold leading-6">{ar ? arName : enName}</h3>
                <p className="mt-1 text-[11px] leading-5 text-slate-500">{ar ? arDesc : enDesc}</p>
                <div className="mt-auto flex items-center justify-between border-t border-[#f0ede6] pt-3">
                  <span className="text-[11px] font-semibold text-[#9b783d]">{copy.open} ↗</span>
                  <span className={"text-[10px] font-semibold " + (quotaBlocked ? "text-amber-700" : "text-slate-500")}>{loading ? "…" : quotaBlocked ? copy.blockedOffice : count + " " + copy.recorded}</span>
                </div>
              </Link>;
            })}
          </div>
        </section>

        {stats.providerLimited ? <section role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950"><div className="flex items-start gap-3"><span className="text-xl">!</span><div><h2 className="text-sm font-extrabold">{copy.quotaTitle}</h2><p className="mt-1 text-xs leading-6">{copy.quotaText}</p><p className="mt-2 text-xs font-bold">{providerState?.cooldownUntil ? copy.quotaUntil + new Date(providerState.cooldownUntil).toLocaleString(ar ? "ar" : "en", { dateStyle: "medium", timeStyle: "short" }) : copy.quotaUnknown}</p><p className="mt-1 text-xs leading-6">{copy.quotaAttempts}</p></div></div></section> : null}

        <section className="wasla-ai-status">
          <div className="wasla-ai-info-card">
            <div className="flex items-center gap-2"><span className="text-lg text-[#9b783d]">◈</span><h2 className="text-sm font-extrabold">{copy.status}</h2></div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-[#f7f4ed] p-3"><span className="text-[11px] text-slate-500">{copy.engine}</span><strong className="mt-1 block text-xs">{status ? (status.configured ? copy.configured : copy.missing) : "—"}</strong></div>
              <div className="rounded-xl bg-[#f7f4ed] p-3"><span className="text-[11px] text-slate-500">{copy.manager}</span><strong className="mt-1 block text-xs">{status ? (status.managerEnabled ? copy.enabled : copy.paused) : "—"}</strong></div>
            </div>
          </div>
          <div className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-sm">
            <h2 className="text-sm font-extrabold">{copy.limitation}</h2>
            <p className="mt-2 text-xs leading-6 text-slate-600">{copy.limitationText}</p>
          </div>
        </section>
        {error ? <section role="alert" className="rounded-2xl border border-rose-200 bg-white p-4 text-sm text-rose-800"><strong>{copy.error}</strong><p className="mt-1 break-words text-xs">{error}</p><button onClick={() => void load()} className="mt-3 rounded-lg border border-rose-200 px-3 py-2 font-semibold">{copy.refresh}</button></section> : null}
      </div>
    </main>
  );
}