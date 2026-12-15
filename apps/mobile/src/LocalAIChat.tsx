import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import * as FileSystem from "expo-file-system/legacy";
import { initLlama } from "llama.rn";

const MODEL_URL = "https://huggingface.co/bartowski/Llama-3.2-1B-Instruct-GGUF/resolve/main/Llama-3.2-1B-Instruct-Q4_K_M.gguf";
const MODEL_NAME = "Llama-3.2-1B-Instruct-Q4_K_M.gguf";
const MODEL_DIR = `${FileSystem.documentDirectory}wasla-ai/`;
const MODEL_PATH = `${MODEL_DIR}${MODEL_NAME}`;
const CHAT_PATH = `${MODEL_DIR}conversation.json`;

type ChatMessage = { role: "user" | "assistant"; content: string };
type Props = { rtl: boolean };

export default function LocalAIChat({ rtl }: Props) {
  const [modelReady, setModelReady] = useState(false);
  const [modelBusy, setModelBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [draft, setDraft] = useState("");
  const [thinking, setThinking] = useState(false);
  const thinkingRef = useRef(false);
  const contextRef = useRef<Awaited<ReturnType<typeof initLlama>> | null>(null);
  const downloadRef = useRef<FileSystem.DownloadResumable | null>(null);

  useEffect(() => {
    let active = true;
    void FileSystem.readAsStringAsync(CHAT_PATH).then(raw => {
      const saved = JSON.parse(raw) as ChatMessage[];
      if (active && Array.isArray(saved)) setMessages(saved.filter(item =>
        item && (item.role === "user" || item.role === "assistant") && typeof item.content === "string"
      ).slice(-60));
    }).catch(() => undefined).finally(() => { if (active) setHistoryLoaded(true); });
    void FileSystem.getInfoAsync(MODEL_PATH).then(info => {
      if (active && info.exists && (info.size ?? 0) > 700_000_000) {
        setModelReady(true);
        setStatus(rtl ? "النموذج محفوظ على هذا الهاتف." : "Model is saved on this device.");
      }
    }).catch(() => undefined);
    return () => {
      active = false;
      void contextRef.current?.release().catch(() => undefined);
      contextRef.current = null;
      void downloadRef.current?.cancelAsync().catch(() => undefined);
    };
  }, []);

  async function downloadModel() {
    if (modelBusy) return;
    setModelBusy(true);
    setProgress(0);
    setStatus(rtl ? "جارٍ تجهيز مساحة النموذج..." : "Preparing model storage...");
    try {
      if (!FileSystem.documentDirectory) throw new Error("APP_STORAGE_UNAVAILABLE");
      await FileSystem.makeDirectoryAsync(MODEL_DIR, { intermediates: true });
      const existing = await FileSystem.getInfoAsync(MODEL_PATH);
      if (existing.exists && (existing.size ?? 0) > 700_000_000) {
        setModelReady(true);
        setStatus(rtl ? "النموذج جاهز على الجهاز." : "Model is ready on this device.");
        return;
      }
      const resumable = FileSystem.createDownloadResumable(
        MODEL_URL,
        MODEL_PATH,
        { headers: { "User-Agent": "WASLA-Mobile/1.0" } },
        event => setProgress(event.totalBytesExpectedToWrite > 0
          ? Math.min(100, Math.round(event.totalBytesWritten / event.totalBytesExpectedToWrite * 100))
          : 0),
      );
      downloadRef.current = resumable;
      const result = await resumable.downloadAsync();
      downloadRef.current = null;
      if (!result?.uri) throw new Error("MODEL_DOWNLOAD_INCOMPLETE");
      const info = await FileSystem.getInfoAsync(MODEL_PATH);
      if (!info.exists || (info.size ?? 0) < 700_000_000) throw new Error("MODEL_FILE_INVALID");
      setModelReady(true);
      setStatus(rtl ? "اكتمل تنزيل نموذج WASLA المحلي." : "WASLA local model downloaded.");
    } catch (error) {
      await FileSystem.deleteAsync(MODEL_PATH, { idempotent: true }).catch(() => undefined);
      setStatus(error instanceof Error && error.message.includes("MODEL_FILE")
        ? (rtl ? "ملف النموذج غير مكتمل. أعد التنزيل." : "Model file is incomplete. Download again.")
        : (rtl ? "تعذر التنزيل. تحقق من الاتصال والمساحة وحاول مجدداً." : "Download failed. Check connection and storage, then retry."));
    } finally {
      downloadRef.current = null;
      setModelBusy(false);
    }
  }

  async function loadModel() {
    if (contextRef.current || thinking || modelBusy) return;
    setModelBusy(true);
    setStatus(rtl ? "جارٍ تحميل النموذج في الذاكرة..." : "Loading model into memory...");
    try {
      contextRef.current = await initLlama({
        model: `file://${MODEL_PATH}`,
        n_ctx: 2048,
        n_batch: 128,
        n_threads: 4,
        n_gpu_layers: 0,
        use_mlock: false,
      });
      setStatus(rtl ? "WASLA AI يعمل محلياً على هاتفك." : "WASLA AI is running locally on your phone.");
    } catch {
      contextRef.current = null;
      setStatus(rtl ? "تعذر تشغيل النموذج. أعد تشغيل التطبيق وحاول مجدداً." : "Could not load the model. Restart the app and try again.");
    } finally {
      setModelBusy(false);
    }
  }

  async function sendMessage() {
    const prompt = draft.trim();
    const context = contextRef.current;
    if (!prompt || !context || thinking || thinkingRef.current) return;
    thinkingRef.current = true;
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: prompt }];
    setMessages([...nextMessages, { role: "assistant", content: "" }]);
    setDraft("");
    setThinking(true);
    try {
      const result = await context.completion({
        messages: [
          {
            role: "system",
            content: "You are WASLA AI, the private on-device assistant of WASLA. Be helpful, accurate, concise, and protect user privacy. You are running locally and must not claim access to live internet, WASLA databases, or external tools unless explicitly provided. Respond in the user's language. For business, legal, or financial actions, explain risks and require human approval.",
          },
          ...nextMessages.slice(-6),
        ],
        n_predict: 160,
        temperature: 0.65,
        top_p: 0.9,
      }, token => {
        setMessages(current => {
          if (!current.length) return current;
          const copy = [...current];
          const last = copy[copy.length - 1];
          copy[copy.length - 1] = { ...last, content: last.content + token.token };
          return copy;
        });
      });
      const finalMessages = [...nextMessages, {
        role: "assistant" as const,
        content: result.text || "",
      }];
      setMessages(finalMessages);
      await FileSystem.writeAsStringAsync(CHAT_PATH, JSON.stringify(finalMessages.slice(-60)), {
        encoding: FileSystem.EncodingType.UTF8,
      });
    } catch {
      setStatus(rtl ? "حدث خطأ أثناء الإجابة. جرّب رسالة أقصر." : "Generation failed. Try a shorter message.");
      const retained = nextMessages;
      setMessages(retained);
      await FileSystem.writeAsStringAsync(CHAT_PATH, JSON.stringify(retained.slice(-60)), {
        encoding: FileSystem.EncodingType.UTF8,
      }).catch(() => undefined);
    } finally {
      thinkingRef.current = false;
      setThinking(false);
    }
  }

  return (
    <View style={styles.card}>
      <View style={[styles.heading, rtl && styles.rtl]}>
        <View style={styles.mark}><Text style={styles.markText}>W</Text></View>
        <View style={styles.headingCopy}>
          <Text style={[styles.title, rtl && styles.right]}>WASLA AI</Text>
          <Text style={[styles.subtitle, rtl && styles.right]}>{rtl ? "ذكاء وصلة المحلي والخاص" : "Private on-device intelligence"}</Text>
        </View>
        <View style={styles.localBadge}><Text style={styles.localBadgeText}>{rtl ? "محلي" : "LOCAL"}</Text></View>
      </View>

      {!historyLoaded ? (
        <View style={styles.setup}><ActivityIndicator color="#D4B06A" /><Text style={styles.body}>{rtl ? "جارٍ فتح الذاكرة المحلية..." : "Loading private local memory..."}</Text></View>
      ) : !modelReady ? (
        <View style={styles.setup}>
          <Text style={[styles.body, rtl && styles.right]}>
            {rtl ? "حمّل نموذج Llama 3.2 1B إلى مساحة WASLA الخاصة. بعد التنزيل يعمل الذكاء دون اتصال بالإنترنت." : "Download the Llama 3.2 1B model into WASLA's private storage. After download, inference works offline."}
          </Text>
          <Text style={[styles.meta, rtl && styles.right]}>Llama 3.2 1B · Q4_K_M · 808 MB</Text>
          <Text style={[styles.license, rtl && styles.right]}>{rtl ? "الأوزان من Meta بصيغة GGUF بواسطة bartowski؛ تسري عليها رخصة Llama 3.2." : "Meta Llama 3.2 weights, GGUF quantized by bartowski; Llama 3.2 license applies."}</Text>
          <Pressable onPress={() => void downloadModel()} disabled={modelBusy} style={[styles.button, modelBusy && styles.disabled]}>
            {modelBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{rtl ? "تنزيل نموذج WASLA" : "Download WASLA model"}</Text>}
          </Pressable>
          {modelBusy ? (
            <>
              <View style={styles.progressTrack}><View style={[styles.progressFill, { width: `${progress}%` }]} /></View>
              <Text style={styles.meta}>{progress}%</Text>
            </>
          ) : null}
          </View>
      ) : !contextRef.current ? (
        <View style={styles.setup}>
          <Text style={[styles.body, rtl && styles.right]}>{rtl ? "النموذج محفوظ داخل التطبيق. حمّله إلى الذاكرة لبدء المحادثة." : "The model is stored inside the app. Load it into memory to start chatting."}</Text>
          <Pressable onPress={() => void loadModel()} disabled={modelBusy} style={[styles.button, modelBusy && styles.disabled]}>
            {modelBusy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>{rtl ? "تشغيل WASLA AI" : "Start WASLA AI"}</Text>}
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView style={styles.chatArea} contentContainerStyle={styles.chatContent} nestedScrollEnabled keyboardShouldPersistTaps="handled">
            {messages.length === 0 ? <Text style={[styles.empty, rtl && styles.right]}>{rtl ? "مرحباً! أنا مساعد WASLA المحلي. كيف أساعدك؟" : "Welcome. I am your local WASLA assistant. How can I help?"}</Text> : null}
            {messages.map((message, index) => (
              <View key={index} style={[styles.message, message.role === "user" ? styles.userMessage : styles.assistantMessage]}>
                <Text style={[styles.messageText, message.role === "user" && styles.userMessageText, rtl && styles.right]}>{message.content || (thinking && index === messages.length - 1 ? "…" : "")}</Text>
              </View>
            ))}
          </ScrollView>
          <View style={[styles.composer, rtl && styles.rtl]}>
            <TextInput
              value={draft}
              onChangeText={setDraft}
              editable={!thinking}
              multiline
              maxLength={2000}
              placeholder={rtl ? "اكتب رسالتك..." : "Message WASLA AI..."}
              placeholderTextColor="#8A929B"
              style={[styles.input, rtl && styles.right]}
            />
            <Pressable onPress={() => void sendMessage()} disabled={thinking || !draft.trim()} style={[styles.send, (thinking || !draft.trim()) && styles.disabled]}>
              <Text style={styles.sendText}>{thinking ? "…" : "➤"}</Text>
            </Pressable>
          </View>
        </>
      )}
      {!!status ? <Text style={[styles.status, rtl && styles.right]}>{status}</Text> : null}
      <Text style={styles.privacy}>{rtl ? "المحادثات محفوظة داخل مساحة التطبيق الخاصة، والمعالجة على الجهاز. لا تُرسل الرسائل إلى مزود خارجي." : "Chat history is stored in app-private storage and inference runs on-device. Prompts are not sent to an external AI provider."}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: 24, padding: 16, borderRadius: 20, backgroundColor: "#10243A", borderWidth: 1, borderColor: "#C7A25D", gap: 14 },
  heading: { flexDirection: "row", alignItems: "center", gap: 11 },
  rtl: { flexDirection: "row-reverse" },
  mark: { width: 42, height: 42, borderRadius: 13, backgroundColor: "#D5B16B", alignItems: "center", justifyContent: "center" },
  markText: { color: "#10243A", fontSize: 24, fontWeight: "900" },
  headingCopy: { flex: 1, gap: 3 },
  title: { color: "#FFFFFF", fontSize: 19, fontWeight: "900", letterSpacing: 1 },
  subtitle: { color: "#D7C49E", fontSize: 12 },
  localBadge: { borderWidth: 1, borderColor: "#4D9877", borderRadius: 20, paddingHorizontal: 10, paddingVertical: 5 },
  localBadgeText: { color: "#9BE0BB", fontSize: 10, fontWeight: "900" },
  setup: { gap: 12 },
  body: { color: "#F3F0E8", fontSize: 14, lineHeight: 23 },
  meta: { color: "#D7C49E", fontSize: 12, fontWeight: "700" },
  license: { color: "#9DAFBE", fontSize: 10, lineHeight: 15 },
  button: { backgroundColor: "#C7A25D", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  buttonText: { color: "#10243A", fontSize: 14, fontWeight: "900" },
  disabled: { opacity: 0.55 },
  progressTrack: { height: 7, backgroundColor: "#33475A", borderRadius: 8, overflow: "hidden" },
  progressFill: { height: 7, backgroundColor: "#D9B66F", borderRadius: 8 },
  chatArea: { maxHeight: 360 },
  chatContent: { gap: 10 },
  empty: { color: "#D8E0E8", fontSize: 14, lineHeight: 22, paddingVertical: 18 },
  message: { maxWidth: "92%", padding: 12, borderRadius: 14 },
  userMessage: { alignSelf: "flex-end", backgroundColor: "#C7A25D" },
  assistantMessage: { alignSelf: "flex-start", backgroundColor: "#263D53" },
  messageText: { color: "#FFFFFF", fontSize: 14, lineHeight: 22 },
  userMessageText: { color: "#10243A", fontWeight: "600" },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8 },
  input: { flex: 1, minHeight: 46, maxHeight: 100, borderWidth: 1, borderColor: "#617184", borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, color: "#FFFFFF", textAlignVertical: "top" },
  send: { width: 46, height: 46, borderRadius: 12, backgroundColor: "#D4B06A", alignItems: "center", justifyContent: "center" },
  sendText: { color: "#10243A", fontSize: 20, fontWeight: "900" },
  status: { color: "#E5D6B7", fontSize: 12, lineHeight: 18 },
  privacy: { color: "#9DAFBE", fontSize: 10, lineHeight: 16 },
  right: { textAlign: "right", writingDirection: "rtl" },
});
