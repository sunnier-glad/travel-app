import { Check, Clock, MessageCircle, Search, Trash2, UserPlus, Users, X } from "lucide-react";
import { FormEvent, useState } from "react";
import type { FriendRequestSummary, FriendSearchResult, FriendsOverview, PublicUser } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

type FriendTab = "friends" | "requests" | "search";

function AvatarName({ user, subtitle }: { user: PublicUser; subtitle?: string }) {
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
        {subtitle ? <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-400">{subtitle}</p> : null}
      </div>
    </div>
  );
}

function SearchAction({
  user,
  onAdd
}: {
  user: FriendSearchResult;
  onAdd: (user: FriendSearchResult) => Promise<void> | void;
}) {
  const [isBusy, setIsBusy] = useState(false);
  const statusText =
    user.friendshipStatus === "friends" ? "已是好友" : user.friendshipStatus === "outgoing" ? "等待通过" : user.friendshipStatus === "incoming" ? "待处理" : "添加";

  const add = async () => {
    if (isBusy || user.friendshipStatus !== "none") return;
    setIsBusy(true);
    try {
      await onAdd(user);
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={() => void add()}
      disabled={isBusy || user.friendshipStatus !== "none"}
      className={`shrink-0 rounded-full px-3 py-2 text-xs font-bold ${
        user.friendshipStatus === "none" ? "bg-slate-950 text-white active:scale-95" : "bg-slate-100 text-slate-400"
      }`}
    >
      {isBusy ? "发送中" : statusText}
    </button>
  );
}

export function FriendsModal({
  overview,
  searchResults,
  onClose,
  onSearch,
  onSendRequest,
  onAcceptRequest,
  onRejectRequest,
  onRemoveFriend,
  onMessage
}: {
  overview: FriendsOverview;
  searchResults: FriendSearchResult[];
  onClose: () => void;
  onSearch: (query: string) => Promise<void> | void;
  onSendRequest: (user: FriendSearchResult) => Promise<void> | void;
  onAcceptRequest: (request: FriendRequestSummary) => Promise<void> | void;
  onRejectRequest: (request: FriendRequestSummary) => Promise<void> | void;
  onRemoveFriend: (user: PublicUser) => Promise<void> | void;
  onMessage: (user: PublicUser) => void;
}) {
  const [activeTab, setActiveTab] = useState<FriendTab>("friends");
  const [query, setQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [confirmRemoveUser, setConfirmRemoveUser] = useState<PublicUser | null>(null);
  const [message, setMessage] = useState("");
  const incomingCount = overview.incomingRequests.length;

  const submitSearch = async (event?: FormEvent) => {
    event?.preventDefault();
    const trimmed = query.trim();
    if (!trimmed || isSearching) return;
    setIsSearching(true);
    setMessage("");
    try {
      await onSearch(trimmed);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "搜索失败。");
    } finally {
      setIsSearching(false);
    }
  };

  const sendRequest = async (user: FriendSearchResult) => {
    await onSendRequest(user);
    setMessage("好友申请已发送。");
  };

  const removeSelectedFriend = async () => {
    if (!confirmRemoveUser || isRemoving) return;
    setIsRemoving(true);
    setMessage("");
    try {
      await onRemoveFriend(confirmRemoveUser);
      setConfirmRemoveUser(null);
      setMessage("已删除好友，历史聊天记录仍然保留。");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "删除好友失败。");
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[75] grid place-items-center bg-slate-950/40 px-4 backdrop-blur-sm">
      <section className="flex max-h-[82vh] w-full max-w-[430px] flex-col overflow-hidden rounded-[30px] bg-white shadow-2xl ring-1 ring-slate-200">
        <header className="flex items-center justify-between gap-3 border-b border-slate-100 p-4">
          <div>
            <p className="text-xs font-bold text-slate-400">好友</p>
            <h2 className="text-lg font-extrabold text-slate-950">好友中心</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="关闭好友中心" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </header>

        <div className="grid grid-cols-3 gap-2 border-b border-slate-100 p-3">
          {[
            { id: "friends", label: "好友", icon: Users },
            { id: "requests", label: `申请${incomingCount ? ` ${incomingCount}` : ""}`, icon: Clock },
            { id: "search", label: "添加", icon: UserPlus }
          ].map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as FriendTab)}
                className={`flex h-10 items-center justify-center gap-1.5 rounded-2xl text-xs font-bold ${selected ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-500"}`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          {message ? <div className="mb-3 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white">{message}</div> : null}

          {activeTab === "friends" ? (
            overview.friends.length === 0 ? (
              <div className="rounded-[24px] bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">还没有好友，可以去添加里搜索用户。</div>
            ) : (
              <div className="space-y-3">
                {overview.friends.map((friend) => (
                  <div key={friend.id} className="flex items-center justify-between gap-3 rounded-[24px] bg-slate-50 p-3">
                    <AvatarName user={friend} subtitle={friend.bio || "心途好友"} />
                    <div className="flex shrink-0 items-center gap-2">
                      <button type="button" onClick={() => onMessage(friend)} className="grid h-10 w-10 place-items-center rounded-full bg-slate-950 text-white active:scale-95" aria-label={`给${friend.name}发消息`}>
                        <MessageCircle className="h-4 w-4" />
                      </button>
                      <button type="button" onClick={() => setConfirmRemoveUser(friend)} className="grid h-10 w-10 place-items-center rounded-full bg-rose-50 text-rose-600 ring-1 ring-rose-100 active:scale-95" aria-label={`删除好友${friend.name}`}>
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : null}

          {activeTab === "requests" ? (
            <div className="space-y-4">
              <section>
                <h3 className="mb-2 text-sm font-extrabold text-slate-950">收到的申请</h3>
                {overview.incomingRequests.length === 0 ? (
                  <div className="rounded-[22px] bg-slate-50 p-4 text-center text-sm font-semibold text-slate-400">暂无新的好友申请。</div>
                ) : (
                  <div className="space-y-3">
                    {overview.incomingRequests.map((request) => (
                      <div key={request.id} className="rounded-[24px] bg-slate-50 p-3">
                        <AvatarName user={request.requester} subtitle="想添加你为好友" />
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          <button type="button" onClick={() => void onRejectRequest(request)} className="h-10 rounded-2xl bg-white text-sm font-bold text-slate-500 ring-1 ring-slate-200">
                            拒绝
                          </button>
                          <button type="button" onClick={() => void onAcceptRequest(request)} className="flex h-10 items-center justify-center gap-1.5 rounded-2xl bg-slate-950 text-sm font-bold text-white">
                            <Check className="h-4 w-4" />
                            同意
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section>
                <h3 className="mb-2 text-sm font-extrabold text-slate-950">发出的申请</h3>
                {overview.outgoingRequests.length === 0 ? (
                  <div className="rounded-[22px] bg-slate-50 p-4 text-center text-sm font-semibold text-slate-400">暂无等待通过的申请。</div>
                ) : (
                  <div className="space-y-3">
                    {overview.outgoingRequests.map((request) => (
                      <div key={request.id} className="flex items-center justify-between gap-3 rounded-[24px] bg-slate-50 p-3">
                        <AvatarName user={request.addressee} subtitle="等待对方通过" />
                        <span className="shrink-0 rounded-full bg-white px-3 py-2 text-xs font-bold text-slate-400 ring-1 ring-slate-200">等待中</span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          ) : null}

          {activeTab === "search" ? (
            <div>
              <form onSubmit={submitSearch} className="mb-4 flex gap-2">
                <label className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-2xl bg-slate-100 px-3">
                  <Search className="h-4 w-4 shrink-0 text-slate-400" />
                  <input
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="搜索昵称或邮箱"
                    className="min-w-0 flex-1 bg-transparent text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
                  />
                </label>
                <button type="submit" disabled={isSearching} className="ios-button bg-slate-950 px-4 text-sm text-white disabled:bg-slate-300">
                  搜索
                </button>
              </form>

              {searchResults.length === 0 ? (
                <div className="rounded-[24px] bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">输入昵称或邮箱搜索用户。</div>
              ) : (
                <div className="space-y-3">
                  {searchResults.map((user) => (
                    <div key={user.id} className="flex items-center justify-between gap-3 rounded-[24px] bg-slate-50 p-3">
                      <AvatarName user={user} subtitle={user.bio || "心途用户"} />
                      <SearchAction user={user} onAdd={sendRequest} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </section>

      {confirmRemoveUser ? (
        <div className="fixed inset-0 z-[85] grid place-items-center bg-slate-950/35 px-6 backdrop-blur-sm">
          <section className="w-full max-w-[360px] rounded-[28px] bg-white p-5 text-center shadow-2xl ring-1 ring-slate-200">
            <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-rose-50 text-rose-600">
              <Trash2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-lg font-extrabold text-slate-950">删除好友</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">确定要删除 {confirmRemoveUser.name} 吗？删除后只解除好友关系，历史聊天记录会保留。</p>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirmRemoveUser(null)} disabled={isRemoving} className="h-12 rounded-2xl bg-slate-100 text-sm font-bold text-slate-600 disabled:opacity-60">
                取消
              </button>
              <button type="button" onClick={() => void removeSelectedFriend()} disabled={isRemoving} className="h-12 rounded-2xl bg-rose-600 text-sm font-bold text-white disabled:bg-rose-300">
                {isRemoving ? "删除中" : "确认删除"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
