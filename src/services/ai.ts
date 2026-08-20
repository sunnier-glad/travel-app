import { polishTravelNote as polishViaApi } from "../api/ai";

interface PolishRequest {
  title: string;
  location: string;
  content: string;
}

interface PolishResult {
  ok: boolean;
  text: string;
  message: string;
}

export async function polishTravelNote(request: PolishRequest): Promise<PolishResult> {
  const original = request.content.trim();

  if (!original) {
    return { ok: false, text: "", message: "请先写一些正文内容。" };
  }

  try {
    const result = await polishViaApi(request);
    return {
      ok: result.ok ?? Boolean(result.polishedText || result.text),
      text: result.polishedText ?? result.text ?? original,
      message: result.message
    };
  } catch (error) {
    return {
      ok: false,
      text: original,
      message: error instanceof Error ? error.message : "AI 服务暂时不可用，已保留原文。"
    };
  }
}
