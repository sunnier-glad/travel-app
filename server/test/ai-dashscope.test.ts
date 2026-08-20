import assert from "node:assert/strict";
import test from "node:test";

process.env.DATABASE_URL = process.env.DATABASE_URL || "mysql://test:test@localhost:3306/test";
process.env.JWT_SECRET = process.env.JWT_SECRET || "test_secret_for_ai_dashscope";
process.env.DASHSCOPE_API_KEY = "sk-test";
delete process.env.GEMINI_API_KEY;

test("generateTripPlan calls DashScope compatible chat API when configured", async () => {
  const calls: Array<{ url: string; body: any; authorization?: string }> = [];
  const originalFetch = globalThis.fetch;

  globalThis.fetch = (async (url, init) => {
    const body = JSON.parse(String(init?.body));
    calls.push({
      url: String(url),
      body,
      authorization:
        init?.headers instanceof Headers
          ? init.headers.get("authorization") ?? undefined
          : (init?.headers as Record<string, string> | undefined)?.Authorization
    });

    return new Response(
      JSON.stringify({
        choices: [
          {
            message: {
              content: JSON.stringify({
                title: "大理 3 天慢旅行",
                summary: "从郑州出发，按 2000 元预算安排大理慢旅行。",
                days: [{ title: "第 1 天", items: ["抵达大理", "入住古城附近", "晚上吃本地菜"] }],
                routeMode: "mixed",
                routeStops: [
                  { id: "stop-1", dayIndex: 0, order: 0, name: "郑州", type: "start", description: "出发" },
                  { id: "stop-2", dayIndex: 0, order: 1, name: "大理", type: "spot", description: "目的地" }
                ]
              })
            }
          }
        ]
      }),
      { status: 200, headers: { "content-type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    const { generateTripPlan } = await import("../src/services/ai.ts");
    const result = await generateTripPlan(
      {
        destination: "大理",
        fromCity: "郑州",
        budget: "2000",
        days: 3,
        people: "2",
        transport: "高铁优先",
        stay: "近景区",
        preferences: ["美食", "拍照"]
      },
      [{ id: "post-1", title: "大理两天一晚", location: "云南大理", destination: "大理" }]
    );

    assert.equal(result.usedAi, true);
    assert.equal(result.title, "大理 3 天慢旅行");
    assert.equal(result.routeMode, "mixed");
    assert.equal(result.routeStops.length, 2);
    assert.deepEqual(result.routeSegments, []);
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions");
    assert.equal(calls[0].authorization, "Bearer sk-test");
    assert.equal(calls[0].body.model, "qwen-plus");
    assert.equal(calls[0].body.messages[0].role, "user");
  } finally {
    globalThis.fetch = originalFetch;
  }
});
