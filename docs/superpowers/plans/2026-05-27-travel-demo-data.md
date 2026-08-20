# Travel Demo Data Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add richer travel data to the app and production MySQL so testers see more destinations and posts immediately.

**Architecture:** Keep destination data as frontend static configuration because the current app reads destinations from `src/data.ts`. Insert demo posts into MySQL through Prisma using dedicated `demo-travel-*` users so the server feed is populated without touching real users.

**Tech Stack:** React/Vite/TypeScript, Capacitor Android, Express, Prisma, MySQL.

---

### Task 1: Frontend Fallback Data

**Files:**
- Modify: `src/data.ts`

- [ ] Add more categories: 美食、亲子、情侣、小众路线.
- [ ] Expand `initialState.destinations` to cover more Chinese travel cities and scenic routes.
- [ ] Expand `initialState.posts` with extra fallback posts that use the new destinations and categories.
- [ ] Keep each post compatible with `TravelPost` in `src/types.ts`.

### Task 2: Production MySQL Demo Posts

**Files:**
- No repo file required for the temporary seed script.

- [ ] Run a remote Prisma script under `/www/xintu/server`.
- [ ] Delete only previous demo users whose email starts with `demo-travel-`.
- [ ] Create demo authors and at least 40 posts across city walk, food, road trip, island, family, couple and niche routes.
- [ ] Confirm `/api/posts` returns the new data.

### Task 3: Version And APK

**Files:**
- Modify: `src/version.ts`
- Modify: `android/app/build.gradle`

- [ ] Bump app version to `1.3.5` and Android `versionCode` to `9`.
- [ ] Build web assets with `VITE_API_BASE_URL=http://<YOUR_SERVER_HOST>`.
- [ ] Sync Capacitor Android.
- [ ] Build debug APK.
- [ ] Copy the APK to `D:\ShiXiZunBei\手机端\xintu-unpack\xintu-1.3.5-travel-data-debug.apk`.
- [ ] Upload the APK to the server downloads directory and update the version endpoint.

### Task 4: Verification And Commit

**Files:**
- Verify all modified files and APK metadata.

- [ ] Run `npm run lint`.
- [ ] Run `npm --prefix server run build`.
- [ ] Check APK version metadata with `aapt dump badging`.
- [ ] Check the APK bundle does not contain localhost API references.
- [ ] Commit the finished changes.
