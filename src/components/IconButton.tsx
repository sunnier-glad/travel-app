import type { ReactNode } from "react";

interface IconButtonProps {
  label: string;
  children: ReactNode;
  className?: string;
  onClick?: () => void;
}

export function IconButton({ label, children, className = "", ...props }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`grid h-11 w-11 place-items-center rounded-full bg-white text-slate-800 shadow-sm ring-1 ring-slate-200 transition active:scale-95 ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
