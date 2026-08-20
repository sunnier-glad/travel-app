import { Calendar, CheckCircle2, ChevronDown, ChevronUp, Image, Map as MapIcon, MapPin, Pencil, Plus, Route, Search, Trash2, Upload, X } from "lucide-react";
import type { ChangeEvent } from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { uploadPostImages } from "../api/posts";
import { nationalCities, popularCities } from "../cities";
import { searchAmapPois, type AmapPoi } from "../services/amapLoader";
import { buildFootprintPoints } from "../services/footprintMap";
import { DatePickerModal, formatDateValueLabel, toDateInputValue } from "./DatePickerModal";
import { FootprintMapModal } from "./FootprintMapModal";
import { useBackLayer } from "../navigation/useBackLayer";
import {
  buildInitialExpandedMonths,
  CHECKIN_EXPANDED_MONTHS_STORAGE_KEY,
  parseStoredExpandedMonths,
  serializeExpandedMonths,
  toggleExpandedMonth
} from "./checkinExpansionState";
import type { Checkin, CheckinInput } from "../types";

const fallbackCoverImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=600&q=80";

const stageOptions = ["出发", "到达", "景点", "美食", "住宿", "返程"];

function formatDate(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

function formatMonthKey(iso: string) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatMonthLabel(key: string) {
  const [year, month] = key.split("-");
  return `${year}年${Number.parseInt(month, 10)}月`;
}

function createEmptyForm(): FormState {
  return {
    title: "",
    location: "",
    destination: "",
    placeName: "",
    placeAddress: "",
    longitude: null,
    latitude: null,
    amapPoiId: "",
    stage: "景点",
    note: "",
    coverImage: "",
    visitedAt: toDateInputValue(new Date())
  };
}

interface CheckinTimelineProps {
  checkins: Checkin[];
  onAdd: (input: CheckinInput) => Promise<void>;
  onUpdate: (id: string, input: CheckinInput) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

interface FormState {
  title: string;
  location: string;
  destination: string;
  placeName: string;
  placeAddress: string;
  longitude: number | null;
  latitude: number | null;
  amapPoiId: string;
  stage: string;
  note: string;
  coverImage: string;
  visitedAt: string;
}

type CityPickerMode = "destination" | null;

export function CheckinTimeline({ checkins, onAdd, onUpdate, onDelete }: CheckinTimelineProps) {
  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const hasLoadedMonthPreference = useRef(false);
  const hasManualMonthPreference = useRef(false);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(() => createEmptyForm());
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [status, setStatus] = useState("");
  const [expandedMonths, setExpandedMonths] = useState<Set<string>>(new Set());
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isVisitedAtPickerOpen, setIsVisitedAtPickerOpen] = useState(false);
  const [cityPickerMode, setCityPickerMode] = useState<CityPickerMode>(null);
  const [cityQuery, setCityQuery] = useState("");
  const [isPoiPickerOpen, setIsPoiPickerOpen] = useState(false);
  const [poiQuery, setPoiQuery] = useState("");
  const [poiResults, setPoiResults] = useState<AmapPoi[]>([]);
  const [poiStatus, setPoiStatus] = useState("");
  const [isSearchingPoi, setIsSearchingPoi] = useState(false);
  const [isMapOpen, setIsMapOpen] = useState(false);

  const grouped = useMemo(() => {
    const map = new Map<string, Checkin[]>();
    for (const checkin of checkins) {
      const key = formatMonthKey(checkin.visitedAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(checkin);
    }
    for (const [, items] of map) {
      items.sort((a, b) => new Date(b.visitedAt).getTime() - new Date(a.visitedAt).getTime());
    }
    return Array.from(map.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [checkins]);

  const footprint = useMemo(() => buildFootprintPoints(checkins), [checkins]);

  const tripDays = useMemo(() => {
    if (checkins.length === 0) return 0;
    const days = new Set(checkins.map((checkin) => toDateInputValue(new Date(checkin.visitedAt))));
    return days.size;
  }, [checkins]);

  const cityOptions = useMemo(() => Array.from(new Set([...popularCities, ...nationalCities])), []);

  const filteredCities = useMemo(() => {
    const query = cityQuery.trim();
    if (!query) return cityOptions;
    return cityOptions.filter((city) => city.includes(query));
  }, [cityOptions, cityQuery]);

  useEffect(() => {
    const monthKeys = grouped.map(([key]) => key);

    if (!hasLoadedMonthPreference.current) {
      const storedMonthKeys = parseStoredExpandedMonths(window.localStorage.getItem(CHECKIN_EXPANDED_MONTHS_STORAGE_KEY));
      if (storedMonthKeys) {
        hasManualMonthPreference.current = true;
      }
      setExpandedMonths(buildInitialExpandedMonths(monthKeys, storedMonthKeys));
      hasLoadedMonthPreference.current = true;
      return;
    }

    if (hasManualMonthPreference.current) {
      setExpandedMonths((current) => new Set([...current].filter((key) => monthKeys.includes(key))));
    }
  }, [grouped]);

  const openAddForm = () => {
    setEditingId(null);
    setForm(createEmptyForm());
    setStatus("");
    setIsFormOpen(true);
  };

  const openEditForm = (checkin: Checkin) => {
    setEditingId(checkin.id);
    setForm({
      title: checkin.title,
      location: checkin.location,
      destination: checkin.destination,
      placeName: checkin.placeName || "",
      placeAddress: checkin.placeAddress || "",
      longitude: checkin.longitude,
      latitude: checkin.latitude,
      amapPoiId: checkin.amapPoiId || "",
      stage: checkin.stage || "景点",
      note: checkin.note,
      coverImage: checkin.coverImage,
      visitedAt: toDateInputValue(new Date(checkin.visitedAt))
    });
    setStatus("");
    setIsFormOpen(true);
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setForm(createEmptyForm());
    setStatus("");
    setIsVisitedAtPickerOpen(false);
    setCityPickerMode(null);
    setCityQuery("");
    setIsPoiPickerOpen(false);
    setPoiQuery("");
    setPoiResults([]);
    setPoiStatus("");
  };

  useBackLayer("checkin-map", isMapOpen, () => setIsMapOpen(false), 90);
  useBackLayer(
    "checkin-city-picker",
    Boolean(cityPickerMode),
    () => {
      setCityPickerMode(null);
      setCityQuery("");
    },
    85
  );
  useBackLayer(
    "checkin-poi-picker",
    isPoiPickerOpen,
    () => {
      setIsPoiPickerOpen(false);
      setPoiQuery("");
      setPoiResults([]);
      setPoiStatus("");
    },
    84
  );
  useBackLayer("checkin-date-picker", isVisitedAtPickerOpen, () => setIsVisitedAtPickerOpen(false), 83);
  useBackLayer("checkin-form", isFormOpen, closeForm, 80);

  const selectCity = (city: string) => {
    setForm((current) => ({
      ...current,
      destination: city
    }));
    setCityPickerMode(null);
    setCityQuery("");
  };

  const openPoiPicker = () => {
    setPoiQuery(form.location || form.destination || "");
    setPoiStatus("");
    setPoiResults([]);
    setIsPoiPickerOpen(true);
  };

  const searchPoi = async () => {
    const query = poiQuery.trim();
    if (!query) {
      setPoiStatus("请输入地点关键词。");
      setPoiResults([]);
      return;
    }

    setIsSearchingPoi(true);
    setPoiStatus("");
    try {
      const results = await searchAmapPois(query);
      setPoiResults(results);
      if (results.length === 0) setPoiStatus("没有找到相关地点，请换个关键词。");
    } catch (error) {
      setPoiResults([]);
      setPoiStatus(error instanceof Error ? error.message : "地点搜索失败。");
    } finally {
      setIsSearchingPoi(false);
    }
  };

  const selectPoi = (poi: AmapPoi) => {
    setForm((current) => ({
      ...current,
      location: poi.name,
      placeName: poi.name,
      placeAddress: poi.address || poi.district,
      longitude: poi.longitude,
      latitude: poi.latitude,
      amapPoiId: poi.id
    }));
    setIsPoiPickerOpen(false);
    setPoiQuery("");
    setPoiResults([]);
    setPoiStatus("");
  };

  const handleCoverChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || isUploadingCover) return;

    setIsUploadingCover(true);
    setStatus("");
    try {
      const result = await uploadPostImages([file]);
      const nextImage = result.images[0] || result.coverImage;
      setForm((current) => ({ ...current, coverImage: nextImage }));
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "图片上传失败。");
    } finally {
      setIsUploadingCover(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      setStatus("请填写打卡标题。");
      return;
    }
    if (!form.location.trim()) {
      setStatus("请填写打卡地点。");
      return;
    }

    setIsSaving(true);
    setStatus("");
    try {
      const payload = {
        title: form.title.trim(),
        location: form.location.trim(),
        destination: form.destination.trim(),
        placeName: form.placeName.trim(),
        placeAddress: form.placeAddress.trim(),
        longitude: form.longitude,
        latitude: form.latitude,
        amapPoiId: form.amapPoiId.trim(),
        stage: form.stage,
        note: form.note.trim(),
        coverImage: form.coverImage.trim(),
        visitedAt: form.visitedAt
      };
      if (editingId) {
        await onUpdate(editingId, payload);
      } else {
        await onAdd(payload);
      }
      closeForm();
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "保存失败。");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDelete(id);
    } finally {
      setDeletingId(null);
    }
  };

  const toggleMonth = (key: string) => {
    setExpandedMonths((current) => {
      const next = toggleExpandedMonth(current, key);
      hasManualMonthPreference.current = true;
      window.localStorage.setItem(CHECKIN_EXPANDED_MONTHS_STORAGE_KEY, serializeExpandedMonths(next));
      return next;
    });
  };

  return (
    <section className="rounded-[28px] bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Route className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">旅行足迹</h2>
          {checkins.length > 0 ? (
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-500">
              {checkins.length}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          onClick={openAddForm}
          className="flex items-center gap-1 rounded-full bg-slate-900 px-3.5 py-2 text-xs font-bold text-white active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          打卡
        </button>
      </div>

      {checkins.length === 0 ? (
        <div className="rounded-[22px] bg-slate-50 py-10 text-center">
          <MapPin className="mx-auto h-10 w-10 text-slate-300" />
          <p className="mt-3 text-sm font-semibold text-slate-400">还没有打卡记录</p>
          <p className="mt-1 text-xs text-slate-300">点击右上角「打卡」记录出发、到达、景点和返程</p>
        </div>
      ) : (
        <>
          <button
            type="button"
            onClick={() => setIsMapOpen(true)}
            className="block w-full overflow-hidden rounded-[24px] bg-slate-950 text-left text-white active:scale-[0.99]"
          >
            <div className="relative h-44 bg-[radial-gradient(circle_at_30%_30%,rgba(16,185,129,0.38),transparent_32%),radial-gradient(circle_at_72%_60%,rgba(56,189,248,0.28),transparent_28%),linear-gradient(135deg,#0f172a,#111827)]">
              <div className="absolute left-4 top-4 flex items-center gap-2">
                <MapIcon className="h-4 w-4 text-emerald-200" />
                <span className="text-xs font-bold text-emerald-100">足迹地图</span>
              </div>
              <div className="absolute inset-x-4 bottom-4 grid grid-cols-3 gap-2">
                <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
                  <p className="text-lg font-extrabold">{footprint.length}</p>
                  <p className="text-[10px] font-semibold text-white/60">去过城市</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
                  <p className="text-lg font-extrabold">{tripDays}</p>
                  <p className="text-[10px] font-semibold text-white/60">旅行天数</p>
                </div>
                <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
                  <p className="text-lg font-extrabold">{checkins.length}</p>
                  <p className="text-[10px] font-semibold text-white/60">打卡节点</p>
                </div>
              </div>
              {footprint.map((point, index) => (
                <div
                  key={`${point.city}-${index}`}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${point.preview.x}%`, top: `${point.preview.y}%` }}
                >
                  <span className="relative grid h-5 w-5 place-items-center rounded-full bg-emerald-400 shadow-lg shadow-emerald-950/40 ring-4 ring-white/20">
                    <span className="h-2 w-2 rounded-full bg-white" />
                  </span>
                  <span className="absolute left-1/2 top-6 -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold text-slate-900">
                    {point.city}
                  </span>
                </div>
              ))}
            </div>
          </button>

          <div className="mt-4 space-y-1">
            {grouped.map(([monthKey, items]) => {
              const isExpanded = expandedMonths.has(monthKey);
              return (
                <div key={monthKey}>
                  <div className="flex w-full items-center justify-between rounded-2xl px-1 py-3">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span className="text-sm font-extrabold text-slate-900">{formatMonthLabel(monthKey)}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-400">
                        {items.length} 次
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleMonth(monthKey)}
                      aria-label={isExpanded ? "折叠本月行程" : "展开本月行程"}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-500 ring-1 ring-slate-200 shadow-sm active:scale-95"
                    >
                      {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </button>
                  </div>

                  {isExpanded ? (
                    <div className="relative pb-4 pl-6">
                      <div className="absolute bottom-4 left-[11px] top-2 w-0.5 rounded-full bg-slate-200" />

                      <div className="space-y-4">
                        {items.map((checkin) => (
                            <div key={checkin.id} className="relative">
                              <div className="absolute -left-6 top-4 grid h-5 w-5 place-items-center">
                                <div className="h-2.5 w-2.5 rounded-full bg-slate-900 ring-4 ring-white" />
                              </div>

                              <div className="overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-100">
                                {checkin.coverImage ? (
                                  <img
                                    src={checkin.coverImage}
                                    alt={checkin.title}
                                    onError={(event) => {
                                      event.currentTarget.src = fallbackCoverImage;
                                    }}
                                    className="aspect-[2.2/1] w-full object-cover"
                                  />
                                ) : null}
                                <div className="p-4">
                                  <div className="flex w-full items-start justify-between gap-3 text-left">
                                    <div className="min-w-0 flex-1">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <h3 className="text-sm font-extrabold text-slate-950">{checkin.title}</h3>
                                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                                          {checkin.stage || "景点"}
                                        </span>
                                      </div>
                                      <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
                                        <MapPin className="h-3 w-3 shrink-0" />
                                        <span className="truncate">{checkin.location}</span>
                                      </p>
                                    </div>
                                    <div className="flex shrink-0 flex-col items-end gap-2">
                                      <span className="text-[11px] font-semibold text-slate-300">{formatDate(checkin.visitedAt)}</span>
                                    </div>
                                  </div>
                                  <div className="mt-3 flex justify-end">
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={() => openEditForm(checkin)}
                                        className="flex items-center justify-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500 ring-1 ring-slate-200 active:scale-95"
                                      >
                                        <Pencil className="h-3 w-3" />
                                        编辑
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDelete(checkin.id)}
                                        disabled={deletingId === checkin.id}
                                        className="flex items-center justify-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-rose-500 ring-1 ring-slate-200 active:scale-95 disabled:opacity-50"
                                      >
                                        <Trash2 className="h-3 w-3" />
                                        {deletingId === checkin.id ? "删除中..." : "删除"}
                                      </button>
                                    </div>
                                  </div>
                                  {checkin.note ? <p className="mt-2 text-xs leading-relaxed text-slate-500">{checkin.note}</p> : null}
                                  {checkin.destination ? (
                                    <span className="mt-2 inline-block rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-slate-400 ring-1 ring-slate-200">
                                      {checkin.destination}
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                            </div>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        </>
      )}

      {isFormOpen ? (
        <div className="fixed inset-0 z-[65] grid place-items-center bg-slate-950/35 px-5 backdrop-blur-sm">
          <section className="max-h-[86vh] w-full max-w-[420px] overflow-y-auto rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <MapPin className="h-5 w-5 text-slate-500" />
                <h2 className="text-lg font-extrabold text-slate-950">{editingId ? "编辑打卡" : "旅行打卡"}</h2>
              </div>
              <button
                type="button"
                onClick={closeForm}
                aria-label="关闭"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600 active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">标题 *</span>
                <input
                  value={form.title}
                  onChange={(event) => setForm((current) => ({ ...current, title: event.target.value }))}
                  placeholder="例如：洱海日出"
                  className="h-12 w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-900 outline-none focus:border-slate-400"
                />
              </label>

              <div>
                <span className="mb-2 block text-xs font-bold text-slate-400">时间线阶段</span>
                <div className="grid grid-cols-3 gap-2">
                  {stageOptions.map((stage) => (
                    <button
                      key={stage}
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, stage }))}
                      className={`rounded-full px-3 py-2 text-xs font-bold ${
                        form.stage === stage ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {stage}
                    </button>
                  ))}
                </div>
              </div>

              <div className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">地点 *</span>
                <button
                  type="button"
                  onClick={openPoiPicker}
                  className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-semibold text-slate-900 active:scale-[0.99]"
                >
                  <span className={form.location ? "truncate text-slate-900" : "truncate text-slate-400"}>{form.location || "例如：云南大理"}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </div>
              <div className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">目的地标签</span>
                <button
                  type="button"
                  onClick={() => setCityPickerMode("destination")}
                  className="flex h-12 w-full items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-semibold text-slate-900 active:scale-[0.99]"
                >
                  <span className={form.destination ? "truncate text-slate-900" : "truncate text-slate-400"}>{form.destination || "例如：大理（可选）"}</span>
                  <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                </button>
              </div>
              <div className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">日期 *</span>
                <button
                  type="button"
                  onClick={() => setIsVisitedAtPickerOpen(true)}
                  className="flex h-12 w-full items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 text-left text-sm font-semibold text-slate-900 outline-none active:scale-[0.99]"
                >
                  <span>{formatDateValueLabel(form.visitedAt, "选择日期")}</span>
                  <span className="text-slate-400">选择</span>
                </button>
              </div>
              <div className="block">
                <div className="mb-2 flex items-center justify-between gap-3">
                  <span className="block text-xs font-bold text-slate-400">封面图片</span>
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="flex items-center gap-1 rounded-full bg-slate-100 px-3 py-2 text-xs font-bold text-slate-700 active:scale-95 disabled:opacity-60"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    {isUploadingCover ? "上传中..." : form.coverImage ? "重新上传" : "相册上传"}
                  </button>
                </div>
                {form.coverImage ? (
                  <div className="relative overflow-hidden rounded-2xl bg-slate-100">
                    <img
                      src={form.coverImage}
                      alt="打卡封面"
                      onError={(event) => {
                        event.currentTarget.src = fallbackCoverImage;
                      }}
                      className="aspect-[2.2/1] w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => setForm((current) => ({ ...current, coverImage: "" }))}
                      aria-label="移除封面图片"
                      className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-slate-700 shadow-sm active:scale-95"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => coverInputRef.current?.click()}
                    disabled={isUploadingCover}
                    className="grid h-28 w-full place-items-center rounded-2xl border border-dashed border-slate-300 bg-slate-50 text-center text-xs font-bold text-slate-500 active:scale-[0.99] disabled:opacity-60"
                  >
                    <span>
                      <Image className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                      {isUploadingCover ? "正在上传图片..." : "从手机相册选择封面"}
                    </span>
                  </button>
                )}
                <input ref={coverInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={handleCoverChange} />
              </div>
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-slate-400">小记</span>
                <textarea
                  value={form.note}
                  onChange={(event) => setForm((current) => ({ ...current, note: event.target.value }))}
                  placeholder="记录这次旅行的心情..."
                  className="h-24 w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
                />
              </label>
            </div>

            {status ? <div className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">{status}</div> : null}

            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={closeForm} className="ios-button bg-slate-100 text-slate-800">
                取消
              </button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSaving}
                className="ios-button bg-slate-950 text-white disabled:bg-slate-300"
              >
                {isSaving ? "保存中..." : editingId ? "更新" : "打卡"}
              </button>
            </div>
          </section>
        </div>
      ) : null}

      {isVisitedAtPickerOpen ? (
        <DatePickerModal
          value={form.visitedAt}
          title="选择打卡日期"
          onCancel={() => setIsVisitedAtPickerOpen(false)}
          onConfirm={(value) => {
            setForm((current) => ({ ...current, visitedAt: value || toDateInputValue(new Date()) }));
            setIsVisitedAtPickerOpen(false);
          }}
        />
      ) : null}

      {isPoiPickerOpen ? (
        <div className="fixed inset-0 z-[85] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="flex max-h-[76vh] w-full max-w-[420px] flex-col rounded-[28px] bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
              <div>
                <p className="text-xs font-bold text-slate-400">高德地点</p>
                <h2 className="text-lg font-extrabold text-slate-950">选择打卡地点</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsPoiPickerOpen(false);
                  setPoiQuery("");
                  setPoiResults([]);
                  setPoiStatus("");
                }}
                aria-label="关闭地点选择"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-4">
              <div className="flex gap-2">
                <label className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-100 px-3">
                  <Search className="h-4 w-4 text-slate-400" />
                  <input
                    value={poiQuery}
                    onChange={(event) => setPoiQuery(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") void searchPoi();
                    }}
                    placeholder="搜索景点、车站、餐厅或城市"
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => void searchPoi()}
                  disabled={isSearchingPoi}
                  className="rounded-2xl bg-slate-950 px-4 text-sm font-bold text-white active:scale-95 disabled:bg-slate-300"
                >
                  {isSearchingPoi ? "搜索中" : "搜索"}
                </button>
              </div>
              {poiStatus ? <p className="mt-3 rounded-2xl bg-slate-50 px-3 py-2 text-xs font-bold text-slate-500">{poiStatus}</p> : null}
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
              <div className="overflow-hidden rounded-[24px] border border-slate-100">
                {poiResults.map((poi) => {
                  const selected = poi.id === form.amapPoiId;
                  return (
                    <button
                      key={poi.id}
                      type="button"
                      onClick={() => selectPoi(poi)}
                      className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 text-left last:border-b-0 active:bg-slate-50"
                    >
                      <span className="min-w-0">
                        <span className="block truncate text-base font-bold text-slate-950">{poi.name}</span>
                        <span className="mt-1 block truncate text-xs font-semibold text-slate-400">
                          {[poi.city, poi.district, poi.address].filter(Boolean).join(" · ")}
                        </span>
                      </span>
                      {selected ? <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" /> : <span className="h-6 w-6 shrink-0 rounded-full border-2 border-slate-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {cityPickerMode ? (
        <div className="fixed inset-0 z-[85] grid place-items-center bg-slate-950/45 px-4 backdrop-blur-sm">
          <section className="flex max-h-[76vh] w-full max-w-[420px] flex-col rounded-[28px] bg-white shadow-2xl ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
              <h2 className="text-lg font-extrabold text-slate-950">选择目的地标签</h2>
              <button
                type="button"
                onClick={() => {
                  setCityPickerMode(null);
                  setCityQuery("");
                }}
                aria-label="关闭城市选择"
                className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600"
              >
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
                      onClick={() => selectCity(city)}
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
                  const selected = city === form.destination;
                  return (
                    <button
                      key={city}
                      type="button"
                      onClick={() => selectCity(city)}
                      className="flex min-h-16 w-full items-center justify-between gap-3 border-b border-slate-100 px-4 text-left last:border-b-0 active:bg-slate-50"
                    >
                      <span className="text-lg font-bold text-slate-950">{city}</span>
                      {selected ? <CheckCircle2 className="h-6 w-6 text-emerald-600" /> : <span className="h-6 w-6 rounded-full border-2 border-slate-300" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : null}

      {isMapOpen ? <FootprintMapModal points={footprint} onClose={() => setIsMapOpen(false)} /> : null}
    </section>
  );
}
