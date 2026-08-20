import { Check, Clock, MessageCircle, Send, Users, X } from "lucide-react";
import { useState } from "react";
import type { PublicUser, TripMateOverview, TripMatePostSummary, TripMateRequestSummary } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

type TripMateTab = "received" | "sent";

function statusLabel(status: TripMateRequestSummary["status"]) {
  if (status === "accepted") return "已通过";
  if (status === "rejected") return "未通过";
  return "待处理";
}

function RequestUser({ user, subtitle }: { user: PublicUser; subtitle: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <img
        src={getDisplayAvatar(user.avatar)}
        alt={user.name}
        onError={(event) => {
          event.currentTarget.src = fallbackAvatarImage;
        }}
        className="h-11 w-11 shrink-0 rounded-full object-cover"
      />
      <div className="min-w-0">
        <h3 className="truncate text-sm font-extrabold text-slate-950">{user.name}</h3>
        <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-400">{subtitle}</p>
      </div>
    </div>
  );
}

function RequestCard({
  request,
  mode,
  onAccept,
  onReject,
  onMessage
}: {
  key?: string;
  request: TripMateRequestSummary;
  mode: TripMateTab;
  onAccept: (request: TripMateRequestSummary) => Promise<void> | void;
  onReject: (request: TripMateRequestSummary) => Promise<void> | void;
  onMessage: (user: PublicUser) => void;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const user = mode === "received" ? request.requester : request.author;
  const canHandle = mode === "received" && request.status === "pending";
  const canMessage = request.status === "accepted";

  const run = async (action: () => Promise<void> | void) => {
    if (isBusy) return;
    setIsBusy(true);
    try {
      await action();
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <article className="rounded-[26px] bg-slate-50 p-3">
      <div className="flex items-start justify-between gap-3">
        <RequestUser user={user} subtitle={mode === "received" ? "申请和你同行" : "你申请的作者"} />
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${request.status === "accepted" ? "bg-emerald-100 text-emerald-700" : request.status === "rejected" ? "bg-rose-100 text-rose-600" : "bg-white text-slate-500 ring-1 ring-slate-200"}`}>
          {statusLabel(request.status)}
        </span>
      </div>

      <div className="mt-3 rounded-[22px] bg-white p-3">
        <div className="flex gap-3">
          <img src={request.post.images?.[0] || request.post.coverImage} alt={request.post.title} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <h4 className="line-clamp-1 text-sm font-extrabold text-slate-950">{request.post.title}</h4>
            <p className="mt-1 text-xs font-semibold text-slate-400">{request.post.destination} · {request.post.tripStartDate || "时间待定"}</p>
            {request.message ? <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">{request.message}</p> : null}
          </div>
        </div>
      </div>

      {canHandle ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => void run(() => onReject(request))} disabled={isBusy} className="h-10 rounded-2xl bg-white text-sm font-bold text-slate-500 ring-1 ring-slate-200 disabled:opacity-60">
            拒绝
          </button>
          <button type="button" onClick={() => void run(() => onAccept(request))} disabled={isBusy} className="flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-slate-950 text-sm font-bold text-white disabled:bg-slate-300">
            <Check className="h-4 w-4" />
            同意
          </button>
        </div>
      ) : null}

      {canMessage ? (
        <button type="button" onClick={() => onMessage(user)} className="mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 text-sm font-bold text-white active:scale-[0.99]">
          <MessageCircle className="h-4 w-4" />
          发消息
        </button>
      ) : null}
    </article>
  );
}

function RecruitingPostCard({ post, onOpenPost }: { key?: string; post: TripMatePostSummary; onOpenPost: (postId: string) => void }) {
  return (
    <button type="button" onClick={() => onOpenPost(post.id)} className="w-full rounded-[26px] bg-slate-50 p-3 text-left active:scale-[0.99]">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="line-clamp-1 text-sm font-extrabold text-slate-950">我发布的招募</h3>
          <p className="mt-0.5 text-xs font-semibold text-slate-400">别人申请后会出现在“收到”里</p>
        </div>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${post.tripMateIsFull ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-700"}`}>
          {post.tripMateIsFull ? "已招募" : "招募中"}
        </span>
      </div>

      <div className="mt-3 rounded-[22px] bg-white p-3">
        <div className="flex gap-3">
          <img src={post.images?.[0] || post.coverImage} alt={post.title} className="h-16 w-16 shrink-0 rounded-2xl object-cover" />
          <div className="min-w-0 flex-1">
            <h4 className="line-clamp-1 text-sm font-extrabold text-slate-950">{post.title}</h4>
            <p className="mt-1 text-xs font-semibold text-slate-400">{post.destination} · {post.tripStartDate || "时间待定"}</p>
            <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-500">
              {[
                post.tripPeopleLimit,
                post.tripMateAcceptedCount !== undefined ? `已通过 ${post.tripMateAcceptedCount}` : "",
                post.tripBudget,
                post.tripPreference
              ].filter(Boolean).join(" · ") || post.location}
            </p>
          </div>
        </div>
      </div>
    </button>
  );
}

export function TripMateRequestsModal({
  overview,
  onClose,
  onAccept,
  onReject,
  onMessage,
  onOpenPost
}: {
  overview: TripMateOverview;
  currentUserId: string;
  onClose: () => void;
  onAccept: (request: TripMateRequestSummary) => Promise<void> | void;
  onReject: (request: TripMateRequestSummary) => Promise<void> | void;
  onMessage: (user: PublicUser) => void;
  onOpenPost: (postId: string) => void;
}) {
  const [activeTab, setActiveTab] = useState<TripMateTab>("received");
  const list = activeTab === "received" ? overview.received : overview.sent;
  const recruitingPosts = activeTab === "sent" ? overview.recruitingPosts : [];
  const pendingCount = overview.received.filter((request) => request.status === "pending").length;

  return (
    <div className="fixed inset-0 z-[75] grid place-items-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <section className="flex max-h-[82vh] w-full max-w-[430px] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <p className="text-xs font-bold text-slate-400">结伴</p>
            <h2 className="text-lg font-extrabold text-slate-950">同行申请</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭同行申请" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid grid-cols-2 gap-2 border-b border-slate-100 p-3">
          {[
            { id: "received", label: `收到${pendingCount ? ` ${pendingCount}` : ""}`, icon: Users },
            { id: "sent", label: "发出", icon: Send }
          ].map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as TripMateTab)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-2xl text-xs font-bold ${selected ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-500"}`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {list.length === 0 && recruitingPosts.length === 0 ? (
            <div className="rounded-[24px] bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">
              <Clock className="mx-auto mb-2 h-6 w-6" />
              暂无同行申请。
            </div>
          ) : (
            <div className="space-y-3">
              {list.map((request) => (
                <RequestCard key={request.id} request={request} mode={activeTab} onAccept={onAccept} onReject={onReject} onMessage={onMessage} />
              ))}
              {recruitingPosts.map((post) => (
                <RecruitingPostCard key={post.id} post={post} onOpenPost={onOpenPost} />
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
