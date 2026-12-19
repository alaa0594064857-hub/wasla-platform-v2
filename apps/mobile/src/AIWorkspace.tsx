import React, { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, Text, TextInput, View } from "react-native";
import * as Clipboard from "expo-clipboard";
import { API_BASE_URL, WaslaApiError } from "./api";
import { authClient } from "./auth-client";

type ChatMessage = { role: "user" | "assistant"; content: string };
type AiStatus = { configured: boolean; managerEnabled: boolean; provider?: string; model?: string | null; limitations?: string[] };
type AiTask = { id: string; specialistKey: string; title: string; status: string; resultText?: string | null; errorCode?: string | null; createdAt?: string };

const specialists = [
  "market_researcher", "product_analyst", "supplier_researcher",
  "catalogue_manager", "sales_support", "logistics_analyst",
  "translator", "financial_analyst", "quality_risk_reviewer",
] as const;

export default function AIWorkspace({ rtl }: { rtl: boolean }) {
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [tasks, setTasks] = useState<AiTask[]>([]);
  const [draft, setDraft] = useState("");
  const [goal, setGoal] = useState("");
  const [busy, setBusy] = useState(false);
  const [taskBusy, setTaskBusy] = useState("");
  const [refreshBusy, setRefreshBusy] = useState(false);
  const refreshLock = useRef(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [selectedSpecialist, setSelectedSpecialist] = useState<string | null>(null);
  const [reviewInputs, setReviewInputs] = useState<Record<string, { sources: string; checks: Record<string, boolean> }>>({});

  const label = (ar: string, _en: string) => ar;
  const specialistNames: Record<string, string> = {
    market_researcher: "باحث الأسواق", product_analyst: "محلل المنتجات", supplier_researcher: "باحث الموردين",
    catalogue_manager: "مدير الكتالوج", sales_support: "دعم المبيعات", logistics_analyst: "محلل الخدمات اللوجستية",
    translator: "المترجم", financial_analyst: "المحلل المالي", quality_risk_reviewer: "مراجع الجودة والمخاطر",
  };
  const statusNames: Record<string, string> = {
    queued: "بانتظار التنفيذ", pending: "قيد الانتظار", running: "قيد التنفيذ", in_progress: "قيد التنفيذ",
    completed: "مكتملة", succeeded: "ناجحة", failed: "فشلت", cancelled: "ملغاة", needs_review: "تحتاج إلى مراجعة", needs_owner_review: "بانتظار مراجعة المالك",
  };
  const displayError = (value: unknown) => {
    const code = value instanceof Error ? value.message : String(value || "");
    const errors: Record<string, string> = {
      AUTHENTICATION_REQUIRED: "يرجى تسجيل الدخول أولاً.", NETWORK_ERROR: "تعذر الاتصال بالشبكة. حاول مرة أخرى.",
      INVALID_SERVER_RESPONSE: "وصل رد غير مفهوم من الخادم.", REQUEST_FAILED: "تعذر إكمال الطلب.",
      AI_REQUEST_FAILED: "تعذر إرسال السؤال إلى المساعد الذكي.", TASK_DISPATCH_FAILED: "تعذر إنشاء خطة المهام.",
      TASK_EXECUTION_FAILED: "تعذر تنفيذ المهمة.",
    };
    return errors[code] || "حدث خطأ. حاول مرة أخرى.";
  };
  const styles = {
    panel: { marginTop: 16, padding: 14, borderRadius: 14, backgroundColor: "#F8F6F0", borderWidth: 1, borderColor: "#E7DFD0" } as const,
    title: { color: "#14283F", fontSize: 19, fontWeight: "900" as const },
    muted: { color: "#626A72", fontSize: 12, lineHeight: 19 } as const,
    input: { borderWidth: 1, borderColor: "#D8D1C2", borderRadius: 10, padding: 11, color: "#14283F", backgroundColor: "#FFFFFF", textAlign: rtl ? "right" as const : "left" as const },
    button: { backgroundColor: "#14283F", borderRadius: 10, padding: 12, alignItems: "center" as const },
    buttonText: { color: "#FFFFFF", fontWeight: "800" as const, fontSize: 13 },
    card: { backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#ECE6D9", borderRadius: 10, padding: 11, gap: 6 } as const,
    text: { color: "#14283F", fontSize: 13, lineHeight: 20, textAlign: rtl ? "right" as const : "left" as const },
    copyButton: { alignSelf: rtl ? "flex-end" as const : "flex-start" as const, borderWidth: 1, borderColor: "#C7A45B", borderRadius: 9, paddingVertical: 8, paddingHorizontal: 12, marginTop: 5 },
    copyButtonText: { color: "#14283F", fontWeight: "800" as const, fontSize: 12 },
  };

  const request = useCallback(async (path: string, method = "GET", body?: unknown) => {
    const cookie = await authClient.getCookie();
    if (!cookie) throw new WaslaApiError("AUTHENTICATION_REQUIRED", 401);
    let response: Response;
    try {
      response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: { Accept: "application/json", Cookie: cookie, ...(body ? { "Content-Type": "application/json" } : {}) },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });
    } catch {
      throw new WaslaApiError("NETWORK_ERROR");
    }
    let payload: any;
    try { payload = await response.json(); } catch { throw new WaslaApiError("INVALID_SERVER_RESPONSE", response.status); }
    if (!response.ok || payload?.success === false) {
      throw new WaslaApiError(payload?.error || "REQUEST_FAILED", response.status);
    }
    return payload;
  }, []);

  const refresh = useCallback(async () => {
    if (refreshLock.current) return;
    refreshLock.current = true;
    setRefreshBusy(true);
    setError("");
    setNotice("");
    try {
      const [health, taskData] = await Promise.all([
        request("/api/platform/ai/assistant"),
        request(selectedSpecialist ? `/api/platform/ai/tasks?limit=50&specialistKey=${encodeURIComponent(selectedSpecialist)}` : "/api/platform/ai/tasks?limit=12"),
      ]);
      setStatus(health);
      setTasks(Array.isArray(taskData.tasks) ? taskData.tasks : []);
    } catch (cause) {
      setError("تعذر الاتصال بخدمات الذكاء الاصطناعي. تحقق من الاتصال وحاول مرة أخرى.");
    } finally {
      refreshLock.current = false;
      setRefreshBusy(false);
    }
  }, [request, selectedSpecialist]);

  useEffect(() => { void refresh(); }, [refresh]);

  // Hide legacy task cards containing English text from the Arabic mobile workspace.
  const arabicTasks = tasks.filter(task =>
    /[\u0600-\u06FF]/.test(task.title) && (!task.resultText || !/[A-Za-z]/.test(task.resultText))
  );

  async function sendMessage() {
    const content = draft.trim();
    if (!content || busy) return;
    const next = [...messages, { role: "user" as const, content }].slice(-12);
    setMessages(next);
    setDraft("");
    setBusy(true);
    setError("");
    try {
      const result = await request("/api/platform/ai/assistant", "POST", { messages: next });
      setMessages([...next, { role: "assistant", content: String(result.answer || "") }]);
    } catch (cause) {
      setError(displayError(cause));
    } finally { setBusy(false); }
  }

  async function copyText(id: string, content: string) {
    try {
      await Clipboard.setStringAsync(content);
      setCopiedId(id);
      setError("");
    } catch {
      setError("تعذر نسخ النص. حاول مرة أخرى.");
    }
  }

  async function dispatchGoal() {
    const value = goal.trim();
    if (!value || taskBusy) return;
    setTaskBusy("dispatch");
    setError("");
    setNotice("");
    try {
      const result = await request("/api/platform/ai/tasks/dispatch", "POST", { goal: value });
      setNotice(result.summary || label("تم إنشاء خطة مهام للمراجعة.", "A task plan was created for review."));
      setGoal("");
      await refresh();
    } catch (cause) {
      setError(displayError(cause));
    } finally { setTaskBusy(""); }
  }

  async function runTask(task: AiTask) {
    if (taskBusy) return;
    setTaskBusy(task.id);
    setError("");
    setNotice("");
    try {
      await request(`/api/platform/ai/tasks/${task.id}/execute`, "POST");
      setNotice(label("اكتمل التنفيذ أو تم تسجيل حالة المهمة. حدّث القائمة لرؤية النتيجة.", "Execution completed or task state was recorded. Refresh to view the result."));
      await refresh();
    } catch (cause) {
      setError(displayError(cause));
      await refresh();
    } finally { setTaskBusy(""); }
  }

  async function reviewTask(task: AiTask, decision: "approve" | "reject") {
    if (taskBusy) return;
    const review = reviewInputs[task.id] || { sources: "", checks: {} };
    const sourceUrls = review.sources.split(/\\s+/).map(value => value.trim()).filter(value => /^https:\\/\\//i.test(value));
    if (decision === "approve") {
      const required = ["sourcesChecked", "claimsSupported", "datesChecked", "scopeChecked", "unknownsMarked"];
      if (required.some(key => review.checks[key] !== true) || sourceUrls.length === 0) {
        setError("للاعتماد: أكمل نقاط التدقيق الخمس وأدخل رابط مصدر موثوق يبدأ بـ https://");
        return;
      }
    }
    setTaskBusy(task.id);
    setError("");
    setNotice("");
    try {
      await request(`/api/platform/ai/tasks/${task.id}/${decision}`, "POST", decision === "approve" ? {
        auditChecklist: review.checks,
        sourceUrls,
      } : {});
      setNotice(decision === "approve" ? "تم اعتماد النتيجة وتسجيل المراجعة." : "تم رفض النتيجة وتسجيل القرار.");
      await refresh();
    } catch (cause) {
      setError(displayError(cause));
    } finally {
      setTaskBusy("");
    }
  }

  return (
    <View style={styles.panel}>
      <Text style={[styles.title, { textAlign: rtl ? "right" : "left" }]}>{label("WASLA AI — مركز الذكاء", "WASLA AI — Intelligence Center")}</Text>
      <Text style={[styles.muted, { textAlign: rtl ? "right" : "left" }]}>
        {status ? (status.configured && status.managerEnabled
          ? label("الخادم متصل ومهيأ. الردود استشارية وتستند إلى البيانات المسموح بها فقط.", "Server connected and configured. Responses are advisory and limited to permitted data.")
          : label(`المزود مهيأ: ${status.configured ? "نعم" : "لا"} · المدير يعمل: ${status.managerEnabled ? "نعم" : "لا"}`, `Provider configured: ${status.configured ? "Yes" : "No"} · Manager enabled: ${status.managerEnabled ? "Yes" : "No"}`))
          : label("جارٍ فحص اتصال الخادم وصلاحيات المالك...", "Checking server connection and owner permissions...")}
      </Text>
      <Pressable accessibilityRole="button" accessibilityLabel={label("تحديث الحالة والمهام", "Refresh status and tasks")} onPress={() => void refresh()} disabled={refreshBusy} android_ripple={{ color: "#304761" }} style={[styles.button, { marginTop: 8, minHeight: 46, justifyContent: "center", opacity: refreshBusy ? 0.75 : 1 }]}>
        {refreshBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label("تحديث الحالة والمهام", "Refresh status & tasks")}</Text>}
      </Pressable>

      <Text style={[styles.title, { fontSize: 16, marginTop: 18, textAlign: rtl ? "right" : "left" }]}>{label("المساعد الذكي", "AI Assistant")}</Text>
      {messages.map((message, index) => (
        <View key={index} style={[styles.card, { marginTop: 7, backgroundColor: message.role === "user" ? "#F0E8D8" : "#FFFFFF" }]}>
          <Text style={styles.muted}>{message.role === "user" ? label("أنت", "You") : "WASLA AI"}</Text>
          <Text style={styles.text}>{message.content}</Text>
          {message.role === "assistant" ? (
            <Pressable accessibilityRole="button" accessibilityLabel={label("نسخ الرد", "Copy response")} onPress={() => void copyText(`message-${index}`, message.content)} style={styles.copyButton}>
              <Text style={styles.copyButtonText}>{copiedId === `message-${index}` ? label("تم النسخ ✓", "Copied ✓") : label("نسخ الرد", "Copy response")}</Text>
            </Pressable>
          ) : null}
        </View>
      ))}
      <TextInput value={draft} onChangeText={setDraft} multiline maxLength={3000} placeholder={label("اكتب سؤالك لوصلة AI...", "Ask WASLA AI...")} placeholderTextColor="#899099" style={[styles.input, { minHeight: 76, marginTop: 8, textAlignVertical: "top" }]} />
      <Pressable onPress={() => void sendMessage()} disabled={busy || !draft.trim()} style={[styles.button, { marginTop: 8, opacity: busy || !draft.trim() ? 0.55 : 1 }]}>
        {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label("إرسال إلى الذكاء الاصطناعي", "Send to AI")}</Text>}
      </Pressable>

      <Text style={[styles.title, { fontSize: 16, marginTop: 20, textAlign: rtl ? "right" : "left" }]}>{label("مكاتب الذكاء التسعة", "Nine AI Specialist Offices")}</Text>
      <Text style={[styles.muted, { textAlign: rtl ? "right" : "left" }]}>{label("اضغط على أي موظف لفتح غرفته ومهامه ونتائجه.", "Select a specialist to open their dedicated workspace.")}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 }}>
        {specialists.map((specialist, index) => (
          <Pressable key={specialist} accessibilityRole="button" accessibilityLabel={`فتح غرفة ${specialistNames[specialist]}`} onPress={async () => {
            setSelectedSpecialist(specialist);
            setError("");
            try {
              const data = await request(`/api/platform/ai/tasks?limit=50&specialistKey=${encodeURIComponent(specialist)}`);
              setTasks(Array.isArray(data.tasks) ? data.tasks : []);
            } catch (cause) {
              setError(displayError(cause));
            }
          }} style={[styles.card, { width: "48%", minHeight: 78, justifyContent: "center", borderColor: selectedSpecialist === specialist ? "#C7A45B" : "#ECE6D9", borderWidth: selectedSpecialist === specialist ? 2 : 1 }]}>
            <Text style={{ color: "#C7A45B", fontSize: 11, fontWeight: "900" }}>{`0${index + 1}`}</Text>
            <Text style={[styles.text, { fontWeight: "900" }]}>{specialistNames[specialist]}</Text>
            <Text style={styles.muted}>{label("فتح الغرفة ←", "Open office →")}</Text>
          </Pressable>
        ))}
      </View>
      {selectedSpecialist ? (
        <View style={[styles.card, { marginTop: 12, padding: 14, borderColor: "#C7A45B" }]}>
          <Pressable accessibilityRole="button" onPress={() => setSelectedSpecialist(null)} style={[styles.copyButton, { marginTop: 0, marginBottom: 6 }]}>
            <Text style={styles.copyButtonText}>{label("رجوع إلى المكاتب", "Back to offices")}</Text>
          </Pressable>
          <Text style={[styles.title, { fontSize: 17, textAlign: rtl ? "right" : "left" }]}>{specialistNames[selectedSpecialist] || "غرفة الموظف"}</Text>
          <Text style={[styles.muted, { textAlign: rtl ? "right" : "left" }]}>{label("غرفة العمل الخاصة بالموظف · المهام والنتائج وسجل التنفيذ", "Dedicated office · tasks, results and execution history")}</Text>
          {tasks.filter(task => task.specialistKey === selectedSpecialist).map(task => (
            <View key={task.id} style={[styles.card, { marginTop: 8, backgroundColor: "#F8F6F0" }]}>
              <Text style={[styles.text, { fontWeight: "900" }]}>{task.title}</Text>
              <Text style={styles.muted}>{statusNames[task.status] || task.status}</Text>
              {!!task.resultText ? <Text style={styles.text}>{task.resultText}</Text> : null}
              {!!task.errorCode ? <Text style={{ color: "#B42318", fontSize: 12 }}>{task.errorCode}</Text> : null}
              {task.status === "needs_owner_review" && !!task.resultText && !task.errorCode ? (
                <View style={{ marginTop: 8, gap: 7 }}>
                  <Text style={[styles.text, { fontWeight: "900" }]}>مراجعة المالك قبل الاعتماد</Text>
                  <Text style={styles.muted}>راجع النتيجة وأدخل رابط مصدر HTTPS واحداً على الأقل، ثم أكمل نقاط التدقيق.</Text>
                  <TextInput
                    value={reviewInputs[task.id]?.sources || ""}
                    onChangeText={value => setReviewInputs(previous => ({ ...previous, [task.id]: { sources: value, checks: previous[task.id]?.checks || {} } }))}
                    placeholder="https://example.com/source"
                    placeholderTextColor="#899099"
                    autoCapitalize="none"
                    keyboardType="url"
                    style={styles.input}
                  />
                  {([
                    ["sourcesChecked", "تحققت من المصادر الأصلية"],
                    ["claimsSupported", "كل الادعاءات مدعومة بالأدلة"],
                    ["datesChecked", "راجعت التواريخ وحداثة المعلومات"],
                    ["scopeChecked", "تأكدت من نطاق المهمة"],
                    ["unknownsMarked", "تم توضيح المعلومات المجهولة والمخاطر"],
                  ] as const).map(([key, title]) => {
                    const checked = reviewInputs[task.id]?.checks[key] === true;
                    return (
                      <Pressable key={key} onPress={() => setReviewInputs(previous => ({
                        ...previous,
                        [task.id]: {
                          sources: previous[task.id]?.sources || "",
                          checks: { ...(previous[task.id]?.checks || {}), [key]: !checked },
                        },
                      }))} style={{ flexDirection: "row", alignItems: "center", gap: 9, paddingVertical: 5 }}>
                        <Text style={{ color: checked ? "#18794E" : "#626A72", fontSize: 18, fontWeight: "900" }}>{checked ? "☑" : "□"}</Text>
                        <Text style={styles.text}>{title}</Text>
                      </Pressable>
                    );
                  })}
                  <Pressable accessibilityRole="button" onPress={() => void reviewTask(task, "approve")} disabled={!!taskBusy} style={[styles.button, { marginTop: 4, opacity: taskBusy ? 0.6 : 1 }]}>
                    {taskBusy === task.id ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>اعتماد النتيجة</Text>}
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => void reviewTask(task, "reject")} disabled={!!taskBusy} style={{ borderWidth: 1, borderColor: "#B42318", borderRadius: 10, padding: 11, alignItems: "center" }}>
                    <Text style={{ color: "#B42318", fontWeight: "800", fontSize: 13 }}>رفض النتيجة</Text>
                  </Pressable>
                </View>
              ) : null}
              {task.status === "queued" ? (
                <Pressable accessibilityRole="button" onPress={() => void runTask(task)} disabled={!!taskBusy} style={[styles.button, { marginTop: 6 }]}>
                  {taskBusy === task.id ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label("تنفيذ المهمة الآن", "Execute task now")}</Text>}
                </Pressable>
              ) : null}
            </View>
          ))}
          {!tasks.some(task => task.specialistKey === selectedSpecialist) ? <Text style={[styles.muted, { marginTop: 10, textAlign: rtl ? "right" : "left" }]}>{label("لا توجد مهام مسجلة لهذا الموظف حالياً. يمكنك إنشاء خطة مهام من المدير.", "No tasks are recorded for this specialist yet. You can create a task plan from the manager.")}</Text> : null}
        </View>
      ) : null}
      <TextInput value={goal} onChangeText={setGoal} multiline maxLength={5000} placeholder={label("اكتب هدفاً ليقسمه المدير إلى مهام...", "Describe a goal for the manager to delegate...")} placeholderTextColor="#899099" style={[styles.input, { minHeight: 70, marginTop: 8, textAlignVertical: "top" }]} />
      <Pressable onPress={() => void dispatchGoal()} disabled={taskBusy !== "" || !goal.trim()} style={[styles.button, { marginTop: 8, opacity: taskBusy || !goal.trim() ? 0.55 : 1 }]}>
        {taskBusy === "dispatch" ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label("إنشاء خطة مهام", "Create task plan")}</Text>}
      </Pressable>

      {arabicTasks.map(task => (
        <View key={task.id} style={[styles.card, { marginTop: 8 }]}>
          <Text style={[styles.text, { fontWeight: "800" }]}>{task.title}</Text>
          <Text style={styles.muted}>{specialistNames[task.specialistKey] || "مكتب الذكاء"} · {statusNames[task.status] || "الحالة غير محددة"}</Text>
          {task.resultText ? (
            <>
              <Text style={styles.text}>{task.resultText}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel={label("نسخ النتيجة كاملة", "Copy full result")} onPress={() => void copyText(`task-${task.id}`, `${task.title}\\n${specialistNames[task.specialistKey] || "مكتب الذكاء"} · ${statusNames[task.status] || "الحالة غير محددة"}\\n\\n${task.resultText || ""}`)} style={styles.copyButton}>
                <Text style={styles.copyButtonText}>{copiedId === `task-${task.id}` ? label("تم النسخ ✓", "Copied ✓") : label("نسخ النتيجة كاملة", "Copy full result")}</Text>
              </Pressable>
            </>
          ) : null}
          {task.errorCode ? <Text style={styles.muted}>{label("رمز الخطأ", "Error")}: {task.errorCode}</Text> : null}
          {task.status === "queued" ? (
            <Pressable onPress={() => void runTask(task)} disabled={!!taskBusy} style={styles.button}>
              {taskBusy === task.id ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{label("تنفيذ المهمة الآن", "Execute task now")}</Text>}
            </Pressable>
          ) : null}
        </View>
      ))}
      {!arabicTasks.length ? <Text style={[styles.muted, { marginTop: 8, textAlign: rtl ? "right" : "left" }]}>{label("لا توجد مهام عربية لعرضها حالياً.", "No Arabic tasks to display yet.")}</Text> : null}
      {!!notice ? <Text style={[styles.muted, { marginTop: 8, color: "#18794E", textAlign: rtl ? "right" : "left" }]}>{notice}</Text> : null}
      {!!error ? <Text style={{ color: "#B42318", fontSize: 12, marginTop: 8, textAlign: rtl ? "right" : "left" }}>{error}</Text> : null}
      <Text style={[styles.muted, { marginTop: 12, textAlign: rtl ? "right" : "left" }]}>
        {label("كل النتائج للمراجعة فقط. لا يوجد نشر منتجات أو تواصل مع الموردين أو شراء أو دفع تلقائي.", "All results require owner review. No product publishing, supplier contact, purchasing or automatic payments are enabled.")}
      </Text>
    </View>
  );
}
