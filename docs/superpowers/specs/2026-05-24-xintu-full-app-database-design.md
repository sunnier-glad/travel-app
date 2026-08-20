# 心途完整 App 数据库版设计

日期：2026-05-24

## 背景

当前“心途”已经是一个可安装的 Android 测试版 App，核心功能包括游记内容流、详情、发布、点赞、收藏、评论、草稿和个人资料编辑。现阶段数据主要保存在手机 WebView 的本地存储中，适合原型体验，但还不是完整 App。

本次目标是升级为带后端、数据库和账号体系的完整 App。第一阶段采用本地开发环境：电脑运行 Node.js 后端和 Docker MySQL，手机 App 通过局域网访问电脑后端。功能跑通后，再迁移到云服务器。

## 产品目标

将“心途”升级为可多人使用、数据可持久化、支持账号登录的旅行社区 App。用户可以注册登录、浏览游记、发布游记、评论、点赞、收藏、编辑个人资料，并在不同设备上通过后端数据库获取自己的数据。

本阶段重点是完整业务链路和可验证的数据闭环，不追求正式上线的全部运维能力。

## 总体架构

```text
Android App
React + Capacitor
        |
        | HTTP API
        v
Node.js Backend
Express + Prisma + JWT
        |
        v
Docker MySQL
```

## 技术选型

- 手机端：沿用现有 React + TypeScript + Vite + Capacitor。
- 后端：Node.js + Express。
- 数据库：MySQL 8，通过 Docker Compose 本地启动。
- ORM：Prisma。
- 登录鉴权：JWT。
- 密码加密：bcrypt。
- 参数校验：zod。
- AI：Gemini API Key 只放后端，手机端调用后端 `/api/ai/polish`。
- 图片：第一阶段支持图片 URL；第二阶段再接对象存储。

## 本地开发环境

项目根目录新增：

```text
docker-compose.yml
server/
```

Docker MySQL 配置：

```text
database: xintu
user: xintu
password: xintu_password
port: 3306
```

后端默认端口：

```text
http://localhost:3001
```

手机真机联调时使用电脑局域网 IP：

```text
http://<电脑局域网IP>:3001
```

## 目录结构

```text
心途/
  src/
    api/
    screens/
    components/
    storage.ts
  android/
  server/
    src/
      app.ts
      server.ts
      prisma.ts
      routes/
      middleware/
      services/
      schemas/
    prisma/
      schema.prisma
      seed.ts
    package.json
    tsconfig.json
    .env.example
  docker-compose.yml
  docs/
```

## 数据库设计

### User

用户表。

字段：

- `id`
- `email`
- `passwordHash`
- `nickname`
- `avatar`
- `bio`
- `createdAt`
- `updatedAt`

约束：

- `email` 唯一。
- 密码不明文存储。

### Post

游记表。

字段：

- `id`
- `authorId`
- `title`
- `excerpt`
- `content`
- `location`
- `destination`
- `category`
- `coverImage`
- `viewCount`
- `createdAt`
- `updatedAt`

关系：

- 一个用户可以发布多篇游记。
- 一篇游记可以有多个评论、点赞和收藏。

### Comment

评论表。

字段：

- `id`
- `postId`
- `userId`
- `content`
- `createdAt`

### Like

点赞表。

字段：

- `id`
- `postId`
- `userId`
- `createdAt`

约束：

- 同一个用户对同一篇游记只能点赞一次。

### Collection

收藏表。

字段：

- `id`
- `postId`
- `userId`
- `createdAt`

约束：

- 同一个用户对同一篇游记只能收藏一次。

### Draft

草稿表。

字段：

- `id`
- `userId`
- `title`
- `content`
- `location`
- `destination`
- `category`
- `coverImage`
- `updatedAt`

### Notification

通知表。

字段：

- `id`
- `userId`
- `type`
- `title`
- `content`
- `read`
- `createdAt`

## API 设计

### 认证

```text
POST /api/auth/register
POST /api/auth/login
GET  /api/me
PATCH /api/me
```

注册请求：

```json
{
  "email": "user@example.com",
  "password": "password123",
  "nickname": "林清禾"
}
```

登录成功返回：

```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "nickname": "林清禾",
    "avatar": "",
    "bio": ""
  }
}
```

### 游记

```text
GET    /api/posts
GET    /api/posts/:id
POST   /api/posts
PATCH  /api/posts/:id
DELETE /api/posts/:id
```

列表支持：

- 分类筛选。
- 目的地关键词筛选。
- 当前用户点赞/收藏状态。

### 评论

```text
GET  /api/posts/:id/comments
POST /api/posts/:id/comments
```

### 点赞

```text
POST   /api/posts/:id/like
DELETE /api/posts/:id/like
```

### 收藏

```text
POST   /api/posts/:id/collect
DELETE /api/posts/:id/collect
```

### 草稿

```text
GET    /api/drafts
POST   /api/drafts
DELETE /api/drafts/:id
```

第一阶段只需要支持当前用户单草稿或草稿列表中的最近一条；实现时优先简单稳定。

### 通知

```text
GET  /api/notifications
POST /api/notifications/read-all
```

### AI

```text
POST /api/ai/polish
```

请求：

```json
{
  "title": "大理清晨散步",
  "location": "云南大理",
  "content": "原始游记正文"
}
```

返回：

```json
{
  "polishedText": "润色后的游记正文"
}
```

如果未配置 `GEMINI_API_KEY`，后端返回友好提示，不阻塞发布流程。

## 手机端改造

### 新增 API 层

新增 `src/api/`：

- `client.ts`：统一请求、token 注入、错误处理。
- `auth.ts`：注册、登录、获取当前用户。
- `posts.ts`：游记列表、详情、发布、互动。
- `drafts.ts`：草稿接口。
- `notifications.ts`：通知接口。
- `ai.ts`：AI 润色接口。

### 登录状态

手机端保存：

- JWT token。
- 当前用户基本信息。
- API Base URL。

保存位置：

- `localStorage` 或 Capacitor Preferences。

第一阶段可继续使用 `localStorage`，后续再替换为原生偏好存储。

### 页面变化

新增或调整：

- 登录/注册页。
- 未登录时阻止发布、点赞、收藏、评论，并引导登录。
- 首页从 `/api/posts` 加载数据。
- 详情从 `/api/posts/:id` 和评论接口加载数据。
- 发布页提交到后端数据库。
- 我的页面从 `/api/me`、我的发布和我的收藏接口加载数据。
- 草稿保存到数据库，同时可保留本地缓存。

### 错误和加载状态

所有接口页面需要有：

- 加载中状态。
- 空状态。
- 网络错误提示。
- 登录过期提示。

## 配置

根目录前端 `.env.local`：

```text
VITE_API_BASE_URL=http://localhost:3001
```

手机真机打包前需要改为：

```text
VITE_API_BASE_URL=http://<电脑局域网IP>:3001
```

后端 `server/.env`：

```text
DATABASE_URL=mysql://xintu:xintu_password@localhost:3306/xintu
JWT_SECRET=replace_with_dev_secret
PORT=3001
GEMINI_API_KEY=
```

## 开发阶段

### 阶段 1：后端和数据库

- 创建 `server/`。
- 创建 Docker MySQL。
- 配置 Prisma。
- 写数据库 schema。
- 添加 seed 数据。
- 完成认证、用户、游记接口。

### 阶段 2：互动业务

- 评论。
- 点赞。
- 收藏。
- 草稿。
- 通知基础版。
- AI 润色后端接口。

### 阶段 3：手机端接入

- 新增 API client。
- 增加登录/注册页。
- 首页、详情、发布、我的页面接真实接口。
- 替换主要本地数据流。
- 保留必要本地缓存。

### 阶段 4：联调和 APK

- 启动 Docker MySQL。
- 启动后端。
- Web 端联调。
- 手机同 Wi-Fi 访问电脑后端。
- 重新生成 APK。

## 验证方式

后端：

```powershell
docker compose up -d
cd server
npm install
npx prisma migrate dev
npm run seed
npm run dev
```

接口：

- 注册成功。
- 登录返回 token。
- 带 token 可获取 `/api/me`。
- 可发布游记。
- 首页能读取数据库游记。
- 可点赞、取消点赞。
- 可收藏、取消收藏。
- 可评论。
- 可保存草稿。

前端：

```powershell
npm run lint
npm run build:web
npm run android:sync
```

APK：

```powershell
cd android
gradle assembleDebug
```

真机：

- 手机和电脑在同一 Wi-Fi。
- App 能打开登录页。
- 手机能注册登录。
- 手机能发布游记并在首页看到。
- 手机能评论、点赞、收藏。

## 风险和边界

- 本地开发后端只能在同一局域网访问，不等于正式上线。
- Windows 防火墙可能阻止手机访问 `3001` 端口，需要允许 Node.js 网络访问。
- Docker 未启动时后端无法连接数据库。
- 第一阶段图片上传不做真实对象存储，只支持图片 URL。
- Debug APK 适合测试，不适合正式发布。
- 后续云部署时需要替换数据库地址、API 地址和 JWT 密钥。

## 交付物

第一阶段完成后交付：

- 完整源码。
- `server/` 后端项目。
- `docker-compose.yml`。
- Prisma schema 和迁移。
- 可运行的本地数据库开发环境。
- 接入后端的手机 App。
- 新版 debug APK。
- 运行说明文档。
