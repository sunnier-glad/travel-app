# 结伴同行 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a working trip-mate recruiting and request flow for posts.

**Architecture:** Extend `Post` with recruiting metadata and add `TripMateRequest` for applications. Reuse existing auth, message, friend-style modal patterns, and direct-message flow after acceptance.

**Tech Stack:** React 19, TypeScript, Express, Prisma, MySQL, Capacitor Android.

---

### Task 1: Backend Data And API

**Files:**
- Modify: `server/prisma/schema.prisma`
- Create: `server/prisma/migrations/20260528170000_add_trip_mates/migration.sql`
- Modify: `server/src/schemas/posts.ts`
- Modify: `server/src/services/postMapper.ts`
- Modify: `server/src/routes/posts.ts`
- Create: `server/src/routes/tripMateRequests.ts`
- Modify: `server/src/app.ts`

- [ ] Add `Post` recruiting fields and `TripMateRequest` relation.
- [ ] Add migration SQL for MySQL.
- [ ] Extend post create/update schema with recruiting fields.
- [ ] Include recruiting fields in `mapPost`.
- [ ] Create request, overview, accept, and reject endpoints.
- [ ] Register `/api/trip-mate-requests`.
- [ ] Verify with `npm --prefix server run build`.

### Task 2: Frontend Types And API

**Files:**
- Modify: `src/types.ts`
- Create: `src/api/tripMateRequests.ts`
- Modify: `src/api/posts.ts`
- Modify: `src/App.tsx`

- [ ] Add `TripMateRequestSummary`, `TripMateOverview`, and recruiting fields on `TravelPost`.
- [ ] Add API helpers for overview, apply, accept, and reject.
- [ ] Extend `CreatePostInput`.
- [ ] Load trip-mate overview during session refresh.
- [ ] Add handlers for apply/accept/reject/message from trip-mate request.

### Task 3: Publishing And Cards

**Files:**
- Modify: `src/screens/PublishScreen.tsx`
- Modify: `src/components/PostCard.tsx`

- [ ] Add “寻找旅伴” switch in publish screen.
- [ ] Add date, people limit, budget, and preference inputs when enabled.
- [ ] Add recruiting data to draft/publish payload.
- [ ] Add “招募中” badge to post card.

### Task 4: Detail And Messages UI

**Files:**
- Modify: `src/screens/PostDetailScreen.tsx`
- Create: `src/components/TripMateRequestsModal.tsx`
- Modify: `src/screens/MessagesScreen.tsx`

- [ ] Show trip-mate info card in post detail for recruiting posts.
- [ ] Show apply button only for non-author recruiting posts.
- [ ] Add rounded apply modal with optional message.
- [ ] Add trip-mate request entry in messages header.
- [ ] Add modal with received/sent tabs and accept/reject/message actions.

### Task 5: Build, Deploy, And Verify

**Files:**
- Modify: `android/app/build.gradle`
- Modify: `src/version.ts`

- [ ] Bump version to `1.5.4 / 21`.
- [ ] Run `npm run lint`.
- [ ] Run `npm --prefix server run build`.
- [ ] Run `npm run android:sync`.
- [ ] Run Android debug build.
- [ ] Copy APK to `D:\ShiXiZunBei\手机端\xintu-unpack`.
- [ ] Deploy server files and migration.
- [ ] Verify online APIs and app version.
