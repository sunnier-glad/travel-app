import { Bell, MapPin, Search, X } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "../components/EmptyState";
import { IconButton } from "../components/IconButton";
import { PostCard } from "../components/PostCard";
import { SegmentedControl } from "../components/SegmentedControl";
import { categories } from "../data";
import { useBackLayer } from "../navigation/useBackLayer";
import type { Destination, TravelPost } from "../types";

interface HomeScreenProps {
  posts: TravelPost[];
  destinations: Destination[];
  activeCategory: string;
  activeDestinationId: string | null;
  onCategoryChange: (category: string) => void;
  onOpenDestination: (destinationId: string) => void;
  onClearDestination: () => void;
  onSearch: (query: string) => Promise<TravelPost[]>;
  onOpenPost: (post: TravelPost) => void;
  onOpenAuthor: (post: TravelPost) => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
}

export function HomeScreen({
  posts,
  destinations,
  activeCategory,
  activeDestinationId,
  onCategoryChange,
  onOpenDestination,
  onClearDestination,
  onSearch,
  onOpenPost,
  onOpenAuthor,
  onLike,
  onCollect
}: HomeScreenProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<TravelPost[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const destination = destinations.find((item) => item.id === activeDestinationId || item.name === activeDestinationId);

  useBackLayer("home-search", searchOpen, () => setSearchOpen(false), 70);

  const runSearch = async () => {
    const query = searchQuery.trim();
    if (!query) {
      setSearchResults([]);
      return;
    }
    setIsSearching(true);
    try {
      setSearchResults(await onSearch(query));
    } finally {
      setIsSearching(false);
    }
  };

  return (
    <main className="safe-page">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">旅行社区</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">心途</h1>
        </div>
        <div className="flex gap-2">
          <IconButton label="搜索" onClick={() => setSearchOpen(true)}>
            <Search className="h-5 w-5" />
          </IconButton>
          <IconButton label="通知">
            <Bell className="h-5 w-5" />
          </IconButton>
        </div>
      </header>

      <SegmentedControl options={categories} value={activeCategory} onChange={onCategoryChange} />

      {destination ? (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
          <span className="text-sm font-semibold">目的地：{destination.name}</span>
          <button type="button" aria-label="清除目的地筛选" onClick={onClearDestination} className="rounded-full p-1 active:scale-95">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <section className="mt-5">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-slate-400">目的地</p>
            <h2 className="text-lg font-extrabold text-slate-950">发现目的地</h2>
          </div>
          <span className="text-xs font-bold text-slate-400">{destinations.length} 个推荐</span>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {destinations.map((item) => {
            const count =
              posts.filter((post) => post.destinationId === item.id || post.destinationId === item.name || post.destination === item.name).length ||
              item.postCount;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenDestination(item.id)}
                className="w-[78%] max-w-[320px] shrink-0 overflow-hidden rounded-[28px] bg-white text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99]"
              >
                <img src={item.coverImage} alt={item.name} className="h-32 w-full object-cover" />
                <div className="space-y-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="truncate text-xl font-extrabold text-slate-950">{item.name}</h3>
                      <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-slate-500">{item.subtitle}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{count} 篇</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {item.tags.map((tag) => (
                      <span key={tag} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-500">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-xs font-semibold text-slate-400">
                    <MapPin className="h-4 w-4" />
                    <span>查看相关游记</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="mt-5 columns-2 gap-3 space-y-3">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} onOpen={onOpenPost} onOpenAuthor={onOpenAuthor} onLike={onLike} onCollect={onCollect} />
        ))}
      </section>

      {posts.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="暂无游记" description="换个筛选条件，或发布你的第一篇旅行笔记。" />
        </div>
      ) : null}

      {searchOpen ? (
        <div className="fixed inset-0 z-[70] grid place-items-start bg-slate-950/35 px-4 pt-[calc(env(safe-area-inset-top)+24px)] backdrop-blur-sm">
          <section className="mx-auto flex max-h-[78vh] w-full max-w-[430px] flex-col rounded-[30px] bg-white p-4 shadow-2xl ring-1 ring-slate-200">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-950">搜索游记</h2>
              <button type="button" onClick={() => setSearchOpen(false)} aria-label="关闭搜索" className="grid h-9 w-9 place-items-center rounded-full bg-slate-100 text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex gap-2 rounded-[24px] bg-slate-100 p-2">
              <input
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") void runSearch();
                }}
                placeholder="搜索标题、地点、作者"
                className="min-h-11 min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-400"
              />
              <button type="button" onClick={() => void runSearch()} disabled={isSearching} className="ios-button bg-slate-950 px-4 text-sm text-white disabled:bg-slate-300">
                搜索
              </button>
            </div>
            <div className="mt-4 min-h-0 flex-1 overflow-y-auto">
              {searchResults.length === 0 ? (
                <div className="rounded-2xl bg-slate-50 p-5 text-center text-sm font-semibold text-slate-400">
                  {searchQuery.trim() ? "暂无匹配结果。" : "输入关键词搜索旅行笔记。"}
                </div>
              ) : (
                <div className="space-y-3">
                  {searchResults.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => {
                        setSearchOpen(false);
                        onOpenPost(post);
                      }}
                      className="flex w-full gap-3 rounded-[22px] bg-slate-50 p-3 text-left active:scale-[0.99]"
                    >
                      <img src={post.images?.[0] || post.coverImage} alt={post.title} className="h-20 w-20 rounded-2xl object-cover" />
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-950">{post.title}</h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{post.excerpt}</p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      ) : null}
    </main>
  );
}
