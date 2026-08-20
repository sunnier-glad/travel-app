import { Map, Plus, Route, Save, Sparkles, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import type { EditableTravelPlan, TravelPost } from "../../types";
import { addPlanDay, addPlanItem, addRouteStop, removePlanDay, removePlanItem, removeRouteStop, syncPlanShape, updatePlanDayTitle, updatePlanItem, updateRouteStop } from "./planEditorState";
import { PlanDayEditor } from "./PlanDayEditor";
import { PlanRouteMap } from "./PlanRouteMap";

interface PlanEditorProps {
  value: EditableTravelPlan;
  editable?: boolean;
  saveLabel?: string;
  isSaving?: boolean;
  showSaveButton?: boolean;
  onChange: (value: EditableTravelPlan) => void;
  onSave: (value: EditableTravelPlan) => Promise<void> | void;
  references: TravelPost[];
  onOpenPost: (post: TravelPost) => void;
  footer?: ReactNode;
}

export function PlanEditor({
  value,
  editable = true,
  saveLabel = "保存方案",
  isSaving,
  showSaveButton = editable,
  onChange,
  onSave,
  references,
  onOpenPost,
  footer
}: PlanEditorProps) {
  const [plan, setPlan] = useState<EditableTravelPlan>(value);

  useEffect(() => {
    setPlan(value);
  }, [value]);

  const apply = (nextPlan: EditableTravelPlan) => {
    const synced = syncPlanShape(nextPlan);
    setPlan(synced);
    onChange(synced);
  };

  return (
    <div className="space-y-4">
      <div className="rounded-[22px] bg-slate-50 p-4">
        <input
          value={plan.title}
          onChange={(event) => apply({ ...plan, title: event.target.value })}
          disabled={!editable}
          className="w-full bg-transparent text-xl font-extrabold text-slate-950 outline-none disabled:opacity-100"
        />
        <textarea
          value={plan.summary}
          onChange={(event) => apply({ ...plan, summary: event.target.value })}
          disabled={!editable}
          rows={4}
          className="mt-3 w-full resize-none bg-transparent text-sm leading-7 text-slate-600 outline-none disabled:opacity-100"
        />
      </div>

      <div className="rounded-[22px] bg-white ring-1 ring-slate-200">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          <Map className="h-4 w-4 text-emerald-600" />
          <h3 className="text-sm font-extrabold text-slate-950">联合路线地图</h3>
        </div>
        <div className="p-4">
          <PlanRouteMap
            plan={plan}
            onRouteStopsResolved={(routeStops) => {
              const changed = JSON.stringify(routeStops) !== JSON.stringify(plan.routeStops);
              if (changed) apply({ ...plan, routeStops });
            }}
            onRouteSegmentsResolved={(routeSegments) => {
              const changed = JSON.stringify(routeSegments) !== JSON.stringify(plan.routeSegments);
              if (changed) apply({ ...plan, routeSegments });
            }}
          />
        </div>
      </div>

      <div className="space-y-3">
        {plan.itinerary.map((day, dayIndex) => (
          <div key={`${dayIndex}-${day.title}`}>
            <PlanDayEditor
              day={day}
              dayIndex={dayIndex}
              editable={editable}
              onDayTitleChange={(index, title) => apply(updatePlanDayTitle(plan, index, title))}
              onAddItem={(index) => apply(addPlanItem(plan, index))}
              onUpdateItem={(index, itemIndex, item) => apply(updatePlanItem(plan, index, itemIndex, item))}
              onRemoveItem={(index, itemIndex) => apply(removePlanItem(plan, index, itemIndex))}
              onRemoveDay={(index) => apply(removePlanDay(plan, index))}
            />
          </div>
        ))}
      </div>

      {editable ? (
        <button type="button" onClick={() => apply(addPlanDay(plan))} className="flex items-center gap-2 rounded-full bg-slate-100 px-4 py-2 text-sm font-bold text-slate-700">
          <Plus className="h-4 w-4" />
          新增一天
        </button>
      ) : null}

      <div className="rounded-[22px] bg-slate-50 p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-sm font-extrabold text-slate-950">
            <Route className="h-4 w-4" />
            路线点位
          </h3>
          {editable ? (
            <button type="button" onClick={() => apply(addRouteStop(plan, Math.max(plan.days - 1, 0)))} className="text-xs font-bold text-slate-500">
              添加点位
            </button>
          ) : null}
        </div>
        <div className="mt-3 space-y-3">
          {plan.routeStops.map((stop) => (
            <div key={stop.id} className="rounded-2xl bg-white p-3 ring-1 ring-slate-100">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-400">
                  第 {stop.dayIndex + 1} 天 · {stop.type}
                </p>
                {editable ? (
                  <button type="button" onClick={() => apply(removeRouteStop(plan, stop.id))} className="grid h-7 w-7 place-items-center rounded-full text-rose-500">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </div>
              <input
                value={stop.name}
                onChange={(event) => apply(updateRouteStop(plan, stop.id, { name: event.target.value }))}
                disabled={!editable}
                placeholder="输入地点名称"
                className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm font-bold text-slate-950 outline-none disabled:opacity-100"
              />
              <input
                value={stop.description}
                onChange={(event) => apply(updateRouteStop(plan, stop.id, { description: event.target.value }))}
                disabled={!editable}
                placeholder="地点说明"
                className="mt-2 h-10 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-600 outline-none disabled:opacity-100"
              />
            </div>
          ))}
        </div>
      </div>

      {references.length ? (
        <div className="rounded-[22px] bg-slate-50 p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-extrabold text-slate-950">
            <Sparkles className="h-4 w-4" />
            参考站内游记
          </p>
          <div className="space-y-2">
            {references.map((post) => (
              <button key={post.id} type="button" onClick={() => onOpenPost(post)} className="flex w-full items-center gap-3 rounded-2xl bg-white px-4 py-3 text-left active:scale-[0.99]">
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

      {showSaveButton ? (
        <button type="button" onClick={() => void onSave(plan)} disabled={isSaving} className="ios-button flex w-full items-center justify-center gap-2 bg-slate-950 text-white disabled:bg-slate-300">
          <Save className="h-4 w-4" />
          {isSaving ? "保存中..." : saveLabel}
        </button>
      ) : null}

      {footer}
    </div>
  );
}
