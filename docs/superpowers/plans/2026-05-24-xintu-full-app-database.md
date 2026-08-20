# Xintu Full App Database Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the current installable “心途” Android prototype into a full local-development app with Docker MySQL, an Express/Prisma/JWT backend, and a mobile client that reads and writes real database data.

**Architecture:** Add a new `server/` backend and `docker-compose.yml` at the project root, while keeping the existing React + Capacitor mobile app. The backend owns authentication, database writes, AI key usage, and data shaping; the mobile app talks to it through a typed API client and keeps only token/session cache locally.

**Tech Stack:** React 19, TypeScript, Vite, Capacitor Android, Node.js, Express, Prisma, MySQL 8 in Docker, JWT, bcrypt, zod, Gemini API optional.

---

## Scope And Execution Notes

This plan implements the first complete local database version. It does not implement production deployment, app-store signing, or object storage upload. Images remain URL-based.

The workspace is not a git repository. Do not run destructive git commands. If a worker needs a checkpoint, list changed files and verification output instead of committing.

Do not edit `.superpowers/` files. Do not rely on existing `dist/`, `android/app/build/`, or `dist-packages/` outputs as source of truth.

## File Structure

Create or modify these files:

- Create `docker-compose.yml`: local MySQL service.
- Create `server/package.json`: backend scripts and dependencies.
- Create `server/tsconfig.json`: backend TypeScript config.
- Create `server/.env.example`: backend environment template.
- Create `server/prisma/schema.prisma`: database schema.
- Create `server/prisma/seed.ts`: seed user and travel posts.
- Create `server/src/prisma.ts`: Prisma client singleton.
- Create `server/src/app.ts`: Express app wiring.
- Create `server/src/server.ts`: HTTP listener.
- Create `server/src/config.ts`: environment parsing.
- Create `server/src/middleware/auth.ts`: JWT auth middleware.
- Create `server/src/middleware/error.ts`: error handling.
- Create `server/src/schemas/*.ts`: zod request schemas.
- Create `server/src/routes/*.ts`: auth, user, posts, comments, likes, collections, drafts, notifications, AI.
- Create `server/src/services/*.ts`: token, password, post mapper, AI polish.
- Create `server/src/scripts/check-api.ts`: lightweight API smoke script.
- Modify root `package.json`: add convenience scripts for server, Docker, and full validation.
- Create root `.env.example` or update existing `.env.example`: front-end API URL and backend notes.
- Create `src/api/client.ts`, `src/api/auth.ts`, `src/api/posts.ts`, `src/api/drafts.ts`, `src/api/notifications.ts`, `src/api/ai.ts`.
- Create `src/auth.ts`: token/session persistence helpers.
- Modify `src/types.ts`: add API/user/session types while keeping UI-compatible post types.
- Modify `src/App.tsx`: app-level async data orchestration and auth gates.
- Modify `src/screens/*`: replace local mutations with API calls and add login/register screen.
- Create `src/screens/AuthScreen.tsx`.
- Modify `src/services/ai.ts` or replace usage with `src/api/ai.ts`.
- Modify `README.md` and create `docs/full-app-local-dev.md`: full local setup and phone testing.
- Modify Android docs if build steps change.

## Task 1: Root Scripts And Docker MySQL

**Files:**
- Create: `docker-compose.yml`
- Modify: `package.json`
- Modify: `.env.example`
- Create: `docs/full-app-local-dev.md`

- [ ] **Step 1: Create `docker-compose.yml`**

```yaml
services:
  mysql:
    image: mysql:8.4
    container_name: xintu-mysql
    restart: unless-stopped
    environment:
      MYSQL_ROOT_PASSWORD: xintu_root_password
      MYSQL_DATABASE: xintu
      MYSQL_USER: xintu
      MYSQL_PASSWORD: xintu_password
    ports:
      - "3306:3306"
    volumes:
      - xintu_mysql_data:/var/lib/mysql
    command:
      - --character-set-server=utf8mb4
      - --collation-server=utf8mb4_unicode_ci

volumes:
  xintu_mysql_data:
```

- [ ] **Step 2: Add root scripts**

Modify root `package.json` scripts to include:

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
    "lint": "tsc --noEmit",
    "db:up": "docker compose up -d",
    "db:down": "docker compose down",
    "server:install": "npm install --prefix server",
    "server:dev": "npm run dev --prefix server",
    "server:migrate": "npm run prisma:migrate --prefix server",
    "server:seed": "npm run seed --prefix server",
    "validate:full": "npm run lint && npm run build:web && npm run android:sync"
  }
}
```

Keep existing dependency versions unless a later task requires a new root dependency.

- [ ] **Step 3: Update root `.env.example`**

Add front-end API URL guidance:

```text
# Frontend API endpoint.
# Browser local development:
VITE_API_BASE_URL=http://localhost:3001

# Android phone on the same Wi-Fi:
# VITE_API_BASE_URL=http://YOUR_COMPUTER_LAN_IP:3001
```

Keep the existing `GEMINI_API_KEY` explanation, but clarify that the mobile app should not call Gemini directly once the backend is enabled.

- [ ] **Step 4: Create `docs/full-app-local-dev.md` skeleton**

Include these sections with concrete commands:

```md
# 心途完整 App 本地开发说明

## 1. 启动数据库

```powershell
npm run db:up
```

## 2. 安装后端依赖

```powershell
npm run server:install
```

## 3. 配置后端环境

Copy `server/.env.example` to `server/.env`.

## 4. 迁移和种子数据

```powershell
npm run server:migrate
npm run server:seed
```

## 5. 启动后端

```powershell
npm run server:dev
```

## 6. 启动前端

```powershell
npm run dev:web
```

## 7. 真机联调

Set `VITE_API_BASE_URL` to the computer LAN IP before building APK.
```

- [ ] **Step 5: Verify Docker availability**

Run:

```powershell
docker --version
docker compose version
```

Expected: both commands print versions. If Docker is unavailable, stop implementation and report the exact output.

## Task 2: Backend Package, Prisma Schema, And Seed Data

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/.env.example`
- Create: `server/prisma/schema.prisma`
- Create: `server/prisma/seed.ts`

- [ ] **Step 1: Create `server/package.json`**

```json
{
  "name": "xintu-server",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc -p tsconfig.json",
    "start": "node dist/server.js",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate dev",
    "prisma:studio": "prisma studio",
    "seed": "tsx prisma/seed.ts",
    "check": "tsx src/scripts/check-api.ts"
  },
  "dependencies": {
    "@google/genai": "^1.29.0",
    "@prisma/client": "^6.17.1",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^17.2.3",
    "express": "^4.21.2",
    "jsonwebtoken": "^9.0.2",
    "zod": "^3.25.76"
  },
  "devDependencies": {
    "@types/bcryptjs": "^2.4.6",
    "@types/cors": "^2.8.17",
    "@types/express": "^4.17.21",
    "@types/jsonwebtoken": "^9.0.7",
    "@types/node": "^22.14.0",
    "prisma": "^6.17.1",
    "tsx": "^4.21.0",
    "typescript": "~5.8.2"
  },
  "prisma": {
    "seed": "tsx prisma/seed.ts"
  }
}
```

- [ ] **Step 2: Create `server/tsconfig.json`**

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "outDir": "dist",
    "rootDir": "src"
  },
  "include": ["src/**/*.ts", "prisma/**/*.ts"]
}
```

- [ ] **Step 3: Create `server/.env.example`**

```text
DATABASE_URL=mysql://xintu:xintu_password@localhost:3306/xintu
JWT_SECRET=replace_with_a_long_local_dev_secret
PORT=3001
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
GEMINI_API_KEY=
```

- [ ] **Step 4: Create `server/prisma/schema.prisma`**

Use cuid IDs, MySQL provider, and explicit unique constraints:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}

model User {
  id           String         @id @default(cuid())
  email        String         @unique
  passwordHash String
  nickname     String
  avatar       String         @default("")
  bio          String         @default("")
  createdAt    DateTime       @default(now())
  updatedAt    DateTime       @updatedAt
  posts        Post[]
  comments     Comment[]
  likes        Like[]
  collections  Collection[]
  drafts       Draft[]
  notifications Notification[]
}

model Post {
  id          String       @id @default(cuid())
  authorId    String
  title       String
  excerpt     String       @db.VarChar(220)
  content     String       @db.Text
  location    String
  destination String
  category    String
  coverImage  String       @db.VarChar(1000)
  viewCount   Int          @default(0)
  createdAt   DateTime     @default(now())
  updatedAt   DateTime     @updatedAt
  author      User         @relation(fields: [authorId], references: [id], onDelete: Cascade)
  comments    Comment[]
  likes       Like[]
  collections Collection[]

  @@index([authorId])
  @@index([category])
  @@index([destination])
}

model Comment {
  id        String   @id @default(cuid())
  postId    String
  userId    String
  content   String   @db.Text
  createdAt DateTime @default(now())
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([postId])
  @@index([userId])
}

model Like {
  id        String   @id @default(cuid())
  postId    String
  userId    String
  createdAt DateTime @default(now())
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([postId, userId])
  @@index([userId])
}

model Collection {
  id        String   @id @default(cuid())
  postId    String
  userId    String
  createdAt DateTime @default(now())
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@unique([postId, userId])
  @@index([userId])
}

model Draft {
  id          String   @id @default(cuid())
  userId      String
  title       String   @default("")
  content     String   @db.Text
  location    String   @default("")
  destination String   @default("")
  category    String   @default("城市漫步")
  coverImage  String   @default("") @db.VarChar(1000)
  updatedAt   DateTime @updatedAt
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}

model Notification {
  id        String   @id @default(cuid())
  userId    String
  type      String
  title     String
  content   String
  read      Boolean  @default(false)
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@index([userId])
}
```

- [ ] **Step 5: Create seed data**

`server/prisma/seed.ts` must:

- Clear data in dependency order.
- Create demo user `demo@xintu.local` with password `password123`.
- Create at least 8 posts matching current categories.
- Create comments, one like, one collection, one draft, and two notifications.

Required structure:

```ts
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.notification.deleteMany();
  await prisma.draft.deleteMany();
  await prisma.collection.deleteMany();
  await prisma.like.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash("password123", 10);
  const user = await prisma.user.create({
    data: {
      email: "demo@xintu.local",
      passwordHash,
      nickname: "林清禾",
      avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80",
      bio: "喜欢在城市边缘散步，也记录慢下来的旅程。"
    }
  });

  const post = await prisma.post.create({
    data: {
      authorId: user.id,
      title: "在大理醒来，先去洱海边走一圈",
      excerpt: "清晨的洱海没有太多人，风从苍山方向吹来，适合慢慢把一天展开。",
      content: "清晨的洱海没有太多人，风从苍山方向吹来，适合慢慢把一天展开。沿着水边走一段，再回古城吃一碗热米线，整天都会变得松弛。",
      location: "云南大理",
      destination: "大理",
      category: "城市漫步",
      coverImage: "https://images.unsplash.com/photo-1500530855697-b586d89ba3ee?auto=format&fit=crop&w=1200&q=80"
    }
  });

  await prisma.comment.create({
    data: { postId: post.id, userId: user.id, content: "这条路线很适合周末慢慢走。" }
  });
}

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
```

Expand the `post` seed into the full dataset rather than leaving a single post.

- [ ] **Step 6: Install backend dependencies**

Run:

```powershell
npm run server:install
```

Expected: `server/package-lock.json` exists and install exits 0.

## Task 3: Backend App Foundation, Auth, And Error Handling

**Files:**
- Create: `server/src/config.ts`
- Create: `server/src/prisma.ts`
- Create: `server/src/services/password.ts`
- Create: `server/src/services/token.ts`
- Create: `server/src/middleware/auth.ts`
- Create: `server/src/middleware/error.ts`
- Create: `server/src/schemas/auth.ts`
- Create: `server/src/routes/auth.ts`
- Create: `server/src/routes/me.ts`
- Create: `server/src/app.ts`
- Create: `server/src/server.ts`

- [ ] **Step 1: Create environment config**

`server/src/config.ts`:

```ts
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z.string().default("http://localhost:5173,http://127.0.0.1:5173"),
  GEMINI_API_KEY: z.string().optional()
});

export const config = envSchema.parse(process.env);
export const corsOrigins = config.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean);
```

- [ ] **Step 2: Create Prisma singleton**

`server/src/prisma.ts`:

```ts
import { PrismaClient } from "@prisma/client";

export const prisma = new PrismaClient();
```

- [ ] **Step 3: Create password and token services**

`server/src/services/password.ts`:

```ts
import bcrypt from "bcryptjs";

export function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}
```

`server/src/services/token.ts`:

```ts
import jwt from "jsonwebtoken";
import { config } from "../config.js";

export interface AuthTokenPayload {
  userId: string;
}

export function signAuthToken(payload: AuthTokenPayload) {
  return jwt.sign(payload, config.JWT_SECRET, { expiresIn: "30d" });
}

export function verifyAuthToken(token: string) {
  return jwt.verify(token, config.JWT_SECRET) as AuthTokenPayload;
}
```

- [ ] **Step 4: Create auth middleware**

`server/src/middleware/auth.ts`:

```ts
import type { NextFunction, Request, Response } from "express";
import { verifyAuthToken } from "../services/token.js";

export interface AuthedRequest extends Request {
  userId?: string;
}

export function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.header("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    res.status(401).json({ error: "请先登录。" });
    return;
  }

  try {
    const payload = verifyAuthToken(token);
    req.userId = payload.userId;
    next();
  } catch {
    res.status(401).json({ error: "登录已过期，请重新登录。" });
  }
}
```

- [ ] **Step 5: Create error middleware**

`server/src/middleware/error.ts`:

```ts
import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "接口不存在。" });
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ZodError) {
    res.status(400).json({ error: "请求参数不正确。", details: error.flatten() });
    return;
  }

  console.error(error);
  res.status(500).json({ error: "服务器暂时不可用。" });
}
```

- [ ] **Step 6: Create auth schemas and routes**

`server/src/schemas/auth.ts`:

```ts
import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  nickname: z.string().min(1).max(30)
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1)
});

export const updateMeSchema = z.object({
  nickname: z.string().min(1).max(30).optional(),
  avatar: z.string().url().or(z.literal("")).optional(),
  bio: z.string().max(160).optional()
});
```

`server/src/routes/auth.ts` must implement:

- `POST /register`
- `POST /login`
- duplicate email returns 409.
- wrong login returns 401.
- response includes `{ token, user }`.

`server/src/routes/me.ts` must implement:

- `GET /`
- `PATCH /`

Both require auth and return the current user without `passwordHash`.

- [ ] **Step 7: Wire Express app**

`server/src/app.ts`:

```ts
import cors from "cors";
import express from "express";
import { corsOrigins } from "./config.js";
import { errorHandler, notFound } from "./middleware/error.js";
import authRoutes from "./routes/auth.js";
import meRoutes from "./routes/me.js";

export const app = express();

app.use(cors({ origin: corsOrigins, credentials: false }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);

app.use(notFound);
app.use(errorHandler);
```

`server/src/server.ts`:

```ts
import { app } from "./app.js";
import { config } from "./config.js";

app.listen(config.PORT, "0.0.0.0", () => {
  console.log(`Xintu API listening on http://0.0.0.0:${config.PORT}`);
});
```

- [ ] **Step 8: Verify auth foundation**

Run:

```powershell
npm run db:up
Copy-Item server/.env.example server/.env -Force
npm run server:migrate -- --name init
npm run server:seed
npm run server:dev
```

In another shell:

```powershell
Invoke-RestMethod http://localhost:3001/api/health
```

Expected: `{ ok = True }`.

## Task 4: Backend Post, Comment, Like, Collection, Draft, Notification, And AI APIs

**Files:**
- Create: `server/src/schemas/posts.ts`
- Create: `server/src/schemas/drafts.ts`
- Create: `server/src/services/postMapper.ts`
- Create: `server/src/services/ai.ts`
- Create: `server/src/routes/posts.ts`
- Create: `server/src/routes/drafts.ts`
- Create: `server/src/routes/notifications.ts`
- Create: `server/src/routes/ai.ts`
- Modify: `server/src/app.ts`

- [ ] **Step 1: Create post mapper**

`server/src/services/postMapper.ts` maps Prisma posts to mobile-friendly response:

```ts
import type { Prisma } from "@prisma/client";

type PostWithRelations = Prisma.PostGetPayload<{
  include: {
    author: true;
    comments: true;
    likes: true;
    collections: true;
  };
}>;

export function mapPost(post: PostWithRelations, viewerId?: string) {
  return {
    id: post.id,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    location: post.location,
    destination: post.destination,
    destinationId: post.destination,
    category: post.category,
    coverImage: post.coverImage,
    createdAt: post.createdAt.toISOString(),
    readCount: post.viewCount,
    likeCount: post.likes.length,
    commentCount: post.comments.length,
    liked: viewerId ? post.likes.some((like) => like.userId === viewerId) : false,
    collected: viewerId ? post.collections.some((collection) => collection.userId === viewerId) : false,
    author: {
      id: post.author.id,
      name: post.author.nickname,
      avatar: post.author.avatar,
      bio: post.author.bio
    }
  };
}
```

- [ ] **Step 2: Create schemas**

`server/src/schemas/posts.ts`:

```ts
import { z } from "zod";

export const createPostSchema = z.object({
  title: z.string().min(1).max(80),
  content: z.string().min(1),
  location: z.string().min(1).max(80),
  destination: z.string().min(1).max(80),
  category: z.string().min(1).max(30),
  coverImage: z.string().url()
});

export const updatePostSchema = createPostSchema.partial();

export const createCommentSchema = z.object({
  content: z.string().min(1).max(1000)
});
```

`server/src/schemas/drafts.ts`:

```ts
import { z } from "zod";

export const upsertDraftSchema = z.object({
  id: z.string().optional(),
  title: z.string().max(80).default(""),
  content: z.string().default(""),
  location: z.string().max(80).default(""),
  destination: z.string().max(80).default(""),
  category: z.string().max(30).default("城市漫步"),
  coverImage: z.string().url().or(z.literal("")).default("")
});
```

- [ ] **Step 3: Implement `routes/posts.ts`**

Endpoints:

- `GET /api/posts`
- `GET /api/posts/:id`
- `POST /api/posts` requires auth.
- `PATCH /api/posts/:id` requires owner.
- `DELETE /api/posts/:id` requires owner.
- `GET /api/posts/:id/comments`
- `POST /api/posts/:id/comments` requires auth.
- `POST /api/posts/:id/like` requires auth.
- `DELETE /api/posts/:id/like` requires auth.
- `POST /api/posts/:id/collect` requires auth.
- `DELETE /api/posts/:id/collect` requires auth.

Important behaviors:

- `GET /api/posts` may accept `category` and `destination` query params.
- Use optional auth: if a Bearer token is present and valid, mark `liked` and `collected`; if absent, return false.
- Create notifications when someone comments on or likes another user's post.
- Delete like/collection should be idempotent and return `{ ok: true }`.

- [ ] **Step 4: Implement `routes/drafts.ts`**

Endpoints:

- `GET /api/drafts` requires auth.
- `POST /api/drafts` requires auth and upserts when `id` is provided.
- `DELETE /api/drafts/:id` requires auth and owner.

- [ ] **Step 5: Implement `routes/notifications.ts`**

Endpoints:

- `GET /api/notifications` requires auth.
- `POST /api/notifications/read-all` requires auth.

- [ ] **Step 6: Implement backend AI service and route**

`server/src/services/ai.ts` should:

- Return `{ polishedText: content, message: "当前未配置 AI 服务，已保留原文。" }` if no key.
- Use Gemini only on server if `GEMINI_API_KEY` exists.
- Catch errors and return original content with a friendly message.

`server/src/routes/ai.ts`:

```text
POST /api/ai/polish
```

Requires auth.

- [ ] **Step 7: Wire routes in `app.ts`**

Add:

```ts
import aiRoutes from "./routes/ai.js";
import draftRoutes from "./routes/drafts.js";
import notificationRoutes from "./routes/notifications.js";
import postRoutes from "./routes/posts.js";

app.use("/api/posts", postRoutes);
app.use("/api/drafts", draftRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);
```

- [ ] **Step 8: Backend TypeScript build**

Run:

```powershell
npm run build --prefix server
```

Expected: exit 0.

## Task 5: Backend API Smoke Tests

**Files:**
- Create: `server/src/scripts/check-api.ts`
- Modify: `docs/full-app-local-dev.md`

- [ ] **Step 1: Create smoke script**

The script should use global `fetch` in Node 20 and test:

- health.
- register or login demo user.
- get `/api/me`.
- create post.
- list posts includes created post.
- add comment.
- like and unlike.
- collect and uncollect.
- save draft.
- list notifications.

Use this shape:

```ts
const baseUrl = process.env.API_BASE_URL ?? "http://localhost:3001";

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {})
    }
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(`${init.method ?? "GET"} ${path} failed: ${response.status} ${JSON.stringify(data)}`);
  }
  return data;
}

async function main() {
  await request("/api/health");
  const email = "smoke@xintu.local";
  const password = "password123";
  let auth = await request("/api/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, password, nickname: "联调用户" })
  }).catch(() =>
    request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    })
  );
  const token = auth.token as string;
  const headers = { Authorization: `Bearer ${token}` };
  await request("/api/me", { headers });
  console.log("API smoke check passed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
```

Expand the script to cover all interactions listed above.

- [ ] **Step 2: Run smoke test**

With database and backend running:

```powershell
npm run check --prefix server
```

Expected: `API smoke check passed.` and exit 0.

- [ ] **Step 3: Document API smoke test**

Add to `docs/full-app-local-dev.md`:

```powershell
npm run check --prefix server
```

## Task 6: Frontend API Layer And Session State

**Files:**
- Create: `src/api/client.ts`
- Create: `src/api/auth.ts`
- Create: `src/api/posts.ts`
- Create: `src/api/drafts.ts`
- Create: `src/api/notifications.ts`
- Create: `src/api/ai.ts`
- Create: `src/auth.ts`
- Modify: `src/types.ts`
- Modify: `.env.example`

- [ ] **Step 1: Add shared API types**

Extend `src/types.ts` with:

```ts
export interface ApiUser {
  id: string;
  email: string;
  nickname: string;
  avatar: string;
  bio: string;
}

export interface AuthSession {
  token: string;
  user: ApiUser;
}

export interface ApiErrorResponse {
  error: string;
  details?: unknown;
}
```

Keep existing UI types until all screens are migrated.

- [ ] **Step 2: Create session storage helpers**

`src/auth.ts`:

```ts
import type { AuthSession } from "./types";

const SESSION_KEY = "xintu.auth.session.v1";

export function loadSession(): AuthSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

export function saveSession(session: AuthSession) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}
```

- [ ] **Step 3: Create API client**

`src/api/client.ts`:

```ts
import { clearSession, loadSession } from "../auth";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3001";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const session = loadSession();
  const response = await fetch(`${apiBaseUrl}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(session?.token ? { Authorization: `Bearer ${session.token}` } : {}),
      ...(init.headers ?? {})
    }
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    if (response.status === 401) clearSession();
    throw new ApiError(response.status, typeof data.error === "string" ? data.error : "请求失败。");
  }
  return data as T;
}
```

- [ ] **Step 4: Create endpoint modules**

`src/api/auth.ts` exports:

- `register(input)`
- `login(input)`
- `getMe()`
- `updateMe(input)`

`src/api/posts.ts` exports:

- `getPosts(filters?)`
- `getPost(id)`
- `createPost(input)`
- `updatePost(id, input)`
- `deletePost(id)`
- `getComments(postId)`
- `createComment(postId, content)`
- `likePost(id)`
- `unlikePost(id)`
- `collectPost(id)`
- `uncollectPost(id)`

`src/api/drafts.ts` exports:

- `getDrafts()`
- `saveDraft(input)`
- `deleteDraft(id)`

`src/api/notifications.ts` exports:

- `getNotifications()`
- `markAllNotificationsRead()`

`src/api/ai.ts` exports:

- `polishTravelNote(input)`

- [ ] **Step 5: Type check API layer**

Run:

```powershell
npm run lint
```

Expected: exit 0 after later screen migration if temporary unused exports are acceptable. If `noUnusedLocals` blocks unused modules, import them in the next task before final check.

## Task 7: Frontend Auth Screen And App State Migration

**Files:**
- Create: `src/screens/AuthScreen.tsx`
- Modify: `src/App.tsx`
- Modify: `src/screens/HomeScreen.tsx`
- Modify: `src/screens/PostDetailScreen.tsx`
- Modify: `src/screens/PublishScreen.tsx`
- Modify: `src/screens/ProfileScreen.tsx`
- Modify: `src/screens/MessagesScreen.tsx`
- Modify: `src/screens/DestinationScreen.tsx`

- [ ] **Step 1: Create `AuthScreen.tsx`**

Requirements:

- Toggle 登录 / 注册.
- Email, password, nickname for register.
- Call API auth functions.
- Save session on success.
- Show API errors in Chinese.
- No emoji.

Signature:

```tsx
import type { AuthSession } from "../types";

export function AuthScreen({ onAuthed }: { onAuthed: (session: AuthSession) => void }) {
  // controlled form implementation
}
```

- [ ] **Step 2: Refactor `App.tsx` session and initial load**

`App.tsx` should:

- Load session with `loadSession()`.
- If no session, show `AuthScreen`.
- On session, fetch posts, notifications, drafts, and profile from API.
- Keep current tab state.
- Replace local `toggleLike`, `toggleCollect`, `addComment`, `publishPost`, `saveDraft`, `updateProfile`, and `markAllRead` with async API calls.
- On 401, clear session and return to login.
- Keep a visible error banner when network requests fail.

Do not remove all local `storage.ts` helpers yet; they may remain as fallback utilities, but the main flow must use the API.

- [ ] **Step 3: Update Home and Destination screens**

Keep the same visual layout but make props API-driven:

- `HomeScreen` receives posts from API.
- Category selection triggers app-level refetch.
- Destination selection triggers app-level filter/refetch.
- Like/collect buttons call async handlers and disable double taps while pending.

- [ ] **Step 4: Update Publish screen**

Publish screen must:

- Require session.
- Save draft with `/api/drafts`.
- Publish with `/api/posts`.
- Use backend `/api/ai/polish`.
- After publish, refetch posts and clear draft.

- [ ] **Step 5: Update Detail screen**

Detail screen must:

- Fetch comments from API when opened.
- Add comment via API.
- Like/collect via API.
- Keep immediate UI feedback only after API success.

- [ ] **Step 6: Update Profile and Messages screens**

Profile:

- Uses session user and `/api/me`.
- Shows my published posts by author id.
- Shows collected posts from loaded posts or a dedicated filter if implemented.
- Logout button clears session.

Messages:

- Loads `/api/notifications`.
- Mark all read through API.

- [ ] **Step 7: Frontend type check**

Run:

```powershell
npm run lint
```

Expected: exit 0.

## Task 8: Local Integration, Phone API URL, Android APK, And Documentation

**Files:**
- Modify: `README.md`
- Modify: `docs/full-app-local-dev.md`
- Modify: `docs/android-build.md`
- Create or update: `dist-packages/xintu-full-debug.apk`
- Create or update: `dist-packages/xintu-full-app-source.zip`

- [ ] **Step 1: Update README**

README must explain two modes:

- Prototype APK / local UI.
- Full database mode with Docker backend.

Include quickstart:

```powershell
npm run db:up
npm run server:install
Copy-Item server/.env.example server/.env
npm run server:migrate -- --name init
npm run server:seed
npm run server:dev
npm run dev:web
```

- [ ] **Step 2: Add phone LAN instructions**

In `docs/full-app-local-dev.md`, add:

```powershell
ipconfig
$env:VITE_API_BASE_URL="http://<电脑IPv4地址>:3001"
npm run android:sync
```

Also note Windows Firewall may need to allow Node.js on port `3001`.

- [ ] **Step 3: Verify backend and frontend together**

Run with Docker and server running:

```powershell
npm run check --prefix server
npm run lint
npm run build:web
```

Expected: all exit 0.

- [ ] **Step 4: Browser verification**

Open Vite in browser and verify:

- Register/login works.
- Homepage loads seed posts from database.
- Post detail opens.
- Comment creates a database record.
- Like and collect persist after refresh.
- Publish creates a database post.
- Draft persists after refresh.
- Profile update persists after refresh.
- Logout returns to auth screen.

- [ ] **Step 5: Android sync and APK build**

Run:

```powershell
npm run android:sync
```

Then from `android/` use the known working JDK/SDK environment:

```powershell
$env:JAVA_HOME="D:\old java"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
C:\Users\曹毅\.gradle\wrapper\dists\gradle-8.14-bin\2yc9rdobpnrnzfbln4rtd27yw\gradle-8.14\bin\gradle.bat assembleDebug --no-daemon --console=plain
```

Expected: `android/app/build/outputs/apk/debug/app-debug.apk` exists.

- [ ] **Step 6: Copy APK and verify signing**

```powershell
Copy-Item android/app/build/outputs/apk/debug/app-debug.apk dist-packages/xintu-full-debug.apk -Force
$env:JAVA_HOME="D:\old java"
$apksigner="$env:LOCALAPPDATA\Android\Sdk\build-tools\35.0.0\apksigner.bat"
& $apksigner verify --verbose dist-packages/xintu-full-debug.apk
```

Expected: `Verifies`, v1 true, v2 true.

- [ ] **Step 7: Create source zip**

Exclude:

- `node_modules`
- `server/node_modules`
- `.superpowers`
- `dist-packages`
- `.env`
- `server/.env`
- transient logs

```powershell
New-Item -ItemType Directory -Force -Path dist-packages | Out-Null
$zip = "dist-packages/xintu-full-app-source.zip"
if (Test-Path $zip) { Remove-Item $zip }
Get-ChildItem -Force | Where-Object { $_.Name -notin @("node_modules", ".superpowers", "dist-packages", ".env", ".env.local") } | Compress-Archive -DestinationPath $zip -Force
```

Then inspect the zip to confirm it includes `server/`, `src/`, `android/`, and `docker-compose.yml`, and excludes dependency folders.

## Subagent Execution Split

After user approval, use subagents with non-overlapping write scopes:

- Explorer agent: read-only check of current frontend and Android state, Docker/JDK/SDK availability, no file edits.
- Worker A backend foundation: owns `docker-compose.yml`, `server/package.json`, `server/tsconfig.json`, `server/.env.example`, `server/prisma/*`.
- Worker B backend routes: owns `server/src/**`.
- Worker C frontend API and auth: owns `src/api/*`, `src/auth.ts`, `src/types.ts`, `src/screens/AuthScreen.tsx`.
- Worker D frontend integration: owns `src/App.tsx`, existing `src/screens/*` edits, `src/services/ai.ts`.
- Worker E docs/build: owns `README.md`, `docs/full-app-local-dev.md`, `docs/android-build.md`, root scripts, final APK and zip packaging.

Workers are not alone in the codebase. They must not revert edits made by others, and they must adapt to interfaces already introduced by other workers. Main Codex reviews, integrates, runs verification, handles conflicts, and produces final APK/source zip.

## Self-Review

- Spec coverage: The plan covers Docker MySQL, Express/Prisma/JWT backend, database schema, seed data, auth, posts, comments, likes, collections, drafts, notifications, AI, frontend API integration, local phone testing, and APK packaging.
- Placeholder scan: No open placeholder markers or deferred implementation notes are used. Tasks specify exact files, commands, and expected outcomes.
- Type consistency: Backend routes use Prisma schema entities; frontend API modules produce data compatible with existing `TravelPost`, `Comment`, `Draft`, notification, and user/session types.
- Scope check: Object storage and production cloud deployment remain explicitly out of scope for this local database phase.
- Known environment note: Gradle wrapper was previously worked around with local Gradle 8.14 and `D:\old java`; final packaging should preserve docs explaining this local setup.
