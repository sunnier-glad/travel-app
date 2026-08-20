import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

const weekDays = ["一", "二", "三", "四", "五", "六", "日"];
const weekLabels = ["日", "一", "二", "三", "四", "五", "六"];

function padDatePart(value: number) {
  return String(value).padStart(2, "0");
}

export function toDateInputValue(date: Date) {
  return `${date.getFullYear()}-${padDatePart(date.getMonth() + 1)}-${padDatePart(date.getDate())}`;
}

export function parseDateInputValue(value: string) {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return new Date();

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return Number.isNaN(date.getTime()) ? new Date() : date;
}

export function formatDateValueLabel(value: string, fallback = "选择日期") {
  if (!value) return fallback;
  const date = parseDateInputValue(value);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function isSelectableDate(value: string, minValue?: string) {
  if (!value || !minValue) return true;
  return value >= minValue;
}

function getCalendarDays(monthDate: Date) {
  const year = monthDate.getFullYear();
  const month = monthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const leadingBlankCount = (firstDay.getDay() + 6) % 7;
  const dayCount = new Date(year, month + 1, 0).getDate();

  return [
    ...Array.from({ length: leadingBlankCount }, (_, index) => ({ key: `blank-${index}`, date: null })),
    ...Array.from({ length: dayCount }, (_, index) => {
      const date = new Date(year, month, index + 1);
      return { key: toDateInputValue(date), date };
    })
  ];
}

export function DatePickerModal({
  value,
  title = "选择日期",
  minValue,
  onCancel,
  onConfirm
}: {
  value: string;
  title?: string;
  minValue?: string;
  onCancel: () => void;
  onConfirm: (value: string) => void;
}) {
  const initialDate = value ? parseDateInputValue(value) : minValue ? parseDateInputValue(minValue) : new Date();
  const [selectedValue, setSelectedValue] = useState(value);
  const [calendarMonth, setCalendarMonth] = useState(() => new Date(initialDate.getFullYear(), initialDate.getMonth(), 1));
  const lastDateTapRef = useRef<{ value: string; time: number } | null>(null);
  const selectedDate = selectedValue ? parseDateInputValue(selectedValue) : initialDate;
  const calendarDays = useMemo(() => getCalendarDays(calendarMonth), [calendarMonth]);

  useEffect(() => {
    const nextDate = value ? parseDateInputValue(value) : minValue ? parseDateInputValue(minValue) : new Date();
    setSelectedValue(value);
    setCalendarMonth(new Date(nextDate.getFullYear(), nextDate.getMonth(), 1));
    lastDateTapRef.current = null;
  }, [value, minValue]);

  const changeCalendarMonth = (offset: number) => {
    setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + offset, 1));
  };

  const selectDate = (date: Date) => {
    const nextValue = toDateInputValue(date);
    if (!isSelectableDate(nextValue, minValue)) return;

    const now = Date.now();
    const lastTap = lastDateTapRef.current;
    setSelectedValue(nextValue);

    if (lastTap?.value === nextValue && now - lastTap.time < 420) {
      onConfirm(nextValue);
      return;
    }

    lastDateTapRef.current = { value: nextValue, time: now };
  };

  const canConfirm = selectedValue ? isSelectableDate(selectedValue, minValue) : true;

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/45 px-5 backdrop-blur-sm">
      <section className="w-full max-w-[360px] overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
        <div className="bg-emerald-700 px-6 py-5 text-white">
          <p className="text-sm font-semibold opacity-85">{selectedDate.getFullYear()}年</p>
          <p className="mt-1 text-4xl font-light">
            {selectedDate.getMonth() + 1}月{selectedDate.getDate()}日
            <span className="ml-2 text-2xl">周{weekLabels[selectedDate.getDay()]}</span>
          </p>
          <p className="mt-2 text-xs font-semibold opacity-75">{title}</p>
        </div>

        <div className="p-5">
          <div className="mb-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => changeCalendarMonth(-1)}
              aria-label="上个月"
              className="grid h-10 w-10 place-items-center rounded-full text-slate-700 active:bg-slate-100"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <p className="text-base font-extrabold text-slate-950">
              {calendarMonth.getFullYear()}年{calendarMonth.getMonth() + 1}月
            </p>
            <button
              type="button"
              onClick={() => changeCalendarMonth(1)}
              aria-label="下个月"
              className="grid h-10 w-10 place-items-center rounded-full text-slate-700 active:bg-slate-100"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-y-2 text-center">
            {weekDays.map((day) => (
              <span key={day} className="py-1 text-xs font-bold text-slate-400">
                {day}
              </span>
            ))}
            {calendarDays.map((item) =>
              item.date ? (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => selectDate(item.date)}
                  onDoubleClick={() => {
                    if (isSelectableDate(item.key, minValue)) {
                      onConfirm(item.key);
                    }
                  }}
                  disabled={!isSelectableDate(item.key, minValue)}
                  className={`mx-auto grid h-10 w-10 place-items-center rounded-full text-sm font-bold ${
                    item.key === selectedValue
                      ? "bg-emerald-700 text-white"
                      : isSelectableDate(item.key, minValue)
                        ? "text-slate-700 active:bg-slate-100"
                        : "text-slate-300"
                  }`}
                >
                  {item.date.getDate()}
                </button>
              ) : (
                <span key={item.key} className="h-10" />
              )
            )}
          </div>

          <div className="mt-5 grid grid-cols-3 gap-2">
            <button type="button" onClick={() => setSelectedValue("")} className="h-11 rounded-full text-sm font-bold text-emerald-700 active:bg-emerald-50">
              清除
            </button>
            <button type="button" onClick={onCancel} className="h-11 rounded-full text-sm font-bold text-slate-600 active:bg-slate-100">
              取消
            </button>
            <button
              type="button"
              onClick={() => onConfirm(selectedValue)}
              disabled={!canConfirm}
              className="h-11 rounded-full text-sm font-bold text-emerald-700 active:bg-emerald-50 disabled:text-slate-300"
            >
              设置
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
