import { Bell, Bot, Home, PlusCircle, User } from "lucide-react";
import type { TabId } from "../types";

const tabs = [
  { id: "home", label: "首页", icon: Home },
  { id: "ai", label: "AI分析", icon: Bot },
  { id: "publish", label: "发布", icon: PlusCircle },
  { id: "messages", label: "消息", icon: Bell },
  { id: "profile", label: "我的", icon: User }
] as const;

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
  messageBadgeCount?: number;
}

export function BottomNav({ activeTab, onChange, messageBadgeCount = 0 }: BottomNavProps) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[480px] border-t border-slate-200 bg-white/95 px-3 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 backdrop-blur">
      <div className="grid grid-cols-5 gap-1">
        {tabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onChange(id)}
              className={`relative flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition active:scale-95 ${
                active ? "bg-slate-900 text-white" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {id === "messages" && messageBadgeCount > 0 ? (
                <span className="absolute right-2 top-1 grid min-h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[10px] font-extrabold leading-none text-white ring-2 ring-white">
                  {messageBadgeCount > 99 ? "99+" : messageBadgeCount}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
