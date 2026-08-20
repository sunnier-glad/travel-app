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

export type TripPlanRouteMode = "driving" | "walking" | "transit" | "mixed";

export interface TripPlanStop {
  id: string;
  dayIndex: number;
  order: number;
  name: string;
  type: "start" | "transport" | "spot" | "food" | "stay" | "other";
  description: string;
  amapPoiId: string;
  longitude: number | null;
  latitude: number | null;
  resolvedAddress: string;
  resolutionStatus: "pending" | "resolved" | "failed";
}

export interface TripPlanResult {
  title: string;
  summary: string;
  days: Array<{ title: string; items: string[] }>;
  references: TripPlanReference[];
  routeMode: TripPlanRouteMode;
  routeStops: TripPlanStop[];
  routeSegments: [];
  message: string;
  usedAi: boolean;
}

export interface TripPlanChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface TripPlanAdjustInput extends TripPlanInput {
  instruction: string;
  currentPlan: Pick<TripPlanResult, "title" | "summary" | "days" | "references" | "routeMode" | "routeStops">;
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

function createRouteStop(
  id: string,
  dayIndex: number,
  order: number,
  name: string,
  type: TripPlanStop["type"],
  description: string
): TripPlanStop {
  return {
    id,
    dayIndex,
    order,
    name,
    type,
    description,
    amapPoiId: "",
    longitude: null,
    latitude: null,
    resolvedAddress: "",
    resolutionStatus: "pending"
  };
}

function buildFallbackStops(input: TripPlanInput, days: TripPlanResult["days"]): TripPlanStop[] {
  const stops: TripPlanStop[] = [];
  const startName = input.fromCity || input.destination;
  stops.push(createRouteStop("stop-start", 0, 0, startName, "start", "出发"));

  days.forEach((day, dayIndex) => {
    const dayOrderOffset = dayIndex === 0 ? 1 : 0;
    if (dayIndex === 0 && input.destination !== startName) {
      stops.push(createRouteStop(`stop-destination-${dayIndex}`, dayIndex, 1, input.destination, "spot", "核心目的地"));
    }

    const firstItem = day.items[0]?.trim();
    if (firstItem) {
      const normalizedName = firstItem.replace(/^(上午|下午|晚上|抵达|前往|入住|安排)/, "").trim() || `${input.destination}第${dayIndex + 1}天`;
      stops.push(
        createRouteStop(
          `stop-day-${dayIndex}`,
          dayIndex,
          dayOrderOffset + 1,
          normalizedName,
          dayIndex === 0 ? "transport" : "spot",
          day.title
        )
      );
    }
  });

  return stops;
}

function normalizeRouteStops(input: TripPlanInput, days: TripPlanResult["days"], routeStops: unknown): TripPlanStop[] {
  if (!Array.isArray(routeStops)) return buildFallbackStops(input, days);

  const nextStops = routeStops
    .map((stop, index) => {
      if (!stop || typeof stop !== "object") return null;
      const record = stop as Partial<TripPlanStop>;
      const name = typeof record.name === "string" ? record.name.trim() : "";
      if (!name) return null;
      return {
        id: typeof record.id === "string" && record.id.trim() ? record.id : `stop-${index + 1}`,
        dayIndex: Number.isInteger(record.dayIndex) && Number(record.dayIndex) >= 0 ? Number(record.dayIndex) : 0,
        order: Number.isInteger(record.order) && Number(record.order) >= 0 ? Number(record.order) : index,
        name,
        type:
          record.type === "start" || record.type === "transport" || record.type === "spot" || record.type === "food" || record.type === "stay" || record.type === "other"
            ? record.type
            : "spot",
        description: typeof record.description === "string" ? record.description : "",
        amapPoiId: typeof record.amapPoiId === "string" ? record.amapPoiId : "",
        longitude: typeof record.longitude === "number" && Number.isFinite(record.longitude) ? record.longitude : null,
        latitude: typeof record.latitude === "number" && Number.isFinite(record.latitude) ? record.latitude : null,
        resolvedAddress: typeof record.resolvedAddress === "string" ? record.resolvedAddress : "",
        resolutionStatus: record.resolutionStatus === "resolved" || record.resolutionStatus === "failed" ? record.resolutionStatus : "pending"
      } satisfies TripPlanStop;
    })
    .filter((stop): stop is TripPlanStop => Boolean(stop))
    .sort((left, right) => left.dayIndex - right.dayIndex || left.order - right.order);

  return nextStops.length > 0 ? nextStops : buildFallbackStops(input, days);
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
  const days = Array.from({ length: totalDays }, (_, index) => ({
    title: `第 ${index + 1} 天`,
    items:
      index === 0
        ? [`抵达${input.destination}，入住${input.stay}区域`, `参考站内游记：${mainReference?.title ?? "选择轻松路线"}`, `晚上安排${preferenceText}相关体验`]
        : index === totalDays - 1
          ? ["上午补充小众景点或市场路线", "整理行李并预留返程时间", "预算复盘：交通、住宿、餐饮分开记录"]
          : ["上午安排热门景点，避开正午高峰", `下午根据${preferenceText}选择体验`, "晚上留给当地美食和散步路线"]
  }));

  return {
    title: `${input.destination}${totalDays}天旅行流程`,
    summary: `从${input.fromCity || "出发城市"}出发，按${input.budget || "合理"}元预算、${input.people || "2"}人、${input.transport}和${input.stay}住宿偏好规划。方案参考了站内相关游记，并按${preferenceText}做了节奏安排。`,
    days,
    references,
    routeMode: "mixed",
    routeStops: buildFallbackStops(input, days),
    routeSegments: [],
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
    const days = parsed.days
      .slice(0, Math.max(1, Math.min(10, input.days || 3)))
      .map((day, index) => ({
        title: typeof day?.title === "string" ? day.title : `第 ${index + 1} 天`,
        items: Array.isArray(day?.items) ? day.items.slice(0, 6).map(String) : []
      }))
      .filter((day) => day.items.length > 0);

    return {
      title: String(parsed.title),
      summary: String(parsed.summary),
      days,
      references,
      routeMode: parsed.routeMode === "driving" || parsed.routeMode === "walking" || parsed.routeMode === "transit" ? parsed.routeMode : "mixed",
      routeStops: normalizeRouteStops(input, days, parsed.routeStops),
      routeSegments: [],
      message,
      usedAi: true
    };
  } catch {
    return null;
  }
}

function fallbackAdjustedTripPlan(input: TripPlanAdjustInput, references: TripPlanReference[], message = "AI 服务暂时不可用，已按你的要求做本地调整。"): TripPlanResult {
  const firstInstruction = `根据你的新要求调整：${input.instruction}`;
  const days =
    input.currentPlan.days.length > 0
      ? input.currentPlan.days.map((day, index) => ({
          title: day.title || `第 ${index + 1} 天`,
          items: index === 0 ? [firstInstruction, ...day.items].slice(0, 6) : day.items.slice(0, 6)
        }))
      : fallbackTripPlan(input, references).days;

  return {
    title: input.currentPlan.title || `${input.destination}${input.days}天旅行流程`,
    summary: `${input.currentPlan.summary} 已补充调整：${input.instruction}`,
    days,
    references,
    routeMode: input.currentPlan.routeMode || "mixed",
    routeStops:
      input.currentPlan.routeStops.length > 0
        ? input.currentPlan.routeStops
        : buildFallbackStops(input, days),
    routeSegments: [],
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
