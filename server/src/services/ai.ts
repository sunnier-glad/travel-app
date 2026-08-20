import { config } from "../config.js";

export interface PolishResult {
  polishedText: string;
  message: string;
}

export interface TripPlanInput {
  destination: string;
  fromCity: string;
  budget: string;
  days: number;
  people: string;
  transport: string;
  stay: string;
  preferences: string[];
}

export interface TripPlanReference {
  id: string;
  title: string;
  location: string;
  destination: string;
}

export interface TripPlanResult {
  title: string;
  summary: string;
  days: Array<{ title: string; items: string[] }>;
  references: TripPlanReference[];
  message: string;
  usedAi: boolean;
}

export interface TripPlanChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TripPlanAdjustInput extends TripPlanInput {
  instruction: string;
  currentPlan: Pick<TripPlanResult, "title" | "summary" | "days" | "references">;
  history: TripPlanChatMessage[];
}

const DASHSCOPE_CHAT_COMPLETIONS_URL = "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions";

async function generateDashScopeText(prompt: string): Promise<string | null> {
  if (!config.DASHSCOPE_API_KEY) return null;

  const response = await fetch(DASHSCOPE_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.DASHSCOPE_API_KEY}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model: config.DASHSCOPE_MODEL,
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7
    })
  });

  if (!response.ok) {
    throw new Error(`DashScope request failed: ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  return data.choices?.[0]?.message?.content?.trim() || null;
}

async function generateGeminiText(prompt: string): Promise<string | null> {
  if (!config.GEMINI_API_KEY) return null;

  const { GoogleGenAI } = await import("@google/genai");
  const client = new GoogleGenAI({ apiKey: config.GEMINI_API_KEY });
  const response = await client.models.generateContent({
    model: "gemini-2.5-flash",
    contents: prompt
  });
  return response.text?.trim() || null;
}

async function generateAiText(prompt: string): Promise<string | null> {
  if (config.DASHSCOPE_API_KEY) {
    return generateDashScopeText(prompt);
  }
  return generateGeminiText(prompt);
}

function hasAiConfig() {
  return Boolean(config.DASHSCOPE_API_KEY || config.GEMINI_API_KEY);
}

export async function polishTravelNote(content: string): Promise<PolishResult> {
  if (!hasAiConfig()) {
    return {
      polishedText: content,
      message: "当前未配置 AI 服务，已保留原文。"
    };
  }

  try {
    const polishedText = await generateAiText(`请润色下面这篇中文旅行笔记，保留原意、地点和个人语气，只输出润色后的正文：\n\n${content}`);

    return {
      polishedText: polishedText || content,
      message: polishedText ? "AI 润色完成。" : "AI 暂时没有返回有效内容，已保留原文。"
    };
  } catch {
    return {
      polishedText: content,
      message: "AI 服务暂时不可用，已保留原文。"
    };
  }
}

function fallbackTripPlan(input: TripPlanInput, references: TripPlanReference[], message = "AI 服务暂时不可用，已生成本地参考方案。"): TripPlanResult {
  const totalDays = Math.max(1, Math.min(10, input.days || 3));
  const mainReference = references[0];
  const preferenceText = input.preferences.length ? input.preferences.join("、") : "轻松游玩";

  return {
    title: `${input.destination}${totalDays}天旅行流程`,
    summary: `从${input.fromCity || "出发城市"}出发，按${input.budget || "合理"}元预算、${input.people || "2"}人、${input.transport}和${input.stay}住宿偏好规划。方案参考了站内相关游记，并按${preferenceText}做了节奏安排。`,
    days: Array.from({ length: totalDays }, (_, index) => ({
      title: `第 ${index + 1} 天`,
      items:
        index === 0
          ? [`抵达${input.destination}，入住${input.stay}区域`, `参考站内游记：${mainReference?.title ?? "选择轻松路线"}`, `晚上安排${preferenceText}相关体验`]
          : index === totalDays - 1
            ? ["上午补充小众景点或市场路线", "整理行李并预留返程时间", "预算复盘：交通、住宿、餐饮分开记录"]
            : ["上午安排热门景点，避开正午高峰", `下午根据${preferenceText}选择体验`, "晚上留给当地美食和散步路线"]
    })),
    references,
    message,
    usedAi: false
  };
}

function parseTripPlanJson(text: string, input: TripPlanInput, references: TripPlanReference[], message = "AI 旅行方案已生成。"): TripPlanResult | null {
  const cleaned = text.replace(/```json|```/g, "").trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace < 0 || lastBrace <= firstBrace) return null;

  try {
    const parsed = JSON.parse(cleaned.slice(firstBrace, lastBrace + 1)) as Partial<TripPlanResult>;
    if (!parsed.title || !parsed.summary || !Array.isArray(parsed.days)) return null;
    return {
      title: String(parsed.title),
      summary: String(parsed.summary),
      days: parsed.days
        .slice(0, Math.max(1, Math.min(10, input.days || 3)))
        .map((day, index) => ({
          title: typeof day?.title === "string" ? day.title : `第 ${index + 1} 天`,
          items: Array.isArray(day?.items) ? day.items.slice(0, 6).map(String) : []
        }))
        .filter((day) => day.items.length > 0),
      references,
      message,
      usedAi: true
    };
  } catch {
    return null;
  }
}

function fallbackAdjustedTripPlan(input: TripPlanAdjustInput, references: TripPlanReference[], message = "AI 服务暂时不可用，已按你的要求做本地调整。"): TripPlanResult {
  const firstInstruction = `根据你的新要求调整：${input.instruction}`;
  const nextDays =
    input.currentPlan.days.length > 0
      ? input.currentPlan.days.map((day, index) => ({
          title: day.title || `第 ${index + 1} 天`,
          items: index === 0 ? [firstInstruction, ...day.items].slice(0, 6) : day.items.slice(0, 6)
        }))
      : fallbackTripPlan(input, references).days;

  return {
    title: input.currentPlan.title || `${input.destination}${input.days}天旅行流程`,
    summary: `${input.currentPlan.summary} 已补充调整：${input.instruction}`,
    days: nextDays,
    references,
    message,
    usedAi: false
  };
}

export async function generateTripPlan(input: TripPlanInput, references: TripPlanReference[]): Promise<TripPlanResult> {
  if (!hasAiConfig()) {
    return fallbackTripPlan(input, references, "当前未配置 AI 服务，已生成本地参考方案。");
  }

  try {
    const text =
      (await generateAiText(
        `你是心途 App 的旅行规划助手。请根据用户条件和站内游记参考，生成中文旅行流程。只返回 JSON，不要 Markdown。\n\n用户条件：\n目的地：${input.destination}\n出发城市：${input.fromCity}\n预算：${input.budget} 元\n天数：${input.days}\n人数：${input.people}\n交通方式：${input.transport}\n住宿偏好：${input.stay}\n偏好：${input.preferences.join("、") || "轻松旅行"}\n\n站内游记参考：\n${references.map((post) => `- ${post.title}（${post.location}）`).join("\n") || "- 暂无站内游记"}\n\nJSON 格式：\n{\"title\":\"...\",\"summary\":\"...\",\"days\":[{\"title\":\"第 1 天\",\"items\":[\"上午...\",\"下午...\",\"晚上...\"]}]}`
      )) ?? "";
    const parsed = parseTripPlanJson(text, input, references);
    if (parsed && parsed.days.length > 0) return parsed;
    return fallbackTripPlan(input, references, "AI 返回内容格式不稳定，已生成本地参考方案。");
  } catch {
    return fallbackTripPlan(input, references);
  }
}

export async function adjustTripPlan(input: TripPlanAdjustInput, references: TripPlanReference[]): Promise<TripPlanResult> {
  const nextReferences = references.length ? references : input.currentPlan.references;
  if (!hasAiConfig()) {
    return fallbackAdjustedTripPlan(input, nextReferences, "当前未配置 AI 服务，已按你的要求做本地调整。");
  }

  try {
    const text =
      (await generateAiText(
        `你是心途 App 的旅行规划助手。用户已经有一份旅行方案，现在要继续对话调整。请严格根据用户新要求修改当前方案，保留可行的内容，只返回 JSON，不要 Markdown。\n\n基础条件：\n目的地：${input.destination}\n出发城市：${input.fromCity}\n预算：${input.budget} 元\n天数：${input.days}\n人数：${input.people}\n交通方式：${input.transport}\n住宿偏好：${input.stay}\n偏好：${input.preferences.join("、") || "轻松旅行"}\n\n当前方案：\n${JSON.stringify(input.currentPlan, null, 2)}\n\n最近对话：\n${input.history.slice(-8).map((item) => `${item.role === "user" ? "用户" : "助手"}：${item.content}`).join("\n") || "暂无"}\n\n用户新要求：${input.instruction}\n\n站内游记参考：\n${nextReferences.map((post) => `- ${post.title}（${post.location}）`).join("\n") || "- 暂无站内游记"}\n\nJSON 格式：\n{\"title\":\"...\",\"summary\":\"...\",\"days\":[{\"title\":\"第 1 天\",\"items\":[\"上午...\",\"下午...\",\"晚上...\"]}]}`
      )) ?? "";
    const parsed = parseTripPlanJson(text, input, nextReferences, "已根据你的要求调整方案。");
    if (parsed && parsed.days.length > 0) return parsed;
    return fallbackAdjustedTripPlan(input, nextReferences, "AI 返回内容格式不稳定，已按你的要求做本地调整。");
  } catch {
    return fallbackAdjustedTripPlan(input, nextReferences);
  }
}
