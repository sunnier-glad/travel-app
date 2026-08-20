import { BellRing, CalendarDays, CheckCheck, MessageCircle, Users, X } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { useBackLayer } from "../navigation/useBackLayer";
import type { AppNotification, ConversationSummary } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";
import { getMessageBadgeCount } from "../utils/unreadCount";

export function MessagesScreen({
  notifications,
  conversations,
  friendRequestCount,
  tripMateRequestCount,
  onOpenFriends,
  onOpenTripMates,
  onMarkAllRead,
  onOpenNotification,
  onOpenConversation
}: {
  notifications: AppNotification[];
  conversations: ConversationSummary[];
  friendRequestCount: number;
  tripMateRequestCount: number;
  onOpenFriends: () => void;
  onOpenTripMates: () => void;
  onMarkAllRead: () => void;
  onOpenNotification: (notification: AppNotification) => void;
  onOpenConversation: (conversation: ConversationSummary) => void;
}) {
  const [selectedNotification, setSelectedNotification] = useState<AppNotification | null>(null);
  const unreadCount = getMessageBadgeCount(notifications, conversations);

  useBackLayer("messages-notification-detail", Boolean(selectedNotification), () => setSelectedNotification(null), 70);

  const openNotification = (notification: AppNotification) => {
    setSelectedNotification(notification);
    onOpenNotification(notification);
  };

  return (
    <main className="safe-page">
      <header className="mb-5 space-y-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">消息</p>
          <h1 className="mt-1 text-3xl font-extrabold text-slate-950">消息中心</h1>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onOpenTripMates}
            className="ios-button relative flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap bg-white !px-2 text-xs text-slate-700 ring-1 ring-slate-200 sm:text-sm"
          >
            <CalendarDays className="h-4 w-4" />
            同行
            {tripMateRequestCount > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{tripMateRequestCount}</span> : null}
          </button>
          <button
            type="button"
            onClick={onOpenFriends}
            className="ios-button relative flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap bg-white !px-2 text-xs text-slate-700 ring-1 ring-slate-200 sm:text-sm"
          >
            <Users className="h-4 w-4" />
            好友
            {friendRequestCount > 0 ? <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{friendRequestCount}</span> : null}
          </button>
          <button
            type="button"
            onClick={onMarkAllRead}
            disabled={unreadCount === 0}
            className="ios-button flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap bg-slate-950 !px-2 text-xs text-white disabled:bg-slate-200 disabled:text-slate-400 sm:text-sm"
          >
            <CheckCheck className="h-4 w-4" />
            全部已读
          </button>
        </div>
      </header>

      <div className="mb-4 rounded-[24px] bg-white p-4 shadow-sm ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-slate-500">未读</p>
        <p className="mt-1 text-3xl font-extrabold text-slate-950">{unreadCount}</p>
      </div>

      <section className="mb-5">
        <div className="mb-3 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">私信</h2>
        </div>
        {conversations.length === 0 ? (
          <div className="rounded-[24px] bg-white p-5 text-center text-sm font-semibold text-slate-400 shadow-sm ring-1 ring-slate-200">暂无私信会话。</div>
        ) : (
          <div className="space-y-3">
            {conversations.map((conversation) => (
              <button
                key={conversation.id}
                type="button"
                onClick={() => onOpenConversation(conversation)}
                className="flex w-full items-center gap-3 rounded-[24px] bg-white p-4 text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99]"
              >
                <img
                  src={getDisplayAvatar(conversation.otherUser.avatar)}
                  alt={conversation.otherUser.name}
                  onError={(event) => {
                    event.currentTarget.src = fallbackAvatarImage;
                  }}
                  className="h-12 w-12 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-slate-950">{conversation.otherUser.name}</h3>
                    {conversation.unreadCount > 0 ? <span className="rounded-full bg-rose-500 px-2 py-0.5 text-xs font-bold text-white">{conversation.unreadCount}</span> : null}
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm text-slate-500">{conversation.lastMessage?.content ?? "还没有消息。"}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </section>

      {notifications.length === 0 ? (
        <EmptyState title="暂无通知" description="点赞、评论和推荐会出现在这里。" />
      ) : (
        <section className="space-y-3">
          <div className="mb-3 flex items-center gap-2">
            <BellRing className="h-5 w-5 text-slate-500" />
            <h2 className="text-base font-bold text-slate-950">通知</h2>
          </div>
          {notifications.map((notification) => (
            <button
              type="button"
              key={notification.id}
              onClick={() => openNotification(notification)}
              className={`w-full rounded-[24px] bg-white p-4 text-left shadow-sm ring-1 ${notification.read ? "ring-slate-200" : "ring-slate-900/20"} active:scale-[0.99]`}
            >
              <div className="flex gap-3">
                <div
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${
                    notification.read ? "bg-slate-100 text-slate-400" : "bg-slate-950 text-white"
                  }`}
                >
                  <BellRing className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold leading-snug text-slate-950">{notification.title}</h3>
                    {!notification.read ? <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-rose-500" /> : null}
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{notification.content}</p>
                  <p className="mt-3 text-xs font-semibold text-slate-400">{notification.createdAt}</p>
                </div>
              </div>
            </button>
          ))}
        </section>
      )}

      {selectedNotification ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/40 px-5 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-950">消息详情</h2>
              <button type="button" onClick={() => setSelectedNotification(null)} aria-label="关闭消息详情" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="rounded-[24px] bg-slate-50 p-4">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">{selectedNotification.type}</p>
              <h3 className="mt-2 text-xl font-extrabold text-slate-950">{selectedNotification.title}</h3>
              <p className="mt-3 text-sm leading-7 text-slate-600">{selectedNotification.content}</p>
              <p className="mt-4 text-xs font-semibold text-slate-400">{selectedNotification.createdAt}</p>
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
