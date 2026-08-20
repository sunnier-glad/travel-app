import { Send, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { DirectMessage, PublicUser } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

export function ChatModal({
  currentUserId,
  user,
  messages,
  onClose,
  onSend
}: {
  currentUserId: string;
  user: PublicUser;
  messages: DirectMessage[];
  onClose: () => void;
  onSend: (content: string) => Promise<void> | void;
}) {
  const [content, setContent] = useState("");
  const [isSending, setIsSending] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [messages.length]);

  const submit = async () => {
    const trimmed = content.trim();
    if (!trimmed || isSending) return;
    setIsSending(true);
    try {
      await onSend(trimmed);
      setContent("");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <section className="flex h-[min(680px,calc(100vh-48px))] w-full max-w-[430px] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div className="flex min-w-0 items-center gap-3">
            <img
              src={getDisplayAvatar(user.avatar)}
              alt={user.name}
              onError={(event) => {
                event.currentTarget.src = fallbackAvatarImage;
              }}
              className="h-11 w-11 rounded-full object-cover"
            />
            <div className="min-w-0">
              <h2 className="truncate text-base font-extrabold text-slate-950">{user.name}</h2>
              <p className="text-xs font-semibold text-slate-400">私信</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭私信" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div ref={listRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-4">
          {messages.length === 0 ? (
            <div className="rounded-2xl bg-white p-4 text-center text-sm font-semibold text-slate-400">打个招呼，开启一段旅行交流。</div>
          ) : (
            messages.map((message) => {
              const mine = message.senderId === currentUserId;
              return (
                <div key={message.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                  <div className={`max-w-[78%] rounded-[22px] px-4 py-3 text-sm leading-relaxed ${mine ? "bg-slate-950 text-white" : "bg-white text-slate-700"}`}>
                    {message.content}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <footer className="border-t border-slate-100 bg-white p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]">
          <div className="flex items-end gap-2 rounded-[24px] bg-slate-100 p-2">
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              rows={1}
              placeholder="写消息"
              className="max-h-24 min-h-11 flex-1 resize-none bg-transparent px-3 py-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => void submit()}
              disabled={isSending}
              aria-label="发送消息"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-950 text-white active:scale-95 disabled:bg-slate-300"
            >
              <Send className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
