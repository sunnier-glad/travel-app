import { Bot, CalendarDays, CheckCircle2, ChevronDown, Coins, Gamepad2, Gift, MapPin, Search, Send, Sparkles, Trophy, Users, X } from "lucide-react";
import { FormEvent, useMemo, useState } from "react";
import { nationalCities, popularCities } from "../cities";
import { TravelMemoryGameModal } from "../components/TravelMemoryGameModal";
import { useBackLayer } from "../navigation/useBackLayer";
import type { Destination, TravelPost } from "../types";
import type { AiGameRound, AiGameStatus, AiPlanChatMessage } from "../api/ai";

const preferenceOptions = ["美食", "热门景点", "拍照", "省钱", "亲子", "情侣", "慢旅行", "小众路线"];
const transportOptions = ["高铁优先", "飞机优先", "自驾", "公共交通"];
const stayOptions = ["近景区", "近商圈", "安静舒适", "高性价比"];

type PickerMode = "destination" | "fromCity" | "transport" | "stay" | null;

export interface AiAnalysisFormState {
  destination: string;
  budget: string;
  days: string;
  people: string;
  fromCity: string;
  transport: string;
  stay: string;
  preferences: string[];
}

export interface AiAnalysisResult {
  title: string;
  summary: string;
  days: Array<{ title: string; items: string[] }>;
  references: TravelPost[];
}

interface AiAnalysisScreenProps {
  destinations: Destination[];
  posts: TravelPost[];
  formState: AiAnalysisFormState;
  result: AiAnalysisResult | null;
  isGenerating: boolean;
  isSavingPlan: boolean;
  isAdjustingPlan: boolean;
  status: string;
  adjustmentMessages: AiPlanChatMessage[];
  aiGameStatus: AiGameStatus | null;
  isLoadingAiGameStatus: boolean;
  isStartingAiGame: boolean;
  onFormStateChange: (state: AiAnalysisFormState) => void;
  onGenerate: (state: AiAnalysisFormState) => Promise<void> | void;
  onAdjustPlan: (instruction: string) => Promise<void> | void;
  onSavePlan: () => Promise<void> | void;
  onOpenPost: (post: TravelPost) => void;
  onStartAiGame: () => Promise<AiGameRound>;
  onFinishAiGame: (roundId: string, won: boolean, durationMs: number) => Promise<void> | void;
}

export function createDefaultAiAnalysisFormState(destinations: Destination[]): AiAnalysisFormState {
  return {
    destination: destinations[0]?.name ?? "大理",
    budget: "2000",
    days: "3",
    people: "2",
    fromCity: "郑州",
    transport: transportOptions[0],
    stay: stayOptions[0],
    preferences: ["美食", "热门景点", "拍照"]
  };
}

function makeCityId(city: string) {
  return `city-${city}`;
}

export function AiAnalysisScreen({
  destinations,
  posts,
  formState,
  result,
  isGenerating,
  isSavingPlan,
  isAdjustingPlan,
  status,
  adjustmentMessages,
  aiGameStatus,
  isLoadingAiGameStatus,
  isStartingAiGame,
  onFormStateChange,
  onGenerate,
  onAdjustPlan,
  onSavePlan,
  onOpenPost,
  onStartAiGame,
  onFinishAiGame
}: AiAnalysisScreenProps) {
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [adjustmentText, setAdjustmentText] = useState("");
  const [activeGameRound, setActiveGameRound] = useState<AiGameRound | null>(null);
  const [gameMessage, setGameMessage] = useState("");
  const { destination, budget, days, people, fromCity, transport, stay, preferences } = formState;

  const updateForm = (patch: Partial<AiAnalysisFormState>) => {
    onFormStateChange({ ...formState, ...patch });
  };

  const cityOptions = useMemo(() => {
    const existingDestinationNames = new Set(destinations.map((item) => item.name));
    return [
      ...destinations.map((item) => ({ id: item.id, name: item.name })),
      ...nationalCities.filter((city) => !existingDestinationNames.has(city)).map((city) => ({ id: makeCityId(city), name: city }))
    ];
  }, [destinations]);

  const filteredCities = useMemo(() => {
    const query = cityQuery.trim();
    if (!query) return cityOptions;
    return cityOptions.filter((city) => city.name.includes(query));
  }, [cityOptions, cityQuery]);

  const togglePreference = (preference: string) => {
    const nextPreferences = preferences.includes(preference) ? preferences.filter((item) => item !== preference) : [...preferences, preference];
    updateForm({ preferences: nextPreferences });
  };

  const selectCity = (city: string) => {
    if (pickerMode === "destination") updateForm({ destination: city });
    if (pickerMode === "fromCity") updateForm({ fromCity: city });
    setCityQuery("");
    setPickerMode(null);
  };

  const openGame = async () => {
    if (isStartingAiGame) return;
    setGameMessage("");
    try {
      const round = await onStartAiGame();
      setActiveGameRound(round);
    } catch (error) {
      setGameMessage(error instanceof Error ? error.message : "小游戏暂时无法开始。");
    }
  };

  const generate = (event: FormEvent) => {
    event.preventDefault();
    if ((aiGameStatus?.aiPlanCredits ?? 0) <= 0) {
      setGameMessage("先赢一局小游戏，获得 AI 分析机会后再生成。");
      void openGame();
      return;
    }
    void onGenerate(formState);
  };

  const submitAdjustment = () => {
    const trimmed = adjustmentText.trim();
    if (!trimmed || isAdjustingPlan) return;
    setAdjustmentText("");
    void onAdjustPlan(trimmed);
  };

  const closePicker = () => {
    setPickerMode(null);
    setCityQuery("");
  };

  useBackLayer(
    "ai-city-picker",
    pickerMode === "destination" || pickerMode === "fromCity",
    closePicker,
    70
  );
  useBackLayer(
    "ai-option-picker",
    pickerMode === "transport" || pickerMode === "stay",
    () => setPickerMode(null),
    70
  );

  return (
    <main className="safe-page">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">AI分析</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">旅行规划</h1>
      </header>

      <section className="mb-4 rounded-[28px] bg-slate-950 p-5 text-white shadow-sm">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold text-white/55">AI 分析机会</p>
            <p className="mt-2 text-4xl font-extrabold">{isLoadingAiGameStatus ? "--" : aiGameStatus?.aiPlanCredits ?? 0}</p>
            <p className="mt-2 text-sm font-semibold leading-6 text-white/65">赢一局景点记忆配对，可以获得 1 次 AI 旅行方案生成机会。</p>
          </div>
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-white/10">
            <Trophy className="h-7 w-7 text-emerald-200" />
          </div>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-xs font-bold text-white/50">今日已挑战</p>
            <p className="mt-1 text-xl font-extrabold">{isLoadingAiGameStatus ? "--" : `${aiGameStatus?.dailyGamePlayed ?? 0} 次`}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3">
            <p className="text-xs font-bold text-white/50">今日胜利</p>
            <p className="mt-1 text-xl font-extrabold">{isLoadingAiGameStatus ? "--" : aiGameStatus?.dailyGameWon ?? 0}</p>
          </div>
        </div>
      </section>

      <section className="mb-4 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-extrabold text-slate-950">景点记忆配对</h2>
            <p className="mt-1 text-sm font-semibold leading-6 text-slate-500">15 秒内翻出 6 组相同景点，成功后奖励 1 次 AI 分析机会。</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void openGame()}
          disabled={isStartingAiGame}
          className="ios-button mt-4 flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300"
        >
          <Gift className="h-4 w-4" />
          {isStartingAiGame ? "准备小游戏..." : "开始挑战"}
        </button>
        {gameMessage ? <p className="mt-3 text-sm font-semibold text-rose-500">{gameMessage}</p> : null}
      </section>

      <form onSubmit={generate} className="space-y-4">
        <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-4 flex items-center gap-2">
            <Bot className="h-5 w-5 text-slate-500" />
            <h2 className="text-base font-extrabold text-slate-950">告诉我你的旅行想法</h2>
          </div>

          <button
            type="button"
            onClick={() => setPickerMode("destination")}
            className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-bold text-slate-950 active:scale-[0.99]"
          >
            <span>
              <span className="mr-3 text-xs text-slate-400">目的地</span>
              {destination}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
          </button>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-400">
                <Coins className="h-3.5 w-3.5" />
                预算金额
              </span>
              <input value={budget} onChange={(event) => updateForm({ budget: event.target.value })} inputMode="numeric" className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-950 outline-none focus:border-slate-400" />
            </label>
            <label className="block">
              <span className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-400">
                <CalendarDays className="h-3.5 w-3.5" />
                出行天数
              </span>
              <input value={days} onChange={(event) => updateForm({ days: event.target.value })} inputMode="numeric" className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-950 outline-none focus:border-slate-400" />
            </label>
            <label className="block">
              <span className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-400">
                <Users className="h-3.5 w-3.5" />
                人数
              </span>
              <input value={people} onChange={(event) => updateForm({ people: event.target.value })} inputMode="numeric" className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-bold text-slate-950 outline-none focus:border-slate-400" />
            </label>
            <div>
              <span className="mb-2 flex items-center gap-1 text-xs font-bold text-slate-400">
                <MapPin className="h-3.5 w-3.5" />
                出发城市
              </span>
              <button
                type="button"
                onClick={() => setPickerMode("fromCity")}
                className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-bold text-slate-950 active:scale-[0.99]"
              >
                <span className="truncate">{fromCity}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <h2 className="text-base font-extrabold text-slate-950">偏好设置</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {preferenceOptions.map((preference) => {
              const selected = preferences.includes(preference);
              return (
                <button
                  key={preference}
                  type="button"
                  onClick={() => togglePreference(preference)}
                  className={`rounded-full px-3 py-2 text-xs font-bold ${selected ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-500"}`}
                >
                  {preference}
                </button>
              );
            })}
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <span className="mb-2 block text-xs font-bold text-slate-400">交通方式</span>
              <button type="button" onClick={() => setPickerMode("transport")} className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-left text-sm font-bold text-slate-950 active:scale-[0.99]">
                <span className="truncate">{transport}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
            <div>
              <span className="mb-2 block text-xs font-bold text-slate-400">住宿偏好</span>
              <button type="button" onClick={() => setPickerMode("stay")} className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3 text-left text-sm font-bold text-slate-950 active:scale-[0.99]">
                <span className="truncate">{stay}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
          </div>

          <button type="submit" disabled={isGenerating} className="ios-button mt-5 flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300">
            <Send className="h-4 w-4" />
            {isGenerating ? "生成中..." : (aiGameStatus?.aiPlanCredits ?? 0) <= 0 ? "先挑战获取机会" : "生成旅行流程"}
          </button>
        </section>
      </form>

      {status ? <div className="mt-4 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold leading-6 text-white">{status}</div> : null}

      <section className="mt-5 rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-extrabold text-slate-950">分析结果</h2>
        </div>
        {result ? (
          <div>
            <h3 className="text-xl font-extrabold text-slate-950">{result.title}</h3>
            <p className="mt-2 text-sm leading-7 text-slate-500">{result.summary}</p>
            <div className="mt-4 space-y-3">
              {result.days.map((day) => (
                <div key={day.title} className="rounded-[22px] bg-slate-50 p-4">
                  <h4 className="text-sm font-extrabold text-slate-950">{day.title}</h4>
                  <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-600">
                    {day.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            {result.references.length ? (
              <div className="mt-4">
                <p className="mb-2 text-xs font-bold text-slate-400">参考站内游记</p>
                <div className="space-y-2">
                  {result.references.map((post) => (
                    <button key={post.id} type="button" onClick={() => onOpenPost(post)} className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left active:scale-[0.99]">
                      <img src={post.images?.[0] || post.coverImage} alt={post.title} className="h-14 w-14 shrink-0 rounded-2xl object-cover" />
                      <span className="min-w-0 flex-1">
                        <span className="line-clamp-1 text-sm font-bold text-slate-950">{post.title}</span>
                        <span className="mt-1 block line-clamp-1 text-xs text-slate-400">{post.location}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="mt-4 rounded-[22px] bg-slate-50 p-4">
              <div className="mb-3 flex items-center gap-2">
                <Bot className="h-4 w-4 text-slate-500" />
                <h4 className="text-sm font-extrabold text-slate-950">继续调整方案</h4>
              </div>
              {adjustmentMessages.length ? (
                <div className="mb-3 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {adjustmentMessages.slice(-6).map((message, index) => (
                    <div
                      key={`${message.role}-${index}-${message.content}`}
                      className={`rounded-2xl px-3 py-2 text-xs font-semibold leading-5 ${
                        message.role === "user" ? "ml-8 bg-slate-950 text-white" : "mr-8 bg-white text-slate-500 ring-1 ring-slate-100"
                      }`}
                    >
                      {message.content}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mb-3 text-xs leading-5 text-slate-400">可以继续说：第二天太赶了、加一个咖啡店、预算降到 1500、想多拍照。</p>
              )}
              <div className="flex items-end gap-2 rounded-2xl bg-white p-2 ring-1 ring-slate-100">
                <textarea
                  value={adjustmentText}
                  onChange={(event) => setAdjustmentText(event.target.value)}
                  placeholder="输入你想怎么调整"
                  rows={2}
                  className="min-w-0 flex-1 resize-none bg-transparent px-2 py-1 text-sm leading-6 text-slate-900 outline-none placeholder:text-slate-400"
                />
                <button
                  type="button"
                  onClick={submitAdjustment}
                  disabled={isAdjustingPlan || !adjustmentText.trim()}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-950 text-white active:scale-95 disabled:bg-slate-300"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
              {isAdjustingPlan ? <p className="mt-2 text-xs font-semibold text-slate-400">正在按你的新要求调整...</p> : null}
            </div>

            <button
              type="button"
              onClick={() => void onSavePlan()}
              disabled={isSavingPlan}
              className="ios-button mt-5 flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300"
            >
              {isSavingPlan ? "保存中..." : "保存到我的方案"}
            </button>
          </div>
        ) : (
          <div className="rounded-[22px] bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">
            填写目的地、预算和偏好后生成一份旅行流程。下一步接入 AI 后会返回更真实的路线。
          </div>
        )}
      </section>

      {activeGameRound ? (
        <TravelMemoryGameModal
          round={activeGameRound}
          onClose={() => setActiveGameRound(null)}
          onFinish={(won, durationMs) => onFinishAiGame(activeGameRound.id, won, durationMs)}
        />
      ) : null}

      {pickerMode === "destination" || pickerMode === "fromCity" ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="flex max-h-[76vh] w-full max-w-[420px] flex-col rounded-[28px] bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
              <h2 className="text-lg font-extrabold text-slate-950">{pickerMode === "destination" ? "选择目的地" : "选择出发城市"}</h2>
              <button type="button" onClick={closePicker} aria-label="关闭城市选择" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <label className="flex h-11 items-center gap-2 rounded-2xl bg-slate-100 px-3">
                <Search className="h-4 w-4 text-slate-400" />
                <input
                  value={cityQuery}
                  onChange={(event) => setCityQuery(event.target.value)}
                  placeholder="搜索全国城市"
                  className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                />
              </label>
              {!cityQuery ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {popularCities.map((city) => (
                    <button key={city} type="button" onClick={() => selectCity(city)} className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 active:scale-95">
                      {city}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <div className="overflow-hidden rounded-[24px] border border-slate-100">
                {filteredCities.map((city) => {
                  const selected = city.name === (pickerMode === "destination" ? destination : fromCity);
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => selectCity(city.name)}
                      className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 text-left last:border-b-0 active:bg-slate-50"
                    >
                      <span className="text-lg font-bold text-slate-950">{city.name}</span>
                      {selected ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <span className="h-6 w-6 rounded-full border-2 border-slate-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {pickerMode === "transport" || pickerMode === "stay" ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="w-full max-w-[420px] overflow-hidden rounded-[28px] bg-white shadow-2xl ring-1 ring-slate-200">
            {(pickerMode === "transport" ? transportOptions : stayOptions).map((item) => {
              const selected = item === (pickerMode === "transport" ? transport : stay);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    if (pickerMode === "transport") updateForm({ transport: item });
                    if (pickerMode === "stay") updateForm({ stay: item });
                    setPickerMode(null);
                  }}
                  className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 text-left last:border-b-0 active:bg-slate-50"
                >
                  <span className="text-lg font-bold text-slate-950">{item}</span>
                  {selected ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <span className="h-6 w-6 rounded-full border-2 border-slate-300" />}
                </button>
              );
            })}
          </section>
        </div>
      ) : null}
    </main>
  );
}
