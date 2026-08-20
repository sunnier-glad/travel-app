interface SegmentedControlProps {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

export function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  return (
    <div className="hide-scrollbar flex gap-2 overflow-x-auto py-1">
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${
              active ? "bg-slate-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
