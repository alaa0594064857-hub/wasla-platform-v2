"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useLocale } from "../../../../components/locale-provider";
import { GroundedResearchResult } from "../../../../components/grounded-research-result";

type Task = { id: string; specialistKey: string; title: string; status: string; resultText?: string | null; errorCode?: string | null; attemptCount?: number; createdAt: string };

// Results created before this policy deployment were not generated under the stricter
// source/date instructions. They remain available, but must not be treated as audited.
const EVIDENCE_POLICY_START = Date.parse("2026-12-01T17:16:04Z");

const FAILURE_LABELS: Record<string, { ar: string; en: string }> = {
  NO_SEARCH_RESULTS: { ar: "لم يعثر البحث على مصادر صالحة للاستخدام.", en: "Search returned no usable sources." },
  NO_GROUNDED_SOURCES: { ar: "لم تُرجع خدمة البحث مصادر يمكن توثيقها.", en: "The search provider returned no verifiable sources." },
  PROVIDER_RATE_LIMIT: { ar: "وصل مزود الذكاء الاصطناعي إلى حد الطلبات؛ المهمة تنتظر إعادة المحاولة.", en: "The AI provider rate limit was reached; the task is awaiting retry." },
  AI_PROVIDER_NOT_CONFIGURED: { ar: "مفتاح مزود الذكاء الاصطناعي غير مضبوط على الخادم.", en: "The AI provider is not configured on the server." },
  PROVIDER_REQUEST_FAILED: { ar: "فشل طلب مزود الذكاء الاصطناعي.", en: "The AI provider request failed." },
  SEARCH_PROVIDER_RATE_LIMIT: { ar: "وصل البحث إلى حد الطلبات؛ ستتم إعادة المحاولة لاحقاً.", en: "The search provider rate limit was reached; retry is scheduled." },
  SEARCH_PROVIDER_FAILED: { ar: "تعذر إكمال البحث عبر مزود البحث.", en: "The search provider could not complete the search." },
  EXECUTION_FAILED: { ar: "تعذر تنفيذ المهمة بسبب خطأ داخلي.", en: "The task failed because of an internal execution error." },
};

export default function AiReportsPage() {
  const { locale } = useLocale();
  const ar = locale === "ar";
  const [scope, setScope] = useState("week");
  useEffect(() => {
    const selected = new URLSearchParams(window.location.search).get("scope") || "week";
    setScope(selected);
  }, []);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    fetch("/api/platform/ai/tasks?limit=50", { credentials: "include", cache: "no-store" })
      .then(async response => { const data = await response.json(); if (!response.ok || !data.success) throw new Error(data.error || "tasks"); return data.tasks || []; })
      .then(data => { if (active) setTasks(data); })
      .catch(cause => { if (active) setError(cause instanceof Error ? cause.message : "Unable to load report"); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const week = useMemo(
    () => tasks.filter(task => {
      const createdAt = Date.parse(task.createdAt);
      const age = Date.now() - createdAt;
      return Number.isFinite(createdAt) && age >= 0 && age <= 7 * 86400000;
    }),
    [tasks],
  );
  const visibleTasks = useMemo(() => {
    switch (scope) {
      case "all": return tasks;
      case "active": return tasks.filter(task => ["queued", "running"].includes(task.status));
      case "needs_owner_review": return tasks.filter(task => task.status === "needs_owner_review");
      case "failed": return tasks.filter(task => task.status === "failed");
      case "completed": return tasks.filter(task => task.status === "completed");
      default: return week;
    }
  }, [scope, tasks, week]);
  const scopeTitle = ({
    all: ar ? "كل المهام المسجلة" : "All recorded tasks",
    active: ar ? "المهام قيد الانتظار أو التنفيذ" : "Queued or in-progress tasks",
    needs_owner_review: ar ? "المهام بانتظار مراجعة المالك" : "Tasks awaiting owner review",
    failed: ar ? "المهام المتعثرة" : "Failed tasks",
    completed: ar ? "المهام المكتملة" : "Completed tasks",
    week: ar ? "نشاط آخر سبعة أيام" : "Last Seven Days",
  } as Record<string, string>)[scope] || (ar ? "نشاط آخر سبعة أيام" : "Last Seven Days");
  const savedResults = week.filter(task => ["needs_owner_review", "completed"].includes(task.status) && !task.errorCode && Boolean(task.resultText?.trim()));
  const exportReviewPack = () => {
    const reviewPack = {
      exportedAt: new Date().toISOString(),
      evidencePolicyStart: new Date(EVIDENCE_POLICY_START).toISOString(),
      note: "Owner-only local export. Legacy results require source audit; export does not approve or publish any research.",
      results: savedResults.map(task => ({
        id: task.id,
        specialistKey: task.specialistKey,
        title: task.title,
        status: task.status,
        createdAt: task.createdAt,
        attemptCount: task.attemptCount ?? 0,
        sourceAuditRequired: Date.parse(task.createdAt) < EVIDENCE_POLICY_START,
        resultText: task.resultText,
      })),
    };
    const blob = new Blob([JSON.stringify(reviewPack, null, 2)], { type: "application/json;charset=utf-8" });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = `wasla-ai-research-review-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  };
  const legacyResults = savedResults.filter(task => Date.parse(task.createdAt) < EVIDENCE_POLICY_START);
  const cards = [
    [ar ? "مهام هذا الأسبوع" : "Tasks this week", week.length],
    [ar ? "نتائج فعلية محفوظة للمراجعة" : "Saved results for review", savedResults.length],
    [ar ? "بانتظار مراجعتك" : "Awaiting your review", week.filter(task => task.status === "needs_owner_review" && !task.errorCode && Boolean(task.resultText?.trim())).length],
    [ar ? "تحتاج تدقيق المصادر" : "Need source audit", legacyResults.length],
    [ar ? "في قائمة الانتظار أو متعثرة" : "Queued or blocked", week.filter(task => ["queued", "failed"].includes(task.status) || Boolean(task.errorCode)).length],
  ] as const;
  return <main dir={ar ? "rtl" : "ltr"} lang={locale} className="min-h-screen bg-[#f7f4ed] px-4 py-6 text-[#14243a] sm:px-7">
    <div className="mx-auto max-w-[1440px] space-y-5">
      <header className="rounded-3xl bg-[#14243a] p-6 text-white sm:p-8">
        <p className="text-[10px] font-extrabold tracking-[.2em] text-[#dfc58f]">WASLA · WEEKLY TEAM SUMMARY</p>
        <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">{ar ? "ملخص الفريق الأسبوعي" : "Weekly Team Summary"}</h1>
        <p className="mt-2 text-sm leading-7 text-slate-300">{ar ? "ملخص عند فتح الصفحة، يعرض مهام ونتائج آخر سبعة أيام فقط. لا يرسل تقارير يومية أو إشعارات تلقائية." : "An on-demand summary of tasks and saved results from the last seven days. No daily reports or automatic notifications are sent."}</p>
        <div className="mt-4 flex justify-end"><button type="button" onClick={exportReviewPack} disabled={loading || savedResults.length === 0} className="rounded-xl border border-[#dfc58f]/50 bg-[#dfc58f] px-4 py-3 text-sm font-extrabold text-[#14243a] transition hover:bg-[#ead8ae] disabled:cursor-not-allowed disabled:opacity-50">{ar ? `تصدير نتائج المراجعة (${savedResults.length})` : `Export review results (${savedResults.length})`}</button></div>
      </header>
      {error ? <section role="alert" className="rounded-2xl border border-rose-200 bg-white p-4 text-sm text-rose-800">{ar ? "تعذر تحميل الملخص: " : "Unable to load the summary: "}{error}</section> : null}
      <section className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {cards.map(([label, value]) => <div key={label} className="rounded-2xl border border-[#e5e0d5] bg-white p-4 shadow-[0_4px_16px_#17243707]"><p className="text-xs leading-5 text-slate-500">{label}</p><strong className="mt-2 block text-3xl font-extrabold tabular-nums">{loading ? "…" : value}</strong></div>)}
      </section>
      <section className="rounded-2xl border border-[#e5e0d5] bg-white p-5 shadow-[0_4px_16px_#17243707] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[10px] font-extrabold tracking-[.18em] text-[#9b783d]">WASLA · TASK REGISTER</p><h2 className="mt-1 text-xl font-extrabold">{scopeTitle}</h2></div><div className="flex items-center gap-2"><span className="rounded-full bg-[#f4efe2] px-3 py-1.5 text-xs font-bold text-[#805f2e]">{visibleTasks.length} {ar ? "مهمة" : "tasks"}</span><Link href="/owner/ai/reports" className="text-xs font-bold text-[#9b783d] underline">{ar ? "عرض الأسبوع" : "Weekly view"}</Link></div></div>
        {!loading && !visibleTasks.length ? <p className="mt-4 rounded-xl border border-dashed border-[#d9d2c5] p-5 text-sm text-slate-500">{ar ? "لا توجد مهام ضمن هذا التصنيف." : "No tasks in this category."}</p> : <ul className="mt-4 space-y-3">{visibleTasks.map(task => {
          const needsSourceAudit = ["needs_owner_review", "completed"].includes(task.status) && !task.errorCode && Boolean(task.resultText?.trim()) && Date.parse(task.createdAt) < EVIDENCE_POLICY_START;
          return <li key={task.id} className="rounded-xl border border-[#eee9df] bg-[#fcfbf8] p-4"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-bold">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.specialistKey} · {task.status} · {ar ? "المحاولات" : "Attempts"}: {task.attemptCount ?? 0}</p></div><time className="text-xs text-slate-500">{new Date(task.createdAt).toLocaleString(locale)}</time></div>{needsSourceAudit ? <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{ar ? "يحتاج تدقيق المصادر والتواريخ: أُنشئت هذه النتيجة قبل تطبيق معيار التوثيق الجديد. لا تعتمدها تجارياً قبل مراجعة الروابط والمعلومات الأساسية." : "Source and date audit required: this result predates the stricter evidence policy. Do not rely on it for commercial decisions until its links and material claims are checked."}</p> : null}{task.status === "failed" || task.errorCode ? <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{task.errorCode && FAILURE_LABELS[task.errorCode] ? (ar ? FAILURE_LABELS[task.errorCode].ar : FAILURE_LABELS[task.errorCode].en) : (ar ? "هذه المهمة لم تُسجل كنتيجة مكتملة." : "This task has not been recorded as a completed result.")} {task.errorCode ? <span className="text-xs opacity-75">({task.errorCode})</span> : null}</p> : null}{task.resultText && task.status !== "failed" && !task.errorCode ? <div className="mt-3"><GroundedResearchResult value={task.resultText}/></div> : null}</li>;
        })}</ul>}
      </section>
      <section className="rounded-2xl border border-[#e5e0d5] bg-white p-4 text-xs leading-6 text-slate-600">{ar ? "هذا ملخص أسبوعي عند فتح الصفحة، وليس متابعة يومية أو إشعاراً تلقائياً. تبقى النتائج البحثية خاصة وبانتظار مراجعة مالك المنصة. معيار المصادر الجديد ينطبق على المهام التي تُنشأ بعد نشره؛ ولا يعيد توثيق النتائج القديمة تلقائياً." : "This is a weekly on-demand summary, not daily tracking or an automatic notification. Research results remain private and require platform-owner review. The stricter source policy applies to newly created tasks; it does not retroactively verify older results."}</section>
    </div>
  </main>;
}
