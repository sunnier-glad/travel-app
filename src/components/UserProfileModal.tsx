import { MessageCircle, UserPlus, X } from "lucide-react";
import type { FriendshipStatus, PublicUser, TravelPost } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

const fallbackTravelImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80";

export function UserProfileModal({
  user,
  posts,
  onClose,
  onMessage,
  onAddFriend,
  friendshipStatus,
  isSelf,
  onOpenPost
}: {
  user: PublicUser;
  posts: TravelPost[];
  onClose: () => void;
  onMessage: (user: PublicUser) => void;
  onAddFriend: (user: PublicUser) => Promise<void> | void;
  friendshipStatus: FriendshipStatus;
  isSelf: boolean;
  onOpenPost: (post: TravelPost) => void;
}) {
  const friendButtonText =
    friendshipStatus === "friends" ? "已是好友" : friendshipStatus === "outgoing" ? "等待通过" : friendshipStatus === "incoming" ? "对方已申请" : "加好友";

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/40 px-5 backdrop-blur-sm">
      <section className="w-full max-w-[430px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-extrabold text-slate-950">个人主页</h2>
          <button type="button" onClick={onClose} aria-label="关闭个人主页" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <img
            src={getDisplayAvatar(user.avatar)}
            alt={user.name}
            onError={(event) => {
              event.currentTarget.src = fallbackAvatarImage;
            }}
            className="h-20 w-20 rounded-full object-cover ring-4 ring-slate-100"
          />
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-2xl font-extrabold text-slate-950">{user.name}</h3>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{user.bio || "这个用户还没有填写简介。"}</p>
          </div>
        </div>

        {isSelf ? null : (
          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => onMessage(user)} className="ios-button flex items-center justify-center gap-2 bg-slate-950 text-white">
              <MessageCircle className="h-4 w-4" />
              发消息
            </button>
            <button
              type="button"
              onClick={() => void onAddFriend(user)}
              disabled={friendshipStatus !== "none"}
              className="ios-button flex items-center justify-center gap-2 bg-slate-100 text-slate-700 disabled:text-slate-400"
            >
              <UserPlus className="h-4 w-4" />
              {friendButtonText}
            </button>
          </div>
        )}

        <div className="mt-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-slate-950">TA 的游记</h3>
            <span className="text-xs font-bold text-slate-400">{posts.length} 篇</span>
          </div>
          {posts.length === 0 ? (
            <div className="rounded-2xl bg-slate-50 p-4 text-center text-sm font-semibold text-slate-400">暂无公开游记</div>
          ) : (
            <div className="max-h-64 space-y-3 overflow-y-auto pr-1">
              {posts.map((post) => (
                <button
                  key={post.id}
                  type="button"
                  onClick={() => onOpenPost(post)}
                  className="flex w-full gap-3 rounded-[22px] bg-slate-50 p-3 text-left active:scale-[0.99]"
                >
                  <img src={post.images?.[0] || post.coverImage || fallbackTravelImage} alt={post.title} className="h-20 w-20 rounded-2xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <h4 className="line-clamp-2 text-sm font-bold leading-snug text-slate-950">{post.title}</h4>
                    <p className="mt-2 truncate text-xs font-semibold text-slate-400">{post.location}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
