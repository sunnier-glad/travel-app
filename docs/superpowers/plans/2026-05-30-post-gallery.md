# Post Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade posts to support a polished multi-image publishing flow with ordered cover images, top-of-detail carousel, and full-screen gallery viewing.

**Architecture:** Reuse the existing `coverImage + images + PostImage` data model, but formalize publishing and rendering rules around `images[0]` as the canonical cover. Keep backend persistence compatible, extract publish-page image editing into a focused component, and add a separate full-screen gallery layer for detail viewing.

**Tech Stack:** React 19 + TypeScript + Vite, Capacitor Android, Express, Prisma/MySQL, existing `PostImage` backend model, lucide-react.

---

## File Structure

**Create**

- `D:\ShiXiZunBei\手机端\心途\src\components\PostImageEditor.tsx` — reusable publish-page image list editor with add/remove/reorder behavior.
- `D:\ShiXiZunBei\手机端\心途\src\components\PostImageLightbox.tsx` — full-screen image viewer for post detail pages.
- `D:\ShiXiZunBei\手机端\心途\src\components\PostImageEditor.test.ts` — focused behavior tests for image reordering and minimum real-image counting.

**Modify**

- `D:\ShiXiZunBei\手机端\心途\src\screens\PublishScreen.tsx` — integrate `PostImageEditor`, enforce 3-9 real image rule for publishing, and keep drafts compatible.
- `D:\ShiXiZunBei\手机端\心途\src\screens\PostDetailScreen.tsx` — replace thumbnail-only switching with horizontal image carousel plus lightbox entry.
- `D:\ShiXiZunBei\手机端\心途\src\api\posts.ts` — keep normalization stable and ensure ordered `images` behavior is explicit.
- `D:\ShiXiZunBei\手机端\心途\src\components\PostCard.tsx` — ensure cover uses `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\src\screens\HomeScreen.tsx` — ensure destination/post list cards use `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\src\screens\ProfileScreen.tsx` — keep user post and collection cards on `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\src\components\UserProfileModal.tsx` — keep user profile post cards on `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\src\components\TripMateRequestsModal.tsx` — keep trip-mate cards on `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\server\src\routes\posts.ts` — clarify ordered image persistence and keep cover in sync with `images[0]`.
- `D:\ShiXiZunBei\手机端\心途\server\src\schemas\posts.ts` — tighten `imageUrls` max-length validation without breaking old compatibility.

**Test**

- `D:\ShiXiZunBei\手机端\心途\src\components\PostImageEditor.test.ts`
- Reuse `D:\ShiXiZunBei\手机端\心途\server\src\scripts\check-api.ts` if helpful for manual API smoke checks.

---

### Task 1: Publish Image Editor and Ordering Rules

**Files:**
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\PostImageEditor.tsx`
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\PostImageEditor.test.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\PublishScreen.tsx`

- [ ] **Step 1: Write the failing image-editor test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { countRealImages, moveImageLeft, moveImageRight } from "./PostImageEditor";

test("moveImageLeft promotes the selected image into cover position", () => {
  const images = ["a.jpg", "b.jpg", "c.jpg"];
  assert.deepEqual(moveImageLeft(images, 1), ["b.jpg", "a.jpg", "c.jpg"]);
});

test("countRealImages ignores the placeholder cover image", () => {
  assert.equal(countRealImages(["__placeholder__", "a.jpg", "b.jpg"]), 2);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/PostImageEditor.test.ts"
```

Expected: FAIL because the editor helpers do not exist yet.

- [ ] **Step 3: Implement the image editor helpers and component**

```tsx
export function moveImageLeft(images: string[], index: number) {
  if (index <= 0 || index >= images.length) return images;
  const next = [...images];
  [next[index - 1], next[index]] = [next[index], next[index - 1]];
  return next;
}

export function moveImageRight(images: string[], index: number) {
  if (index < 0 || index >= images.length - 1) return images;
  const next = [...images];
  [next[index], next[index + 1]] = [next[index + 1], next[index]];
  return next;
}
```

```tsx
<button type="button" onClick={() => onMoveLeft(index)} disabled={index === 0}>
  左移
</button>
<button type="button" onClick={() => onMoveRight(index)} disabled={index === images.length - 1}>
  右移
</button>
```

- [ ] **Step 4: Integrate the editor into `PublishScreen`**

```tsx
<PostImageEditor
  images={imageUrls}
  placeholderImage={defaultCoverImage}
  isUploading={isUploadingCover}
  onAddClick={() => coverInputRef.current?.click()}
  onRemove={removeImage}
  onMoveLeft={(index) => setImageUrls((current) => moveImageLeft(current, index))}
  onMoveRight={(index) => setImageUrls((current) => moveImageRight(current, index))}
/>
```

```ts
const realImages = imageUrls.filter((url) => url && url !== defaultCoverImage);
if (realImages.length < 3) {
  setStatus("请至少上传 3 张图片后再发布。");
  return;
}
```

- [ ] **Step 5: Re-run focused tests and build**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/PostImageEditor.test.ts"
npm run build:web
```

Expected:
- image editor tests PASS
- web build PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/PostImageEditor.tsx src/components/PostImageEditor.test.ts src/screens/PublishScreen.tsx
git commit -m "feat: add ordered multi-image post editor"
```

---

### Task 2: Detail Carousel and Full-Screen Gallery

**Files:**
- Create: `D:\ShiXiZunBei\手机端\心途\src\components\PostImageLightbox.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\PostDetailScreen.tsx`

- [ ] **Step 1: Write the failing detail-gallery test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";

test("PostDetailScreen uses a lightbox for multi-image viewing", async () => {
  const source = await readFile(new URL("../screens/PostDetailScreen.tsx", import.meta.url), "utf8");
  assert.equal(source.includes("PostImageLightbox"), true);
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/PostImageEditor.test.ts"
```

Expected: FAIL because the detail screen does not include the lightbox yet.

- [ ] **Step 3: Implement full-screen lightbox**

```tsx
export function PostImageLightbox({ images, activeIndex, onClose, onIndexChange }: PostImageLightboxProps) {
  return (
    <div className="fixed inset-0 z-[95] bg-slate-950/95">
      <button type="button" onClick={onClose}>关闭</button>
      <div>{activeIndex + 1} / {images.length}</div>
      <img src={images[activeIndex]} alt="" />
    </div>
  );
}
```

- [ ] **Step 4: Upgrade `PostDetailScreen`**

```tsx
const [activeImageIndex, setActiveImageIndex] = useState(0);
const [isLightboxOpen, setIsLightboxOpen] = useState(false);
```

```tsx
<div className="overflow-x-auto snap-x snap-mandatory">
  {postImages.map((image, index) => (
    <button key={`${image}-${index}`} type="button" onClick={() => { setActiveImageIndex(index); setIsLightboxOpen(true); }}>
      <img src={image} alt={post.title} />
    </button>
  ))}
</div>
```

- [ ] **Step 5: Re-run web build**

Run:

```bash
npm run build:web
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/components/PostImageLightbox.tsx src/screens/PostDetailScreen.tsx
git commit -m "feat: add post detail image gallery"
```

---

### Task 3: Unify Cover Selection Across App Surfaces

**Files:**
- Modify: `D:\ShiXiZunBei\手机端\心途\src\components\PostCard.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\HomeScreen.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\screens\ProfileScreen.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\components\UserProfileModal.tsx`
- Modify: `D:\ShiXiZunBei\手机端\心途\src\components\TripMateRequestsModal.tsx`

- [ ] **Step 1: Add a tiny shared cover helper inline or local**

```ts
const primaryImage = post.images?.length ? post.images[0] : post.coverImage;
```

- [ ] **Step 2: Replace direct `coverImage` usage where needed**

```tsx
<img src={post.images?.[0] || post.coverImage || fallbackTravelImage} alt={post.title} />
```

- [ ] **Step 3: Re-run web build**

Run:

```bash
npm run build:web
```

Expected: PASS

- [ ] **Step 4: Commit**

```bash
git add src/components/PostCard.tsx src/screens/HomeScreen.tsx src/screens/ProfileScreen.tsx src/components/UserProfileModal.tsx src/components/TripMateRequestsModal.tsx
git commit -m "feat: unify post cover image rendering"
```

---

### Task 4: Backend Validation and Ordered Persistence

**Files:**
- Modify: `D:\ShiXiZunBei\手机端\心途\server\src\routes\posts.ts`
- Modify: `D:\ShiXiZunBei\手机端\心途\server\src\schemas\posts.ts`
- Verify: `D:\ShiXiZunBei\手机端\心途\server\src\services\postMapper.ts`

- [ ] **Step 1: Write the failing route/schema validation test**

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { createPostSchema } from "../src/schemas/posts.js";

test("createPostSchema rejects more than 9 image urls", () => {
  assert.throws(() =>
    createPostSchema.parse({
      title: "title",
      content: "content",
      location: "大理",
      destination: "大理",
      category: "城市漫步",
      coverImage: "https://example.com/1.jpg",
      imageUrls: Array.from({ length: 10 }, (_, index) => `https://example.com/${index}.jpg`)
    })
  );
});
```

- [ ] **Step 2: Run the test and verify it fails**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/server/test/post-images.test.ts"
```

Expected: FAIL because the image count rule is not enforced yet.

- [ ] **Step 3: Tighten schema and keep ordered persistence**

```ts
imageUrls: z.array(z.string().url()).max(9).optional(),
```

```ts
const imageUrls = normalizeImageUrls(input.coverImage, input.imageUrls);
coverImage: imageUrls[0] ?? input.coverImage,
images: {
  create: imageUrls.map((url, index) => ({ url, sortOrder: index }))
}
```

- [ ] **Step 4: Re-run server build**

Run:

```bash
npm --prefix server run build
```

Expected: PASS or only pre-existing known baseline issues outside this task.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/posts.ts server/src/schemas/posts.ts
git commit -m "feat: enforce ordered post image persistence"
```

---

### Task 5: Verification and APK Output

**Files:**
- Verify final artifact in `D:\ShiXiZunBei\手机端\xintu-unpack\`

- [ ] **Step 1: Run focused checks**

Run:

```bash
node --import tsx --test "D:/ShiXiZunBei/手机端/心途/src/components/PostImageEditor.test.ts"
npm run build:web
$env:VITE_AMAP_KEY='<YOUR_AMAP_KEY>'; $env:VITE_AMAP_SECURITY_CODE='<YOUR_AMAP_SECURITY_CODE>'; npm run android:sync
```

Expected:
- focused test PASS
- web build PASS
- android sync PASS

- [ ] **Step 2: Build Android debug APK**

Run:

```bash
$env:JAVA_HOME='C:/codex_tmp/jdk21/jdk-21.0.11+10'; $env:ANDROID_HOME='C:/Users/曹毅/AppData/Local/Android/Sdk'; $env:ANDROID_SDK_ROOT='C:/Users/曹毅/AppData/Local/Android/Sdk'; $env:Path=\"$env:JAVA_HOME/bin;$env:ANDROID_HOME/platform-tools;$env:Path\"; ./gradlew.bat assembleDebug
```

Expected: `BUILD SUCCESSFUL`

- [ ] **Step 3: Copy APK output**

Run:

```bash
Copy-Item -LiteralPath "D:/ShiXiZunBei/手机端/心途/android/app/build/outputs/apk/debug/app-debug.apk" -Destination "D:/ShiXiZunBei/手机端/xintu-unpack/xintu-post-gallery-debug.apk" -Force
```

- [ ] **Step 4: Manual QA checklist**

```text
1. 新建帖子时少于 3 张图不能发布
2. 删除图后封面是否正确变化
3. 左移 / 右移后封面是否跟着变化
4. 首页卡片是否显示排序后的第一张图
5. 详情页顶部是否能左右滑动
6. 点击图片是否进入全屏图集
7. 全屏页码是否正确
8. 个人中心 / 用户主页 / 同行卡片是否统一显示第一张图
```

- [ ] **Step 5: Commit**

```bash
git add .
git commit -m "feat: add post image gallery experience"
```

---

## Self-Review

### Spec coverage

- 发布页多图上传：Task 1
- 左移 / 右移排序：Task 1
- 封面规则：Task 1, Task 3, Task 4
- 详情横滑与全屏：Task 2
- 列表统一封面显示：Task 3
- 后端顺序保存：Task 4
- APK 与真机验证：Task 5

No spec gaps found.

### Placeholder scan

- No `TODO`, `TBD`, or vague “later” placeholders remain.
- Commands and file paths are explicit.

### Type consistency

- Shared field names are consistent:
  - `coverImage`
  - `imageUrls`
  - `images`
  - `PostImageEditor`
  - `PostImageLightbox`

No naming conflicts found.
