import { MinusCircle, PlusCircle, Trash2 } from "lucide-react";
import type { EditableTravelPlan } from "../../types";

interface PlanDayEditorProps {
  day: EditableTravelPlan["itinerary"][number];
  dayIndex: number;
  editable: boolean;
  onDayTitleChange: (dayIndex: number, title: string) => void;
  onAddItem: (dayIndex: number) => void;
  onUpdateItem: (dayIndex: number, itemIndex: number, value: string) => void;
  onRemoveItem: (dayIndex: number, itemIndex: number) => void;
  onRemoveDay: (dayIndex: number) => void;
}

export function PlanDayEditor({
  day,
  dayIndex,
  editable,
  onDayTitleChange,
  onAddItem,
  onUpdateItem,
  onRemoveItem,
  onRemoveDay
}: PlanDayEditorProps) {
  return (
    <div className="rounded-[22px] bg-slate-50 p-4">
      <div className="flex items-center gap-2">
        <input
          value={day.title}
          onChange={(event) => onDayTitleChange(dayIndex, event.target.value)}
          disabled={!editable}
          className="min-w-0 flex-1 bg-transparent text-sm font-extrabold text-slate-950 outline-none disabled:opacity-100"
        />
        {editable ? (
          <button type="button" onClick={() => onRemoveDay(dayIndex)} className="grid h-8 w-8 place-items-center rounded-full text-rose-500 active:bg-white">
            <Trash2 className="h-4 w-4" />
          </button>
        ) : null}
      </div>
      <div className="mt-3 space-y-2">
        {day.items.map((item, itemIndex) => (
          <div key={`${dayIndex}-${itemIndex}`} className="flex items-start gap-2">
            <textarea
              value={item}
              onChange={(event) => onUpdateItem(dayIndex, itemIndex, event.target.value)}
              disabled={!editable}
              rows={2}
              className="min-h-16 min-w-0 flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm leading-6 text-slate-700 outline-none disabled:opacity-100"
            />
            {editable ? (
              <button type="button" onClick={() => onRemoveItem(dayIndex, itemIndex)} className="mt-1 grid h-8 w-8 place-items-center rounded-full text-slate-400 active:bg-white">
                <MinusCircle className="h-4 w-4" />
              </button>
            ) : null}
          </div>
        ))}
      </div>
      {editable ? (
        <button type="button" onClick={() => onAddItem(dayIndex)} className="mt-3 flex items-center gap-1 text-xs font-bold text-slate-500">
          <PlusCircle className="h-4 w-4" />
          添加行程项
        </button>
      ) : null}
    </div>
  );
}
