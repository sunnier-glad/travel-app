import { Bookmark, Heart, Images, MapPin, Users } from "lucide-react";
import type { TravelPost } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

interface PostCardProps {
  key?: string;
  post: TravelPost;
  onOpen: (post: TravelPost) => void;
  onOpenAuthor: (post: TravelPost) => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
}

const fallbackTravelImage =
  "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80";
export function PostCard({ post, onOpen, onOpenAuthor, onLike, onCollect }: PostCardProps) {
  const postImages = post.images?.length ? post.images : [post.coverImage].filter(Boolean);
  const previewImage = postImages[0] || fallbackTravelImage;

  return (
    <article className="break-inside-avoid overflow-hidden rounded-[22px] bg-white shadow-sm ring-1 ring-slate-200/70">
      <button type="button" onClick={() => onOpen(post)} className="block w-full text-left">
        <div className="relative">
          <img src={previewImage} alt={post.title} className="aspect-[4/5] w-full object-cover" loading="lazy" />
          {postImages.length > 1 ? (
            <span className="absolute right-2 top-2 flex items-center gap-1 rounded-full bg-slate-950/75 px-2 py-1 text-[10px] font-bold text-white backdrop-blur">
              <Images className="h-3 w-3" />
              {postImages.length}
            </span>
          ) : null}
          {post.isRecruiting ? (
            <span className={`absolute left-2 top-2 flex items-center gap-1 rounded-full px-2 py-1 text-[10px] font-bold text-white shadow-sm ${post.tripMateIsFull ? "bg-slate-500" : "bg-emerald-500"}`}>
              <Users className="h-3 w-3" />
              {post.tripMateIsFull ? "已招募" : "招募中"}
            </span>
          ) : null}
        </div>
        <div className="space-y-2 p-3">
          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug text-slate-950">{post.title}</h3>
          <p className="line-clamp-2 text-xs leading-relaxed text-slate-500">{post.excerpt}</p>
          <div className="flex items-center gap-1 text-[11px] text-slate-400">
            <MapPin className="h-3.5 w-3.5" />
            <span className="truncate">{post.location}</span>
          </div>
        </div>
      </button>
      <div className="flex items-center justify-between px-3 pb-3">
        <button type="button" onClick={() => onOpenAuthor(post)} className="flex min-w-0 items-center gap-2 rounded-full pr-2 active:scale-95">
          <img
            src={getDisplayAvatar(post.author.avatar)}
            alt={post.author.name}
            onError={(event) => {
              event.currentTarget.src = fallbackAvatarImage;
            }}
            className="h-6 w-6 rounded-full object-cover"
          />
          <span className="max-w-20 truncate text-[11px] font-semibold text-slate-500">{post.author.name}</span>
        </button>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="点赞" onClick={() => onLike(post.id)} className="rounded-full p-2 active:scale-95">
            <Heart className={`h-4 w-4 ${post.liked ? "fill-rose-500 text-rose-500" : "text-slate-400"}`} />
          </button>
          <button type="button" aria-label="收藏" onClick={() => onCollect(post.id)} className="rounded-full p-2 active:scale-95">
            <Bookmark className={`h-4 w-4 ${post.collected ? "fill-slate-900 text-slate-900" : "text-slate-400"}`} />
          </button>
        </div>
      </div>
    </article>
  );
}
