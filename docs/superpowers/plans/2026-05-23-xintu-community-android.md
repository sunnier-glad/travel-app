# Xintu Community Android Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the current AI Studio travel demo into a mobile-first Android-compilable travel community prototype with local persistence and a Capacitor Android project.

**Architecture:** Keep the existing Vite React stack, but replace the monolithic demo surface with small React screens, focused components, typed local data, and a single storage layer backed by `localStorage`. Capacitor wraps the built Vite output into an Android project; the Node/Express Gemini server remains only as an optional remote backend reference.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind CSS 4, lucide-react, Capacitor Android, browser `localStorage`.

---

## File Structure

The implementation should create or modify these files:

- Modify `package.json`: rename app, add Capacitor dependencies and scripts.
- Modify `index.html`: set Chinese title, mobile metadata, and remove demo naming.
- Modify `vite.config.ts`: set build output and stable mobile dev host defaults if needed.
- Replace `src/App.tsx`: route app-level state between tabs and detail views.
- Replace `src/data.ts`: readable Chinese seed data with no emoji.
- Modify `src/types.ts`: community app types for posts, comments, destinations, drafts, profile, notifications, and app state.
- Replace `src/index.css`: mobile-first base styles, iPhone-like controls, safe-area support, image fallbacks, and no desktop emulator frame.
- Create `src/storage.ts`: versioned `localStorage` persistence with safe parse and default state merge.
- Create `src/services/ai.ts`: optional remote polish API with offline fallback.
- Create `src/components/BottomNav.tsx`: fixed bottom navigation.
- Create `src/components/IconButton.tsx`: reusable icon-only button with accessible labels.
- Create `src/components/SegmentedControl.tsx`: horizontal filter control.
- Create `src/components/PostCard.tsx`: content-flow post card.
- Create `src/components/EmptyState.tsx`: empty list and offline states.
- Create `src/screens/HomeScreen.tsx`: recommendation feed.
- Create `src/screens/DestinationScreen.tsx`: destination discovery and filtering entry.
- Create `src/screens/PublishScreen.tsx`: editor, draft save, AI polish placeholder, publish action.
- Create `src/screens/MessagesScreen.tsx`: local notifications and mark-read action.
- Create `src/screens/ProfileScreen.tsx`: profile, published posts, collections, draft entry.
- Create `src/screens/PostDetailScreen.tsx`: post reading, comments, like, collect, and comment input.
- Create `src/capacitor-env.d.ts`: optional Capacitor typing shim if TypeScript needs it.
- Create `capacitor.config.ts`: Capacitor app id/name/webDir/server config.
- Create or modify `README.md`: setup, Android build, AI endpoint, and zip contents.
- Create `docs/android-build.md`: step-by-step Android Studio and Gradle notes.
- Output zip: `dist-packages/xintu-android-source.zip`.

Do not edit `.superpowers/` files during implementation. They are brainstorm artifacts ignored by git.

## Task 1: Establish Types, Seed Data, and Storage

**Files:**
- Modify: `src/types.ts`
- Replace: `src/data.ts`
- Create: `src/storage.ts`

- [ ] **Step 1: Replace `src/types.ts` with community app types**

Use this complete shape so all later screens agree on property names:

```ts
export type TabId = "home" | "destinations" | "publish" | "messages" | "profile";

export interface Author {
  id: string;
  name: string;
  avatar: string;
  bio?: string;
}

export interface Comment {
  id: string;
  postId: string;
  authorName: string;
  authorAvatar: string;
  content: string;
  createdAt: string;
}

export interface TravelPost {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  location: string;
  destinationId: string;
  category: string;
  coverImage: string;
  author: Author;
  createdAt: string;
  readCount: number;
  likeCount: number;
  commentCount: number;
  liked: boolean;
  collected: boolean;
}

export interface Destination {
  id: string;
  name: string;
  subtitle: string;
  coverImage: string;
  postCount: number;
  tags: string[];
}

export interface Draft {
  title: string;
  location: string;
  destinationId: string;
  category: string;
  content: string;
  coverImage: string;
  updatedAt: string;
}

export interface UserProfile {
  name: string;
  avatar: string;
  bio: string;
}

export interface AppNotification {
  id: string;
  type: "like" | "comment" | "follow" | "recommendation";
  title: string;
  content: string;
  createdAt: string;
  read: boolean;
}

export interface AppState {
  posts: TravelPost[];
  comments: Comment[];
  destinations: Destination[];
  draft: Draft;
  profile: UserProfile;
  notifications: AppNotification[];
}
```

- [ ] **Step 2: Replace `src/data.ts` with readable seed data**

Create Chinese seed data using the new types. Use no emoji. Include at least 8 posts, 5 destinations, 4 comments, and 4 notifications. Use stable external image URLs already present in the project or public Unsplash URLs. Make sure categories include `推荐`, `城市漫步`, `自然风景`, `公路旅行`, `海岛`.

The exports must be:

```ts
import type { AppState, Draft } from "./types";

export const categories = ["推荐", "城市漫步", "自然风景", "公路旅行", "海岛"] as const;

export const emptyDraft: Draft = {
  title: "",
  location: "",
  destinationId: "dali",
  category: "城市漫步",
  content: "",
  coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
  updatedAt: ""
};

export const initialState: AppState = {
  profile: {
    name: "林清禾",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
    bio: "喜欢在城市边缘散步，也记录慢下来的旅程。"
  },
  draft: emptyDraft,
  destinations: [
    {
      id: "dali",
      name: "大理",
      subtitle: "洱海、古城和山风里的日常",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80",
      postCount: 24,
      tags: ["湖边", "古城", "周末"]
    }
  ],
  posts: [],
  comments: [],
  notifications: []
};
```

Expand the arrays after this scaffold; every post must use a `destinationId` that exists in `destinations`.

- [ ] **Step 3: Create `src/storage.ts`**

Implement versioned persistence:

```ts
import { initialState } from "./data";
import type { AppState } from "./types";

const STORAGE_KEY = "xintu.community.state.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw);
    if (!isRecord(parsed)) return initialState;

    return {
      ...initialState,
      ...parsed,
      posts: Array.isArray(parsed.posts) ? parsed.posts : initialState.posts,
      comments: Array.isArray(parsed.comments) ? parsed.comments : initialState.comments,
      destinations: Array.isArray(parsed.destinations) ? parsed.destinations : initialState.destinations,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : initialState.notifications,
      draft: isRecord(parsed.draft) ? { ...initialState.draft, ...parsed.draft } : initialState.draft,
      profile: isRecord(parsed.profile) ? { ...initialState.profile, ...parsed.profile } : initialState.profile
    } as AppState;
  } catch {
    return initialState;
  }
}

export function saveAppState(state: AppState) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetAppState() {
  localStorage.removeItem(STORAGE_KEY);
}
```

- [ ] **Step 4: Run type check**

Run:

```powershell
npm run lint
```

Expected at this point: it may fail because `App.tsx` still imports old type names. This is acceptable until Task 3 replaces the app shell.

## Task 2: Build Shared UI Components and Mobile Base CSS

**Files:**
- Replace: `src/index.css`
- Create: `src/components/BottomNav.tsx`
- Create: `src/components/IconButton.tsx`
- Create: `src/components/SegmentedControl.tsx`
- Create: `src/components/PostCard.tsx`
- Create: `src/components/EmptyState.tsx`

- [ ] **Step 1: Replace `src/index.css`**

Create a mobile-first stylesheet with these requirements:

```css
@import url("https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@500;600;700&family=Inter:wght@400;500;600;700;800&display=swap");
@import "tailwindcss";

@theme {
  --font-sans: "Inter", "PingFang SC", "Microsoft YaHei", ui-sans-serif, system-ui, sans-serif;
  --font-serif: "Noto Serif SC", "Songti SC", Georgia, serif;
}

* {
  box-sizing: border-box;
}

html {
  background: #f4f4f5;
}

body {
  margin: 0;
  min-width: 320px;
  background: #f4f4f5;
  color: #111827;
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

button,
input,
textarea,
select {
  font: inherit;
}

button {
  -webkit-tap-highlight-color: transparent;
}

.app-shell {
  width: 100%;
  max-width: 480px;
  min-height: 100vh;
  margin: 0 auto;
  background: #f8fafc;
  position: relative;
  overflow-x: hidden;
}

.safe-page {
  min-height: 100vh;
  padding: calc(env(safe-area-inset-top) + 18px) 16px calc(env(safe-area-inset-bottom) + 92px);
}

.ios-button {
  min-height: 44px;
  border-radius: 999px;
  border: 0;
  padding: 0 18px;
  font-weight: 700;
  transition: transform 0.16s ease, background 0.16s ease, opacity 0.16s ease;
}

.ios-button:active {
  transform: scale(0.97);
}

.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
```

- [ ] **Step 2: Create `IconButton.tsx`**

Use lucide icons in icon buttons and require `aria-label`:

```tsx
import type { ButtonHTMLAttributes, ReactNode } from "react";

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  children: ReactNode;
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
```

- [ ] **Step 3: Create `BottomNav.tsx`**

Tabs must be icon plus text, no emoji:

```tsx
import { Bell, Compass, Home, PlusCircle, User } from "lucide-react";
import type { TabId } from "../types";

const tabs = [
  { id: "home", label: "首页", icon: Home },
  { id: "destinations", label: "目的地", icon: Compass },
  { id: "publish", label: "发布", icon: PlusCircle },
  { id: "messages", label: "消息", icon: Bell },
  { id: "profile", label: "我的", icon: User }
] as const;

interface BottomNavProps {
  activeTab: TabId;
  onChange: (tab: TabId) => void;
}

export function BottomNav({ activeTab, onChange }: BottomNavProps) {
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
              className={`flex min-h-14 flex-col items-center justify-center gap-1 rounded-2xl text-[11px] font-semibold transition active:scale-95 ${
                active ? "bg-slate-900 text-white" : "text-slate-500"
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
```

- [ ] **Step 4: Create `SegmentedControl.tsx`**

```tsx
interface SegmentedControlProps {
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
}

export function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  return (
    <div className="hide-scrollbar flex gap-2 overflow-x-auto py-1">
      {options.map((option) => {
        const active = value === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={`h-10 shrink-0 rounded-full px-4 text-sm font-semibold transition active:scale-95 ${
              active ? "bg-slate-950 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200"
            }`}
          >
            {option}
          </button>
        );
      })}
    </div>
  );
}
```

- [ ] **Step 5: Create `PostCard.tsx`**

The card must accept callbacks for open, like, and collect:

```tsx
import { Bookmark, Heart, MapPin } from "lucide-react";
import type { TravelPost } from "../types";

interface PostCardProps {
  post: TravelPost;
  onOpen: (post: TravelPost) => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
}

export function PostCard({ post, onOpen, onLike, onCollect }: PostCardProps) {
  return (
    <article className="break-inside-avoid overflow-hidden rounded-[22px] bg-white shadow-sm ring-1 ring-slate-200/70">
      <button type="button" onClick={() => onOpen(post)} className="block w-full text-left">
        <img src={post.coverImage} alt={post.title} className="aspect-[4/5] w-full object-cover" loading="lazy" />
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
        <div className="flex items-center gap-2">
          <img src={post.author.avatar} alt={post.author.name} className="h-6 w-6 rounded-full object-cover" />
          <span className="max-w-20 truncate text-[11px] font-semibold text-slate-500">{post.author.name}</span>
        </div>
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
```

- [ ] **Step 6: Create `EmptyState.tsx`**

```tsx
import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="rounded-[28px] bg-white px-5 py-8 text-center shadow-sm ring-1 ring-slate-200">
      <h3 className="text-base font-bold text-slate-950">{title}</h3>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}
```

## Task 3: Replace App Shell and Main Screens

**Files:**
- Replace: `src/App.tsx`
- Create: `src/screens/HomeScreen.tsx`
- Create: `src/screens/DestinationScreen.tsx`
- Create: `src/screens/MessagesScreen.tsx`
- Create: `src/screens/ProfileScreen.tsx`

- [ ] **Step 1: Replace `src/App.tsx` with app state orchestration**

Implement the shell with `loadAppState`, `saveAppState`, active tabs, selected post detail, and immutable state updates. Required handlers:

```tsx
import { useEffect, useMemo, useState } from "react";
import { BottomNav } from "./components/BottomNav";
import { HomeScreen } from "./screens/HomeScreen";
import { DestinationScreen } from "./screens/DestinationScreen";
import { PublishScreen } from "./screens/PublishScreen";
import { MessagesScreen } from "./screens/MessagesScreen";
import { ProfileScreen } from "./screens/ProfileScreen";
import { PostDetailScreen } from "./screens/PostDetailScreen";
import { loadAppState, saveAppState } from "./storage";
import type { AppState, Comment, Draft, TabId, TravelPost, UserProfile } from "./types";

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<TabId>("home");
  const [selectedPostId, setSelectedPostId] = useState<string | null>(null);
  const [activeCategory, setActiveCategory] = useState("推荐");
  const [activeDestinationId, setActiveDestinationId] = useState<string | null>(null);

  useEffect(() => {
    saveAppState(state);
  }, [state]);

  const selectedPost = useMemo(
    () => state.posts.find((post) => post.id === selectedPostId) ?? null,
    [selectedPostId, state.posts]
  );

  const toggleLike = (postId: string) => {
    setState((current) => ({
      ...current,
      posts: current.posts.map((post) =>
        post.id === postId
          ? { ...post, liked: !post.liked, likeCount: post.liked ? Math.max(0, post.likeCount - 1) : post.likeCount + 1 }
          : post
      )
    }));
  };

  const toggleCollect = (postId: string) => {
    setState((current) => ({
      ...current,
      posts: current.posts.map((post) => (post.id === postId ? { ...post, collected: !post.collected } : post))
    }));
  };

  const saveDraft = (draft: Draft) => {
    setState((current) => ({ ...current, draft }));
  };

  const publishPost = (post: TravelPost) => {
    setState((current) => ({
      ...current,
      posts: [post, ...current.posts],
      draft: { ...current.draft, title: "", location: "", content: "", updatedAt: "" }
    }));
    setActiveTab("home");
    setActiveCategory("推荐");
  };

  const addComment = (postId: string, content: string) => {
    const trimmed = content.trim();
    if (!trimmed) return;
    const comment: Comment = {
      id: `comment-${Date.now()}`,
      postId,
      authorName: state.profile.name,
      authorAvatar: state.profile.avatar,
      content: trimmed,
      createdAt: "刚刚"
    };
    setState((current) => ({
      ...current,
      comments: [comment, ...current.comments],
      posts: current.posts.map((post) =>
        post.id === postId ? { ...post, commentCount: post.commentCount + 1 } : post
      )
    }));
  };

  const updateProfile = (profile: UserProfile) => {
    setState((current) => ({ ...current, profile }));
  };

  const markAllRead = () => {
    setState((current) => ({
      ...current,
      notifications: current.notifications.map((notification) => ({ ...notification, read: true }))
    }));
  };

  const openDestination = (destinationId: string) => {
    setActiveDestinationId(destinationId);
    setActiveTab("home");
  };

  const renderScreen = () => {
    if (selectedPost) {
      return (
        <PostDetailScreen
          post={selectedPost}
          comments={state.comments.filter((comment) => comment.postId === selectedPost.id)}
          onBack={() => setSelectedPostId(null)}
          onLike={toggleLike}
          onCollect={toggleCollect}
          onAddComment={addComment}
        />
      );
    }

    if (activeTab === "home") {
      return (
        <HomeScreen
          posts={state.posts}
          activeCategory={activeCategory}
          activeDestinationId={activeDestinationId}
          destinations={state.destinations}
          onCategoryChange={(category) => {
            setActiveCategory(category);
            setActiveDestinationId(null);
          }}
          onClearDestination={() => setActiveDestinationId(null)}
          onOpenPost={(post) => setSelectedPostId(post.id)}
          onLike={toggleLike}
          onCollect={toggleCollect}
        />
      );
    }

    if (activeTab === "destinations") {
      return <DestinationScreen destinations={state.destinations} posts={state.posts} onOpenDestination={openDestination} />;
    }

    if (activeTab === "publish") {
      return (
        <PublishScreen
          draft={state.draft}
          profile={state.profile}
          destinations={state.destinations}
          onSaveDraft={saveDraft}
          onPublish={publishPost}
        />
      );
    }

    if (activeTab === "messages") {
      return <MessagesScreen notifications={state.notifications} onMarkAllRead={markAllRead} />;
    }

    return (
      <ProfileScreen
        profile={state.profile}
        posts={state.posts}
        draft={state.draft}
        onUpdateProfile={updateProfile}
        onOpenPost={(post) => setSelectedPostId(post.id)}
        onGoPublish={() => setActiveTab("publish")}
      />
    );
  };

  return (
    <div className="app-shell">
      {renderScreen()}
      {!selectedPost ? <BottomNav activeTab={activeTab} onChange={setActiveTab} /> : null}
    </div>
  );
}
```

- [ ] **Step 2: Create `HomeScreen.tsx`**

Filter by category and optional destination. Show a two-column feed:

```tsx
import { Bell, Search, X } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { IconButton } from "../components/IconButton";
import { PostCard } from "../components/PostCard";
import { SegmentedControl } from "../components/SegmentedControl";
import { categories } from "../data";
import type { Destination, TravelPost } from "../types";

interface HomeScreenProps {
  posts: TravelPost[];
  destinations: Destination[];
  activeCategory: string;
  activeDestinationId: string | null;
  onCategoryChange: (category: string) => void;
  onClearDestination: () => void;
  onOpenPost: (post: TravelPost) => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
}

export function HomeScreen(props: HomeScreenProps) {
  const destination = props.destinations.find((item) => item.id === props.activeDestinationId);
  const filtered = props.posts.filter((post) => {
    const categoryMatch = props.activeCategory === "推荐" || post.category === props.activeCategory;
    const destinationMatch = !props.activeDestinationId || post.destinationId === props.activeDestinationId;
    return categoryMatch && destinationMatch;
  });

  return (
    <main className="safe-page">
      <header className="mb-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Travel Community</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-slate-950">心途</h1>
        </div>
        <div className="flex gap-2">
          <IconButton label="搜索"><Search className="h-5 w-5" /></IconButton>
          <IconButton label="通知"><Bell className="h-5 w-5" /></IconButton>
        </div>
      </header>
      <SegmentedControl options={categories} value={props.activeCategory} onChange={props.onCategoryChange} />
      {destination ? (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-slate-900 px-4 py-3 text-white">
          <span className="text-sm font-semibold">正在浏览：{destination.name}</span>
          <button type="button" aria-label="清除目的地筛选" onClick={props.onClearDestination} className="rounded-full p-1 active:scale-95">
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}
      <section className="mt-5 columns-2 gap-3 space-y-3">
        {filtered.map((post) => (
          <PostCard key={post.id} post={post} onOpen={props.onOpenPost} onLike={props.onLike} onCollect={props.onCollect} />
        ))}
      </section>
      {filtered.length === 0 ? (
        <EmptyState title="还没有相关游记" description="换一个分类看看，或者发布你的第一篇旅途记录。" />
      ) : null}
    </main>
  );
}
```

- [ ] **Step 3: Create `DestinationScreen.tsx`**

Show destination cards and call `onOpenDestination(id)`:

```tsx
import { MapPin } from "lucide-react";
import type { Destination, TravelPost } from "../types";

interface DestinationScreenProps {
  destinations: Destination[];
  posts: TravelPost[];
  onOpenDestination: (destinationId: string) => void;
}

export function DestinationScreen({ destinations, posts, onOpenDestination }: DestinationScreenProps) {
  return (
    <main className="safe-page">
      <header className="mb-5">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Destinations</p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-950">目的地</h1>
      </header>
      <div className="space-y-4">
        {destinations.map((destination) => {
          const count = posts.filter((post) => post.destinationId === destination.id).length || destination.postCount;
          return (
            <button
              key={destination.id}
              type="button"
              onClick={() => onOpenDestination(destination.id)}
              className="w-full overflow-hidden rounded-[28px] bg-white text-left shadow-sm ring-1 ring-slate-200 active:scale-[0.99]"
            >
              <img src={destination.coverImage} alt={destination.name} className="h-36 w-full object-cover" />
              <div className="space-y-3 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-xl font-extrabold text-slate-950">{destination.name}</h2>
                    <p className="mt-1 text-sm text-slate-500">{destination.subtitle}</p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-600">{count} 篇</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {destination.tags.map((tag) => (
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
    </main>
  );
}
```

- [ ] **Step 4: Create `MessagesScreen.tsx` and `ProfileScreen.tsx`**

Messages must render unread state and mark all read. Profile must edit name and bio inline, show published and collected counts, and expose draft status. Use the same iPhone-like button classes from CSS.

Required exported component signatures:

```tsx
export function MessagesScreen({
  notifications,
  onMarkAllRead
}: {
  notifications: AppNotification[];
  onMarkAllRead: () => void;
}) { /* implementation */ }
```

```tsx
export function ProfileScreen({
  profile,
  posts,
  draft,
  onUpdateProfile,
  onOpenPost,
  onGoPublish
}: {
  profile: UserProfile;
  posts: TravelPost[];
  draft: Draft;
  onUpdateProfile: (profile: UserProfile) => void;
  onOpenPost: (post: TravelPost) => void;
  onGoPublish: () => void;
}) { /* implementation */ }
```

Implement these fully with controlled inputs for profile editing. Do not leave the function bodies as comments.

## Task 4: Publish Flow, AI Placeholder, and Post Detail

**Files:**
- Create: `src/services/ai.ts`
- Create: `src/screens/PublishScreen.tsx`
- Create: `src/screens/PostDetailScreen.tsx`

- [ ] **Step 1: Create `src/services/ai.ts`**

```ts
interface PolishRequest {
  title: string;
  location: string;
  content: string;
}

interface PolishResult {
  ok: boolean;
  text: string;
  message: string;
}

const endpoint = import.meta.env.VITE_AI_API_BASE_URL;

export async function polishTravelNote(request: PolishRequest): Promise<PolishResult> {
  const original = request.content.trim();
  if (!original) {
    return { ok: false, text: "", message: "请先写下一段游记内容。" };
  }

  if (!endpoint) {
    return {
      ok: false,
      text: original,
      message: "当前未配置 AI 服务地址，已保留原文。"
    };
  }

  try {
    const response = await fetch(`${endpoint.replace(/\/$/, "")}/api/polish-journal`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request)
    });
    const data = await response.json();
    if (data?.success && typeof data.polishedText === "string") {
      return { ok: true, text: data.polishedText, message: "已完成润色。" };
    }
    return { ok: false, text: original, message: "AI 服务暂时不可用，已保留原文。" };
  } catch {
    return { ok: false, text: original, message: "AI 服务连接失败，已保留原文。" };
  }
}
```

- [ ] **Step 2: Create `PublishScreen.tsx`**

Publish screen must:

- Load from `draft` prop into local form state.
- Save draft with `onSaveDraft`.
- Call `polishTravelNote` for AI placeholder.
- Create a `TravelPost` with `id: post-${Date.now()}`, profile as author, zero counts, `liked: false`, `collected: false`.
- Require title and content before publishing.
- Use no emoji in messages or buttons.

Required signature:

```tsx
export function PublishScreen({
  draft,
  profile,
  destinations,
  onSaveDraft,
  onPublish
}: {
  draft: Draft;
  profile: UserProfile;
  destinations: Destination[];
  onSaveDraft: (draft: Draft) => void;
  onPublish: (post: TravelPost) => void;
}) { /* implementation */ }
```

- [ ] **Step 3: Create `PostDetailScreen.tsx`**

Detail screen must:

- Hide bottom nav by being selected-post mode in `App.tsx`.
- Use back button with `ArrowLeft`.
- Show cover, title, location, author, content, stats.
- Support like and collect buttons.
- Render comments for the current post.
- Add new comment with controlled input.

Required signature:

```tsx
export function PostDetailScreen({
  post,
  comments,
  onBack,
  onLike,
  onCollect,
  onAddComment
}: {
  post: TravelPost;
  comments: Comment[];
  onBack: () => void;
  onLike: (postId: string) => void;
  onCollect: (postId: string) => void;
  onAddComment: (postId: string, content: string) => void;
}) { /* implementation */ }
```

## Task 5: Capacitor Android Project and Documentation

**Files:**
- Modify: `package.json`
- Modify: `index.html`
- Modify: `vite.config.ts`
- Create: `capacitor.config.ts`
- Create: `docs/android-build.md`
- Replace: `README.md`
- Create: Android project via Capacitor command into `android/`

- [ ] **Step 1: Add Capacitor dependencies and scripts**

Run:

```powershell
npm install @capacitor/core @capacitor/cli @capacitor/android
```

Then update `package.json` scripts:

```json
{
  "scripts": {
    "dev": "tsx server.ts",
    "dev:web": "vite --host 0.0.0.0",
    "build": "vite build && esbuild server.ts --bundle --platform=node --format=cjs --packages=external --sourcemap --outfile=dist/server.cjs",
    "build:web": "vite build",
    "start": "node dist/server.cjs",
    "android:add": "cap add android",
    "android:sync": "npm run build:web && cap sync android",
    "android:open": "cap open android",
    "lint": "tsc --noEmit"
  }
}
```

Keep existing dependencies unless they are unused and cause build errors. Do not remove `server.ts`.

- [ ] **Step 2: Create `capacitor.config.ts`**

```ts
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.xintu.community",
  appName: "心途",
  webDir: "dist",
  bundledWebRuntime: false
};

export default config;
```

- [ ] **Step 3: Update `index.html`**

Set:

```html
<html lang="zh-CN">
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<meta name="theme-color" content="#f8fafc" />
<title>心途</title>
```

Remove Material Symbols stylesheet if no remaining code uses `material-symbols-outlined`.

- [ ] **Step 4: Generate Android project**

Run:

```powershell
npm run build:web
npx cap add android
npm run android:sync
```

Expected:

- `android/` directory exists.
- `android/app/src/main/assets/public/` contains built web assets.
- If `cap add android` says Android already exists, run only `npm run android:sync`.

- [ ] **Step 5: Replace README and add Android docs**

README must include:

- Project purpose.
- Commands: `npm install`, `npm run dev:web`, `npm run build:web`, `npm run android:sync`, `npm run android:open`.
- AI endpoint config: `VITE_AI_API_BASE_URL`.
- Note that no APK is included.
- Note that Android Studio/SDK is required to build APK.

`docs/android-build.md` must include:

- Install Node.js and Android Studio.
- Run `npm install`.
- Run `npm run android:sync`.
- Open Android Studio using `npm run android:open`.
- Build APK from Android Studio or use Gradle if configured.
- Explain that AI polish needs a deployed backend URL.

## Task 6: Verification and Zip Packaging

**Files:**
- Create: `dist-packages/xintu-android-source.zip`
- Modify docs only if verification finds missing instructions.

- [ ] **Step 1: Run TypeScript check**

Run:

```powershell
npm run lint
```

Expected: exit code 0.

- [ ] **Step 2: Run frontend build**

Run:

```powershell
npm run build:web
```

Expected: Vite build succeeds and `dist/` is generated.

- [ ] **Step 3: Run local browser verification**

Run:

```powershell
npm run dev:web
```

Open the local Vite URL in a browser. Verify:

- 首页 loads with readable Chinese and no emoji.
- Bottom tabs switch pages.
- Like and collect update UI.
- Detail page opens and closes.
- Comment can be added.
- Publish validates required fields.
- Draft saves and persists after refresh.
- Published post appears in 首页.
- Profile edit persists after refresh.

- [ ] **Step 4: Run Capacitor sync**

Run:

```powershell
npm run android:sync
```

Expected: web assets sync into `android/`.

- [ ] **Step 5: Try Android Gradle build if environment allows**

Run from `android/`:

```powershell
.\gradlew.bat assembleDebug
```

Expected if Java/Android SDK are installed: Gradle build succeeds. If environment is missing SDK/JDK, record the exact error in final notes and keep the Android Studio build instructions.

- [ ] **Step 6: Create source zip**

Create `dist-packages/` and zip the project while excluding:

- `node_modules/`
- `.superpowers/`
- `dist-packages/`
- `.env`
- `.env.local`
- transient logs

PowerShell command:

```powershell
New-Item -ItemType Directory -Force -Path dist-packages | Out-Null
$zip = "dist-packages/xintu-android-source.zip"
if (Test-Path $zip) { Remove-Item $zip }
Get-ChildItem -Force | Where-Object { $_.Name -notin @("node_modules", ".superpowers", "dist-packages", ".env", ".env.local") } | Compress-Archive -DestinationPath $zip
```

After zipping, inspect:

```powershell
Get-Item dist-packages/xintu-android-source.zip
```

Expected: zip exists and has non-zero length.

## Subagent Execution Split

After the user approves this plan, use subagents with non-overlapping responsibilities:

- Explorer agent: read existing app and report exact build risks, no file edits.
- Worker A, frontend data and UI: owns `src/types.ts`, `src/data.ts`, `src/storage.ts`, `src/index.css`, `src/components/*`.
- Worker B, screens: owns `src/App.tsx`, `src/screens/*`, `src/services/ai.ts`.
- Worker C, Android/docs: owns `package.json`, `index.html`, `vite.config.ts`, `capacitor.config.ts`, `README.md`, `docs/android-build.md`, `android/`.

Workers are not alone in the codebase. They must not revert edits made by others, and they must adapt their implementation to accommodate other workers' changes. Main Codex reviews, integrates, runs verification, and creates the zip.

## Self-Review

- Spec coverage: The plan covers community content feed, bottom tabs, readable Chinese, local persistence, AI placeholder, Android Capacitor project, docs, verification, and zip delivery.
- Placeholder scan: Implementation tasks provide concrete paths, signatures, commands, and expected outcomes. The two screen tasks that allow implementation freedom still specify complete exported signatures and required behaviors.
- Type consistency: All screen props use `AppState`, `TravelPost`, `Comment`, `Draft`, `Destination`, `UserProfile`, `AppNotification`, and `TabId` from `src/types.ts`.
- Known limitation: This workspace is not a git repository, so commit steps are omitted intentionally.
