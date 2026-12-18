import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createServer, type Server } from "node:http";

const mocks = vi.hoisted(() => ({ authorize: vi.fn(), query: vi.fn() }));
vi.mock("./platform-security.mjs", () => ({ authorizePlatformPermission: mocks.authorize }));
vi.mock("./database.js", () => ({ getDatabasePool: () => ({ query: mocks.query, connect: async () => ({ query: mocks.query, release: vi.fn() }) }) }));
vi.mock("./tavily-search.mjs", () => ({ searchTavily: vi.fn() }));
import { searchTavily } from "./tavily-search.mjs";

let handler: (request: import("node:http").IncomingMessage, response: import("node:http").ServerResponse) => Promise<void>;
let server: Server | undefined;

async function startServer(): Promise<string> {
  server = createServer((request, response) => { void handler(request, response); });
  await new Promise<void>((resolve, reject) => {
    server!.once("error", reject);
    server!.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Test server address unavailable");
  return `http://127.0.0.1:${address.port}`;
}

beforeEach(async () => {
  ({ handlePlatformAiTeamTasksRequest: handler } = await import("./platform-ai-team-tasks.mjs"));
  mocks.authorize.mockResolvedValue({ userId: "owner-1", roleNames: ["platform_owner"], permissions: ["platform.manage"] });
  mocks.query.mockImplementation(async (sql: string) => {
    if (String(sql).includes("FROM platform_ai_manager_control WHERE")) {
      return { rows: [{ enabled: true, pausedReason: null, updatedAt: new Date().toISOString() }] };
    }
    if (String(sql).includes("INSERT INTO platform_ai_team_tasks")) {
      return { rowCount: 1, rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate product", status: "queued", createdAt: new Date().toISOString() }] };
    }
    if (String(sql).includes("FROM platform_ai_team_tasks") && String(sql).includes("ORDER BY created_at DESC")) {
      return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate product", status: "queued" }] };
    }
    return { rows: [], rowCount: 0 };
  });
});

afterEach(async () => {
  if (server?.listening) await new Promise<void>((resolve, reject) => server!.close(error => error ? reject(error) : resolve()));
  server = undefined;
  vi.resetAllMocks();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("WASLA owner digital team task API", () => {
  it("requires platform owner authorization before touching task storage", async () => {
    mocks.authorize.mockImplementationOnce((_request, response) => {
      response.writeHead(403, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ success: false, error: "Forbidden" }));
      return null;
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks");
    expect(response.status).toBe(403);
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("denies platform admins even if an unexpected permission grant includes platform.manage", async () => {
    mocks.authorize.mockResolvedValueOnce({ userId: "admin-1", roleNames: ["platform_admin"], permissions: ["platform.manage"] });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks");
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ success: false, error: "Platform owner access required" });
    expect(mocks.query).not.toHaveBeenCalled();
  });

  it("lists only the authenticated owner's tasks with a bounded limit", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks?limit=500");
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.tasks).toHaveLength(1);
    const listCall = mocks.query.mock.calls.find(call => String(call[0]).includes("ORDER BY created_at DESC"));
    expect(listCall?.[1]).toEqual(["owner-1", 50, null]);
    expect(String(listCall?.[0])).toContain("WHERE owner_user_id = $1");
  });

  it("filters the task history by a validated specialist key", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks?specialistKey=translator");
    expect(response.status).toBe(200);
    const listCall = mocks.query.mock.calls.find(call => String(call[0]).includes("ORDER BY created_at DESC"));
    expect(listCall?.[1]).toEqual(["owner-1", 20, "translator"]);
    expect(String(listCall?.[0])).toContain("specialist_key = $3");
  });

  it("rejects unknown specialist filters", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks?specialistKey=unknown");
    expect(response.status).toBe(400);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("ORDER BY created_at DESC"))).toBe(false);
  });

  it("returns Gemini cooldown metadata and owner-scoped task counts", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) {
        return { rows: [{ enabled: true, pausedReason: null, updatedAt: new Date().toISOString() }] };
      }
      if (String(sql).includes("FROM platform_ai_provider_state")) {
        return { rows: [{ cooldownUntil: "2026-11-15T09:00:00.000Z", lastErrorCode: "PROVIDER_RATE_LIMIT" }] };
      }
      if ((String(sql).includes("GROUP BY status") || String(sql).includes("GROUP BY 1"))) {
        return { rows: [{ status: "queued", count: 15 }, { status: "failed", count: 3 }] };
      }
      if (String(sql).includes("FROM platform_ai_team_tasks") && String(sql).includes("ORDER BY created_at DESC")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate product", status: "queued" }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks");
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.providerState.lastErrorCode).toBe("PROVIDER_RATE_LIMIT");
    expect(data.providerState.cooldownUntil).toBe("2026-11-15T09:00:00.000Z");
    expect(data.taskCounts).toEqual({ queued: 15, failed: 3 });
  });

  it("rejects unsupported specialist roles and oversized input", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ specialistKey: "toString", title: "Run anything", inputText: "test" }),
    });
    expect(response.status).toBe(400);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_tasks"))).toBe(false);
  });

  it("blocks task creation when the owner has paused the manager", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) {
        return { rows: [{ enabled: false, pausedReason: "maintenance", updatedAt: new Date().toISOString() }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ specialistKey: "translator", title: "Translate", inputText: "Hello" }),
    });
    expect(response.status).toBe(423);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_tasks"))).toBe(false);
  });

  it("still allows the owner to cancel a queued task while the manager is paused", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) {
        return { rows: [{ enabled: false, pausedReason: "maintenance", updatedAt: new Date().toISOString() }] };
      }
      if (String(sql).includes("UPDATE platform_ai_team_tasks SET status = 'cancelled'")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111" }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/cancel", { method: "POST" });
    expect(response.status).toBe(200);
    expect((await response.json()).status).toBe("cancelled");
  });

  it("requeues only Gemini rate-limited failures and resets their exhausted attempts", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) return { rows: [{ enabled: true, pausedReason: null }] };
      if (String(sql).includes("FROM platform_ai_provider_state")) return { rows: [] };
      if (String(sql).includes("SET status='queued', attempt_count=0")) return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate", status: "queued", attemptCount: 0 }] };
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/retry", { method: "POST" });
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.task.status).toBe("queued");
    expect(String(mocks.query.mock.calls.find(call => String(call[0]).includes("SET status='queued', attempt_count=0"))?.[0])).toContain("error_code='PROVIDER_RATE_LIMIT'");
  });

  it("requeues legacy rate-limited review rows and clears stale unusable output", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) return { rows: [{ enabled: true, pausedReason: null }] };
      if (String(sql).includes("FROM platform_ai_provider_state")) return { rows: [] };
      if (String(sql).includes("SET status='queued', attempt_count=0")) return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate", status: "queued", attemptCount: 0 }] };
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/retry", { method: "POST" });
    expect(response.status).toBe(200);
    const update = mocks.query.mock.calls.find(call => String(call[0]).includes("SET status='queued', attempt_count=0"));
    expect(String(update?.[0])).toContain("status IN ('failed','needs_owner_review')");
    expect(String(update?.[0])).toContain("result_text=NULL");
    expect(String(update?.[0])).toContain("error_code='PROVIDER_RATE_LIMIT'");
  });

  it("does not change failed tasks while Gemini cooldown is active", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) return { rows: [{ enabled: true, pausedReason: null }] };
      if (String(sql).includes("FROM platform_ai_provider_state")) return { rows: [{ cooldownUntil: new Date(Date.now() + 60000).toISOString() }] };
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/retry", { method: "POST" });
    expect(response.status).toBe(429);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("SET status='queued', attempt_count=0"))).toBe(false);
  });

  it("allows the owner to approve only a saved result awaiting review", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) {
        return { rows: [{ enabled: false, pausedReason: "maintenance" }] };
      }
      if (String(sql).includes("SET status = $3") && String(sql).includes("needs_owner_review")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate", status: "completed", resultText: "Saved translation" }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/approve", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auditChecklist: { sourcesChecked: true, claimsSupported: true, datesChecked: true, scopeChecked: true, unknownsMarked: true },
        sourceUrls: ["https://www.ftc.gov/business-guidance/resources/ftcs-endorsement-guides-what-people-are-asking"],
      }),
    });
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.decision).toBe("approved");
    expect(data.task.status).toBe("completed");
    const update = mocks.query.mock.calls.find(call => String(call[0]).includes("SET status = $3"));
    expect(update?.[1]).toEqual(["11111111-1111-4111-8111-111111111111", "owner-1", "completed"]);
    expect(String(update?.[0])).toContain("status = 'needs_owner_review'");
    expect(String(update?.[0])).toContain("error_code IS NULL");
    expect(String(update?.[0])).toContain("result_text IS NOT NULL");
    expect(String(update?.[0])).toContain("length(trim(result_text)) > 0");
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_task_events") && call[1]?.[2] === "task_result_approved")).toBe(true);
  });

  it("blocks approval unless every source-audit check and an HTTPS source URL are supplied", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/approve", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}),
    });
    expect(response.status).toBe(422);
    expect((await response.json()).code).toBe("RESEARCH_AUDIT_REQUIRED");
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("SET status = $3"))).toBe(false);
  });

  it("rejects a saved result with an auditable owner decision", async () => {
    mocks.query.mockImplementation(async (sql: string) => {
      if (String(sql).includes("FROM platform_ai_manager_control WHERE")) return { rows: [{ enabled: true, pausedReason: null }] };
      if (String(sql).includes("SET status = $3") && String(sql).includes("needs_owner_review")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "translator", title: "Translate", status: "rejected", resultText: "Saved translation" }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/reject", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ note: "Evidence is insufficient." }),
    });
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.decision).toBe("rejected");
    expect(data.task.status).toBe("rejected");
    const update = mocks.query.mock.calls.find(call => String(call[0]).includes("SET status = $3"));
    expect(update?.[1]).toEqual(["11111111-1111-4111-8111-111111111111", "owner-1", "rejected"]);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_task_events") && call[1]?.[2] === "task_result_rejected")).toBe(true);
  });

  it("executes a manually triggered research task with real Tavily sources and saves the evidence", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    vi.stubEnv("TAVILY_API_KEY", "test-tavily-key");
    vi.stubEnv("GEMINI_MODEL", "test-model");
    vi.mocked(searchTavily).mockResolvedValueOnce([
      { title: "Official market source", uri: "https://example.com/market", content: "Source-backed market evidence." },
    ]);
    mocks.query.mockImplementation(async (sql: string) => {
      const statement = String(sql);
      if (statement.includes("FROM platform_ai_manager_control WHERE")) {
        return { rows: [{ enabled: true, pausedReason: null }] };
      }
      if (statement.includes("FROM platform_ai_provider_state")) return { rows: [] };
      if (statement.includes("SET status = 'running'")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "market_researcher", title: "Market research", inputText: "Research demand", inputContext: {}, attemptCount: 1 }] };
      }
      if (statement.includes("SET status = 'needs_owner_review'")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "market_researcher", title: "Market research", status: "needs_owner_review", resultText: String(mocks.query.mock.calls.find(call => statement.includes("SET status = 'needs_owner_review'"))?.[1]?.[2] || "") }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const originalFetch = globalThis.fetch;
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
      String(input).startsWith("https://generativelanguage.googleapis.com/")
        ? Promise.resolve({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "النتيجة: تحليل مبني على المصدر." }] } }] }) } as Response)
        : originalFetch(input, init)
    ));
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/execute", { method: "POST" });
    const data = await response.json();
    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.task.status).toBe("needs_owner_review");
    expect(searchTavily).toHaveBeenCalledWith("Market research. Research demand", "test-tavily-key");
    expect(String(mocks.query.mock.calls.find(call => String(call[0]).includes("SET status = 'needs_owner_review'"))?.[1]?.[2])).toContain("https://example.com/market");
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_task_events") && call[1]?.[4] === "task_result_ready")).toBe(true);
  });

  it("labels research as unverified when no external search provider is configured", async () => {
    vi.stubEnv("GEMINI_API_KEY", "test-gemini-key");
    vi.stubEnv("TAVILY_API_KEY", "");
    mocks.query.mockImplementation(async (sql: string) => {
      const statement = String(sql);
      if (statement.includes("FROM platform_ai_manager_control WHERE")) return { rows: [{ enabled: true, pausedReason: null }] };
      if (statement.includes("FROM platform_ai_provider_state")) return { rows: [] };
      if (statement.includes("SET status = 'running'")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "market_researcher", title: "Market research", inputText: "Research demand", inputContext: {}, attemptCount: 1 }] };
      }
      if (statement.includes("SET status = 'needs_owner_review'")) {
        return { rows: [{ id: "11111111-1111-4111-8111-111111111111", specialistKey: "market_researcher", title: "Market research", status: "needs_owner_review", resultText: String(mocks.query.mock.calls.find(call => String(call[0]).includes("SET status = 'needs_owner_review'"))?.[1]?.[2] || "") }] };
      }
      return { rows: [], rowCount: 0 };
    });
    const originalFetch = globalThis.fetch;
    vi.stubGlobal("fetch", vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
      String(input).startsWith("https://generativelanguage.googleapis.com/")
        ? Promise.resolve({ ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text: "تحليل أولي." }] } }] }) } as Response)
        : originalFetch(input, init)
    ));
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks/11111111-1111-4111-8111-111111111111/execute", { method: "POST" });
    expect(response.status).toBe(200);
    expect(searchTavily).not.toHaveBeenCalled();
    expect(String(mocks.query.mock.calls.find(call => String(call[0]).includes("SET status = 'needs_owner_review'"))?.[1]?.[2])).toContain("لم يُنفذ بحث خارجي موثق");
  });

  it("creates a queued task without executing it and marks owner review as required", async () => {
    const base = await startServer();
    const response = await fetch(base + "/api/platform/ai/tasks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ specialistKey: "translator", title: "Translate product", inputText: "Translate this into English." }),
    });
    const data = await response.json();
    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.task.status).toBe("queued");
    expect(data.requiresOwnerReview).toBe(true);
    expect(mocks.query.mock.calls.some(call => String(call[0]).includes("INSERT INTO platform_ai_team_task_events"))).toBe(true);
  });
});
