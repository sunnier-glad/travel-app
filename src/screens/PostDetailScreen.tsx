import { ArrowLeft, Bookmark, CalendarDays, Eye, Heart, MapPin, MessageCircle, Send, Users, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useBackLayer } from "../navigation/useBackLayer";
import { PostImageLightbox } from "../components/PostImageLightbox";
import type { Comment as TravelComment, TravelPost, TripMateOverview } from "../types";
import { fallbackAvatarImage, getDisplayAvatar } from "../utils/mediaUrl";

export function PostDetailScreen({
  post,
  comments,
  onBack,
  onLike,
  onCollect,
  onOpenAuthor,
  onAddComment,
  currentUserId,
  tripMateRequests,
  onApplyTripMate
}: {
  post: TravelPost;
  comments: TravelComment[];
  onBack: () => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
  onOpenAuthor: (post: TravelPost) => void;
  onAddComment: (postId: string, content: string) => Promise<void> | void;
  currentUserId: string;
  tripMateRequests: TripMateOverview;
  onApplyTripMate: (postId: string, message: string) => Promise<void> | void;
}) {
  const [commentText, setCommentText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [applyMessage, setApplyMessage] = useState("");
  const [isApplying, setIsApplying] = useState(false);
  const [applyStatus, setApplyStatus] = useState("");
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [isLightboxOpen, setIsLightboxOpen] = useState(false);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const postImages = post.images?.length ? post.images : [post.coverImage].filter(Boolean);
  const isOwnPost = post.author.id === currentUserId;
  const existingTripMateRequest = tripMateRequests.sent.find((request) => request.post.id === post.id);
  const canApplyTripMate = Boolean(post.isRecruiting && !post.tripMateIsFull && !isOwnPost && !existingTripMateRequest);

  useBackLayer("post-detail-lightbox", isLightboxOpen, () => setIsLightboxOpen(false), 90);
  useBackLayer("post-detail-tripmate-apply", isApplyOpen, () => setIsApplyOpen(false), 80);

  useEffect(() => {
    setActiveImageIndex(0);
    const container = carouselRef.current;
    if (container) container.scrollTo({ left: 0, behavior: "auto" });
  }, [post.id, post.coverImage, post.images]);

  const submitComment = async () => {
    const trimmed = commentText.trim();
    if (!trimmed || isSubmitting) return;
    setIsSubmitting(true);
    await onAddComment(post.id, trimmed);
    setCommentText("");
    setIsSubmitting(false);
  };

  const submitTripMateRequest = async () => {
    if (isApplying) return;
    setIsApplying(true);
    setApplyStatus("");
    try {
      await onApplyTripMate(post.id, applyMessage);
      setApplyStatus("同行申请已发送。");
      setApplyMessage("");
      window.setTimeout(() => setIsApplyOpen(false), 700);
    } catch (error) {
      setApplyStatus(error instanceof Error ? error.message : "申请失败。");
    } finally {
      setIsApplying(false);
    }
  };

  const handleCarouselScroll = () => {
    const container = carouselRef.current;
    if (!container || container.clientWidth === 0) return;
    setActiveImageIndex(Math.round(container.scrollLeft / container.clientWidth));
  };

  const scrollToImage = (index: number) => {
    const container = carouselRef.current;
    if (!container) return;
    container.scrollTo({ left: container.clientWidth * index, behavior: "smooth" });
    setActiveImageIndex(index);
  };

  return (
    <main className="min-h-screen bg-white pb-[calc(env(safe-area-inset-bottom)+20px)]">
      <div className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex max-w-[480px] items-center justify-between p-4 pt-[calc(env(safe-area-inset-top)+14px)]">
        <button
          type="button"
          aria-label="返回"
          onClick={onBack}
          className="pointer-events-auto grid h-11 w-11 place-items-center rounded-full bg-white/90 text-slate-800 shadow-sm ring-1 ring-slate-200 backdrop-blur transition active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div className="pointer-events-auto flex gap-2">
          <button
            type="button"
            aria-label={post.liked ? "取消点赞" : "点赞"}
            onClick={() => onLike(post.id)}
            className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-slate-800 shadow-sm ring-1 ring-slate-200 backdrop-blur transition active:scale-95"
          >
            <Heart className={`h-5 w-5 ${post.liked ? "fill-rose-500 text-rose-500" : ""}`} />
          </button>
          <button
            type="button"
            aria-label={post.collected ? "取消收藏" : "收藏"}
            onClick={() => onCollect(post.id)}
            className="grid h-11 w-11 place-items-center rounded-full bg-white/90 text-slate-800 shadow-sm ring-1 ring-slate-200 backdrop-blur transition active:scale-95"
          >
            <Bookmark className={`h-5 w-5 ${post.collected ? "fill-slate-950 text-slate-950" : "text-slate-800"}`} />
          </button>
        </div>
      </div>

      <div className="relative">
        <div
          ref={carouselRef}
          onScroll={handleCarouselScroll}
          className="flex h-[46vh] min-h-80 snap-x snap-mandatory overflow-x-auto scroll-smooth"
        >
          {postImages.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => {
                setActiveImageIndex(index);
                setIsLightboxOpen(true);
              }}
              className="h-full w-full shrink-0 snap-center"
            >
              <img src={image} alt={`${post.title} 图片 ${index + 1}`} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>

        {postImages.length > 1 ? (
          <>
            <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-slate-950/70 px-3 py-1 text-xs font-bold text-white backdrop-blur">
              {activeImageIndex + 1} / {postImages.length}
            </div>
            <div className="absolute inset-x-0 bottom-12 flex justify-center gap-1.5">
              {postImages.map((image, index) => (
                <button
                  key={`dot-${image}-${index}`}
                  type="button"
                  onClick={() => scrollToImage(index)}
                  aria-label={`查看第 ${index + 1} 张图片`}
                  className={`h-1.5 rounded-full transition ${index === activeImageIndex ? "w-6 bg-white" : "w-1.5 bg-white/60"}`}
                />
              ))}
            </div>
          </>
        ) : null}
      </div>

      <article className="relative -mt-8 rounded-t-[32px] bg-white px-5 pt-6">
        <div className="mb-3 flex items-center gap-1 text-sm font-semibold text-slate-500">
          <MapPin className="h-4 w-4" />
          <span>{post.location}</span>
        </div>
        <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-slate-950">{post.title}</h1>

        <div className="mt-5 flex items-center justify-between gap-3 border-b border-slate-100 pb-5">
          <button type="button" onClick={() => onOpenAuthor(post)} className="flex min-w-0 items-center gap-3 text-left active:scale-[0.99]">
            <img
              src={getDisplayAvatar(post.author.avatar)}
              alt={post.author.name}
              onError={(event) => {
                event.currentTarget.src = fallbackAvatarImage;
              }}
              className="h-11 w-11 rounded-full object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-950">{post.author.name}</p>
              <p className="text-xs font-semibold text-slate-400">{post.createdAt}</p>
            </div>
          </button>
          <div className="flex shrink-0 items-center gap-3 text-xs font-semibold text-slate-400">
            <span className="flex items-center gap-1">
              <Eye className="h-4 w-4" />
              {post.readCount}
            </span>
            <span className="flex items-center gap-1">
              <Heart className="h-4 w-4" />
              {post.likeCount}
            </span>
          </div>
        </div>

        <div className="whitespace-pre-line py-6 text-base leading-8 text-slate-700">{post.content}</div>

        {post.isRecruiting ? (
          <section className="mb-6 rounded-[28px] bg-slate-50 p-4 ring-1 ring-slate-100">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                  <Users className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-950">寻找旅伴</h2>
                  <p className="text-xs font-semibold text-slate-400">对路线感兴趣可以申请同行</p>
                </div>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold text-white ${post.tripMateIsFull ? "bg-slate-500" : "bg-emerald-500"}`}>
                {post.tripMateIsFull ? "已招募" : "招募中"}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl bg-white p-3">
                <p className="text-xs font-bold text-slate-400">出发时间</p>
                <p className="mt-1 font-bold text-slate-950">{post.tripStartDate || "待定"}</p>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <p className="text-xs font-bold text-slate-400">预计人数</p>
                <p className="mt-1 font-bold text-slate-950">{post.tripPeopleLimit || "不限"}</p>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <p className="text-xs font-bold text-slate-400">预算</p>
                <p className="mt-1 font-bold text-slate-950">{post.tripBudget || "可沟通"}</p>
              </div>
              <div className="rounded-2xl bg-white p-3">
                <p className="text-xs font-bold text-slate-400">偏好</p>
                <p className="mt-1 line-clamp-2 font-bold text-slate-950">{post.tripPreference || "轻松同行"}</p>
              </div>
            </div>
            {!isOwnPost ? (
              <button
                type="button"
                onClick={() => setIsApplyOpen(true)}
                disabled={!canApplyTripMate}
                className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-slate-950 text-sm font-bold text-white active:scale-[0.99] disabled:bg-slate-200 disabled:text-slate-400"
              >
                <CalendarDays className="h-4 w-4" />
                {post.tripMateIsFull ? "已招募" : existingTripMateRequest ? `已${existingTripMateRequest.status === "pending" ? "申请，等待通过" : existingTripMateRequest.status === "accepted" ? "通过" : "处理"}` : "申请同行"}
              </button>
            ) : null}
          </section>
        ) : null}
      </article>

      <section className="px-5">
        <div className="mb-3 flex items-center gap-2">
          <MessageCircle className="h-5 w-5 text-slate-500" />
          <h2 className="text-base font-bold text-slate-950">评论 {comments.length}</h2>
        </div>

        <div className="mb-4 flex items-center gap-2 rounded-[24px] bg-slate-100 p-2">
          <input
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") void submitComment();
            }}
            placeholder="写下你的看法"
            className="min-h-11 flex-1 bg-transparent px-3 text-sm text-slate-900 outline-none placeholder:text-slate-400"
          />
          <button
            type="button"
            aria-label="发送评论"
            onClick={() => void submitComment()}
            disabled={isSubmitting}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-slate-950 text-white transition active:scale-95 disabled:bg-slate-300"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3">
          {comments.length === 0 ? (
            <div className="rounded-[24px] bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">
              暂无评论，来写下第一条回应。
            </div>
          ) : (
            comments.map((comment) => (
              <article key={comment.id} className="flex gap-3 rounded-[24px] bg-slate-50 p-4">
                <img
                  src={getDisplayAvatar(comment.authorAvatar)}
                  alt={comment.authorName}
                  onError={(event) => {
                    event.currentTarget.src = fallbackAvatarImage;
                  }}
                  className="h-9 w-9 rounded-full object-cover"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-slate-950">{comment.authorName}</h3>
                    <span className="shrink-0 text-xs font-semibold text-slate-400">{comment.createdAt}</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{comment.content}</p>
                </div>
              </article>
            ))
          )}
        </div>
      </section>

      {isApplyOpen ? (
        <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/45 px-5 backdrop-blur-sm">
          <section className="w-full max-w-[420px] rounded-[30px] bg-white p-5 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-400">结伴同行</p>
                <h2 className="text-lg font-extrabold text-slate-950">申请加入这段旅程</h2>
              </div>
              <button type="button" onClick={() => setIsApplyOpen(false)} aria-label="关闭申请同行" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <label className="block">
              <span className="mb-2 block text-xs font-bold text-slate-400">申请留言</span>
              <textarea
                value={applyMessage}
                onChange={(event) => setApplyMessage(event.target.value)}
                placeholder="简单介绍你的时间、预算或同行想法"
                className="h-28 w-full resize-none rounded-3xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm leading-relaxed text-slate-900 outline-none focus:border-slate-400"
              />
            </label>
            {applyStatus ? <p className="mt-3 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold text-white">{applyStatus}</p> : null}
            <button
              type="button"
              onClick={() => void submitTripMateRequest()}
              disabled={isApplying}
              className="mt-4 h-12 w-full rounded-2xl bg-slate-950 text-sm font-bold text-white active:scale-[0.99] disabled:bg-slate-300"
            >
              {isApplying ? "发送中" : "发送申请"}
            </button>
          </section>
        </div>
      ) : null}

      {isLightboxOpen ? (
        <PostImageLightbox
          images={postImages}
          activeIndex={activeImageIndex}
          onIndexChange={setActiveImageIndex}
          onClose={() => setIsLightboxOpen(false)}
        />
      ) : null}
    </main>
  );
}
