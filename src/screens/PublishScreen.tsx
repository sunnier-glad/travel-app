import { CalendarDays, CheckCircle2, ChevronDown, Image, Plus, Save, Search, Send, Sparkles, Upload, Users, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { uploadPostImages } from "../api/posts";
import { nationalCities, popularCities } from "../cities";
import { DatePickerModal, formatDateValueLabel } from "../components/DatePickerModal";
import { categories } from "../data";
import { polishTravelNote } from "../services/ai";
import type { Destination, Draft } from "../types";

const defaultCoverImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80";

const defaultCategories = categories.filter((item) => item !== categories[0]);

type PickerMode = "destination" | "category" | null;

export interface PublishPayload {
  title: string;
  content: string;
  location: string;
  destination: string;
  category: string;
  coverImage: string;
  imageUrls: string[];
  isRecruiting: boolean;
  tripStartDate: string;
  tripPeopleLimit: string;
  tripBudget: string;
  tripPreference: string;
}

function makeCityId(city: string) {
  return `city-${city}`;
}

export function PublishScreen({
  draft,
  destinations,
  onSaveDraft,
  onPublish
}: {
  draft: Draft;
  destinations: Destination[];
  onSaveDraft: (draft: Draft) => Promise<void> | void;
  onPublish: (post: PublishPayload) => Promise<void> | void;
}) {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const [title, setTitle] = useState(draft.title);
  const [location, setLocation] = useState(draft.location);
  const [destinationId, setDestinationId] = useState(draft.destinationId || draft.destination || destinations[0]?.id || makeCityId("大理"));
  const [category, setCategory] = useState(draft.category || defaultCategories[0]);
  const [content, setContent] = useState(draft.content);
  const [imageUrls, setImageUrls] = useState<string[]>(draft.imageUrls?.length ? draft.imageUrls : [draft.coverImage || defaultCoverImage]);
  const [isRecruiting, setIsRecruiting] = useState(Boolean(draft.isRecruiting));
  const [tripStartDate, setTripStartDate] = useState(draft.tripStartDate ?? "");
  const [tripPeopleLimit, setTripPeopleLimit] = useState(draft.tripPeopleLimit ?? "");
  const [tripBudget, setTripBudget] = useState(draft.tripBudget ?? "");
  const [tripPreference, setTripPreference] = useState(draft.tripPreference ?? "");
  const [status, setStatus] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);
  const [isPolishing, setIsPolishing] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [pickerMode, setPickerMode] = useState<PickerMode>(null);
  const [isTripStartPickerOpen, setIsTripStartPickerOpen] = useState(false);
  const [cityQuery, setCityQuery] = useState("");
  const [customCategory, setCustomCategory] = useState("");

  useEffect(() => {
    setTitle(draft.title);
    setLocation(draft.location);
    setDestinationId(draft.destinationId || draft.destination || destinations[0]?.id || makeCityId("大理"));
    setCategory(draft.category || defaultCategories[0]);
    setContent(draft.content);
    setImageUrls(draft.imageUrls?.length ? draft.imageUrls : [draft.coverImage || defaultCoverImage]);
    setIsRecruiting(Boolean(draft.isRecruiting));
    setTripStartDate(draft.tripStartDate ?? "");
    setTripPeopleLimit(draft.tripPeopleLimit ?? "");
    setTripBudget(draft.tripBudget ?? "");
    setTripPreference(draft.tripPreference ?? "");
  }, [draft, destinations]);

  const cityOptions = useMemo(() => {
    const existingDestinationNames = new Set(destinations.map((destination) => destination.name));
    return [
      ...destinations.map((destination) => ({ id: destination.id, name: destination.name })),
      ...nationalCities
        .filter((city) => !existingDestinationNames.has(city))
        .map((city) => ({ id: makeCityId(city), name: city }))
    ];
  }, [destinations]);

  const selectedDestination = useMemo(() => {
    const selected = cityOptions.find((destination) => destination.id === destinationId || destination.name === destinationId);
    return selected ?? cityOptions[0] ?? { id: makeCityId("大理"), name: "大理" };
  }, [cityOptions, destinationId]);

  const filteredCities = useMemo(() => {
    const query = cityQuery.trim();
    if (!query) return cityOptions;
    return cityOptions.filter((city) => city.name.includes(query));
  }, [cityOptions, cityQuery]);

  const categoryOptions = useMemo(() => {
    return defaultCategories.includes(category) ? defaultCategories : [...defaultCategories, category];
  }, [category]);

  const buildDraft = (): Draft => ({
    id: draft.id,
    title,
    location,
    destinationId,
    destination: selectedDestination.name,
    category,
    content,
    coverImage: imageUrls[0] || defaultCoverImage,
    imageUrls,
    isRecruiting,
    tripStartDate,
    tripPeopleLimit,
    tripBudget,
    tripPreference,
    updatedAt: "刚刚"
  });

  const buildPayload = (): PublishPayload => ({
    title: title.trim(),
    content: content.trim(),
    location: location.trim() || selectedDestination.name || "未填写地点",
    destination: selectedDestination.name,
    category,
    coverImage: imageUrls[0]?.trim() || defaultCoverImage,
    imageUrls: imageUrls.length ? imageUrls : [defaultCoverImage],
    isRecruiting,
    tripStartDate: isRecruiting ? tripStartDate.trim() : "",
    tripPeopleLimit: isRecruiting ? tripPeopleLimit.trim() : "",
    tripBudget: isRecruiting ? tripBudget.trim() : "",
    tripPreference: isRecruiting ? tripPreference.trim() : ""
  });

  const handleSaveDraft = async () => {
    setIsSaving(true);
    setStatus("");
    try {
      await onSaveDraft(buildDraft());
      setStatus("草稿已保存。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "保存草稿失败。");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePolish = async () => {
    setIsPolishing(true);
    setStatus("正在使用 AI 润色。");
    const result = await polishTravelNote({ title, location, content });
    if (result.text) setContent(result.text);
    setStatus(result.message);
    setIsPolishing(false);
  };

  const handleCoverChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const fileList = event.currentTarget.files;
    const files = fileList ? Array.from({ length: fileList.length }, (_, index) => fileList.item(index)).filter((file): file is File => Boolean(file)) : [];
    const uploadFiles = files.slice(0, Math.max(0, 9 - imageUrls.length));
    event.target.value = "";
    if (!uploadFiles.length || isUploadingCover) return;

    setIsUploadingCover(true);
    setStatus("正在上传图片。");
    try {
      const result = await uploadPostImages(uploadFiles);
      setImageUrls((current) => [...current.filter((url) => url !== defaultCoverImage), ...result.images].slice(0, 9));
      setStatus("图片已上传。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "图片上传失败。");
    } finally {
      setIsUploadingCover(false);
    }
  };

  const removeImage = (url: string) => {
    setImageUrls((current) => {
      const next = current.filter((item) => item !== url);
      return next.length ? next : [defaultCoverImage];
    });
  };

  const handlePublish = async () => {
    const payload = buildPayload();
    if (!payload.title || !payload.content) {
      setStatus("请填写标题和正文后再发布。");
      return;
    }

    setIsPublishing(true);
    setStatus("");
    try {
      await onPublish(payload);
      setTitle("");
      setLocation("");
      setContent("");
      setImageUrls([defaultCoverImage]);
      setIsRecruiting(false);
      setTripStartDate("");
      setTripPeopleLimit("");
      setTripBudget("");
      setTripPreference("");
      setStatus("已发布。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "发布失败。");
    } finally {
      setIsPublishing(false);
    }
  };

  const selectDestination = (id: string) => {
    setDestinationId(id);
    setCityQuery("");
    setPickerMode(null);
  };

  const selectCategory = (value: string) => {
    setCategory(value);
    setCustomCategory("");
    setPickerMode(null);
  };

  const saveCustomCategory = () => {
    const value = customCategory.trim();
    if (!value) {
      setStatus("请输入自定义分类名称。");
      return;
    }
    selectCategory(value.slice(0, 30));
  };

  return (
    <main className="safe-page">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">发布</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">写游记</h1>
      </header>

      <section className="space-y-4">
        <div className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <label className="block">
            <span className="mb-2 block text-xs font-bold text-slate-400">标题</span>
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="给这段旅途起个名字"
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-base font-bold text-slate-950 outline-none focus:border-slate-400"
            />
          </label>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div>
              <span className="mb-2 block text-xs font-bold text-slate-400">目的地</span>
              <button
                type="button"
                onClick={() => setPickerMode("destination")}
                className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-bold text-slate-950 active:scale-[0.99]"
              >
                <span className="truncate">{selectedDestination.name}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>

            <div>
              <span className="mb-2 block text-xs font-bold text-slate-400">分类</span>
              <button
                type="button"
                onClick={() => setPickerMode("category")}
                className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-bold text-slate-950 active:scale-[0.99]"
              >
                <span className="truncate">{category}</span>
                <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
              </button>
            </div>
          </div>

          <label className="mt-4 block">
            <span className="mb-2 block text-xs font-bold text-slate-400">具体地点</span>
            <input
              value={location}
              onChange={(event) => setLocation(event.target.value)}
              placeholder={`例如：${selectedDestination.name}古城、湖边西岸`}
              className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm text-slate-900 outline-none focus:border-slate-400"
            />
          </label>
        </div>

        <div className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Image className="h-5 w-5 text-slate-500" />
              <h2 className="text-base font-bold text-slate-950">封面</h2>
            </div>
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              disabled={isUploadingCover || imageUrls.length >= 9}
              className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              相册上传
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {imageUrls.map((url, index) => (
              <div key={`${url}-${index}`} className="relative aspect-square overflow-hidden rounded-2xl bg-slate-100">
                <img src={url || defaultCoverImage} alt={`游记图片 ${index + 1}`} className="h-full w-full object-cover" />
                {index === 0 ? (
                  <span className="absolute left-2 top-2 rounded-full bg-slate-950/75 px-2 py-1 text-[10px] font-bold text-white">封面</span>
                ) : null}
                <button
                  type="button"
                  onClick={() => removeImage(url)}
                  aria-label="删除图片"
                  className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-white/90 text-slate-700 shadow-sm active:scale-95"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {imageUrls.length < 9 ? (
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={isUploadingCover}
                className="grid aspect-square place-items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500 active:scale-[0.99] disabled:opacity-60"
              >
                {isUploadingCover ? "上传中..." : "添加图片"}
              </button>
            ) : null}
          </div>
          <p className="mt-3 text-xs font-semibold text-slate-400">最多 9 张，第一张作为封面。</p>
          <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={handleCoverChange} />
        </div>

        <div className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-slate-500" />
              <div>
                <h2 className="text-base font-bold text-slate-950">寻找旅伴</h2>
                <p className="mt-1 text-xs font-semibold text-slate-400">开启后，别人可以申请和你同行。</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsRecruiting((current) => !current)}
              aria-pressed={isRecruiting}
              className={`relative h-8 w-14 rounded-full transition ${isRecruiting ? "bg-slate-950" : "bg-slate-200"}`}
            >
              <span className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow-sm transition ${isRecruiting ? "left-7" : "left-1"}`} />
            </button>
          </div>

          {isRecruiting ? (
            <div className="mt-4 space-y-3 rounded-[24px] bg-slate-50 p-3">
              <div className="block">
                <span className="mb-2 flex items-center gap-1.5 text-xs font-bold text-slate-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                  出发时间
                </span>
                <button
                  type="button"
                  onClick={() => setIsTripStartPickerOpen(true)}
                  className="flex h-11 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white px-3 text-left text-sm font-semibold text-slate-900 outline-none active:scale-[0.99]"
                >
                  <span className={tripStartDate ? "text-slate-900" : "text-slate-400"}>{formatDateValueLabel(tripStartDate, "选择出发日期")}</span>
                  <span className="text-slate-400">选择</span>
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="mb-2 block text-xs font-bold text-slate-400">预计人数</span>
                  <input
                    value={tripPeopleLimit}
                    onChange={(event) => setTripPeopleLimit(event.target.value)}
                    placeholder="例如：2-4人"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                  />
                </label>
                <label className="block">
                  <span className="mb-2 block text-xs font-bold text-slate-400">预算范围</span>
                  <input
                    value={tripBudget}
                    onChange={(event) => setTripBudget(event.target.value)}
                    placeholder="例如：2000内"
                    className="h-11 w-full rounded-2xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                  />
                </label>
              </div>
              <label className="block">
                <span className="mb-2 block text-xs font-bold text-slate-400">同行偏好</span>
                <textarea
                  value={tripPreference}
                  onChange={(event) => setTripPreference(event.target.value)}
                  placeholder="例如：慢旅行、爱拍照、女生优先、会开车"
                  className="h-24 w-full resize-none rounded-2xl border border-slate-200 bg-white px-3 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
            </div>
          ) : null}
        </div>

        <div className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-950">正文</h2>
            <button
              type="button"
              onClick={handlePolish}
              disabled={isPolishing}
              className="ios-button flex items-center gap-2 bg-slate-100 text-sm text-slate-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              AI 润色
            </button>
          </div>
          <textarea
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="写下路线、风景、花费、避坑和真实感受"
            className="h-56 w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
          />
        </div>

        {status ? <div className="rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold leading-relaxed text-white">{status}</div> : null}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleSaveDraft}
            disabled={isSaving}
            className="ios-button flex items-center justify-center gap-2 bg-white text-slate-900 ring-1 ring-slate-200 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            存草稿
          </button>
          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing}
            className="ios-button flex items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300"
          >
            <Send className="h-4 w-4" />
            发布
          </button>
        </div>
      </section>

      {pickerMode === "destination" ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="flex max-h-[76vh] w-full max-w-[420px] flex-col rounded-[28px] bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
              <h2 className="text-lg font-extrabold text-slate-950">选择城市</h2>
              <button type="button" onClick={() => setPickerMode(null)} aria-label="关闭城市选择" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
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
                    <button
                      key={city}
                      type="button"
                      onClick={() => selectDestination(cityOptions.find((item) => item.name === city)?.id ?? makeCityId(city))}
                      className="rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 active:scale-95"
                    >
                      {city}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <div className="overflow-hidden rounded-[24px] border border-slate-100">
                {filteredCities.map((city) => {
                  const selected = city.id === destinationId || city.name === selectedDestination.name;
                  return (
                    <button
                      key={city.id}
                      type="button"
                      onClick={() => selectDestination(city.id)}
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

      {pickerMode === "category" ? (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[28px] bg-white p-4 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-950">选择分类</h2>
              <button type="button" onClick={() => setPickerMode(null)} aria-label="关闭分类选择" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-hidden rounded-[24px] border border-slate-100">
              {categoryOptions.map((item) => {
                const selected = item === category;
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => selectCategory(item)}
                    className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 text-left last:border-b-0 active:bg-slate-50"
                  >
                    <span className="text-lg font-bold text-slate-950">{item}</span>
                    {selected ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <span className="h-6 w-6 rounded-full border-2 border-slate-300" />}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 rounded-[24px] bg-slate-50 p-3">
              <div className="mb-2 flex items-center gap-2">
                <Plus className="h-4 w-4 text-slate-500" />
                <span className="text-sm font-bold text-slate-700">自定义分类</span>
              </div>
              <div className="flex gap-2">
                <input
                  value={customCategory}
                  onChange={(event) => setCustomCategory(event.target.value)}
                  placeholder="例如：亲子旅行"
                  className="h-11 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                />
                <button type="button" onClick={saveCustomCategory} className="ios-button bg-slate-950 px-4 text-sm text-white">
                  添加
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
      {isTripStartPickerOpen ? (
        <DatePickerModal
          value={tripStartDate}
          title="选择出发日期"
          onCancel={() => setIsTripStartPickerOpen(false)}
          onConfirm={(value) => {
            setTripStartDate(value);
            setIsTripStartPickerOpen(false);
          }}
        />
      ) : null}
    </main>
  );
}
