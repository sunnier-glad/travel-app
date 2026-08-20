# 心途 Travel App

心途是一款移动端优先的旅行社区 App，包含游记发布、目的地内容、旅行足迹、同行招募、好友私信和 AI 行程分析。仓库同时提供 React Web 前端、Capacitor Android 工程、Node.js API 与 Prisma/MySQL 数据层。

## 主要功能

- 旅行社区：分类推荐、搜索、点赞、收藏、评论和浏览量统计
- 多图游记：相册上传、长按拖动排序、首图封面和大图预览
- 目的地：城市内容聚合、相关游记与旅行数据
- 旅行足迹：打卡时间线、高德地图标点和城市统计
- 同行招募：申请、审核、人数状态与招募完成控制
- 社交消息：用户主页、好友关系、私信、通知和未读角标
- 个人中心：头像与资料编辑、AI 方案、草稿和已发布内容
- 账号安全：邮箱验证码注册、找回密码和修改绑定邮箱
- AI 分析：行程生成、方案保存、调整及景点记忆配对小游戏
- Android：系统返回键分层处理、应用内版本检查和 APK 更新

## 技术栈

| 模块 | 技术 |
| --- | --- |
| 前端 | React 19、TypeScript、Vite 6、Tailwind CSS 4、Motion |
| 移动端 | Capacitor 7、Android Gradle |
| 后端 | Node.js、Express、TypeScript、Zod |
| 数据库 | MySQL 8、Prisma 6 |
| 外部服务 | 高德地图 JS API、DashScope / Gemini、SMTP |

## 项目结构

```text
.
├─ android/                 # Capacitor Android 工程
├─ assets/                  # 应用图标等源素材
├─ docs/                    # 开发、构建和设计文档
├─ scripts/                 # 数据与运维辅助脚本
├─ server/                  # Express API、Prisma schema 和 migrations
├─ src/                     # React 应用源码
├─ docker-compose.yml       # 本地 MySQL
├─ capacitor.config.ts
└─ vite.config.ts
```

## 环境要求

- Node.js 20+
- npm 10+
- Docker Desktop（本地 MySQL）
- Android Studio、Android SDK 和 JDK 21（构建 APK 时）

## 本地启动

1. 安装依赖并准备环境变量：

```powershell
npm ci
npm --prefix server ci
Copy-Item .env.example .env.local
Copy-Item server/.env.example server/.env
```

2. 启动 MySQL，生成 Prisma Client 并执行迁移：

```powershell
npm run db:up
npm --prefix server run prisma:generate
npm run server:migrate -- --name local_setup
npm run server:seed
```

3. 分别启动后端和前端：

```powershell
npm run server:dev
```

```powershell
npm run dev:web
```

前端默认访问 `http://localhost:5173`，API 默认访问 `http://localhost:3001`。

## 环境配置

所有真实凭据只能写入已忽略的 `.env.local` 和 `server/.env`，不要提交到 Git。

前端常用变量：

```text
VITE_API_BASE_URL=http://localhost:3001
VITE_AMAP_KEY=
VITE_AMAP_SECURITY_CODE=
VITE_APP_VERSION_CODE=1
VITE_APP_VERSION_NAME=1.0.0
```

后端常用变量：

```text
DATABASE_URL=
JWT_SECRET=
DASHSCOPE_API_KEY=
GEMINI_API_KEY=
SMTP_USER=
SMTP_PASS=
SMTP_FROM=
```

真机连接电脑后端时，`VITE_API_BASE_URL` 需要改为电脑在同一局域网中的 IPv4 地址，不能使用 `localhost`。

## 检查与构建

```powershell
# 前端类型检查
npm run lint

# Web 构建
npm run build:web

# 后端类型构建
npm --prefix server run build

# 同步 Android Web 资源和插件
npm run android:sync
```

运行仓库内 Node 测试：

```powershell
Get-ChildItem src,server/src -Recurse -Filter *.test.ts |
  ForEach-Object { node --import tsx --test $_.FullName }
```

构建 Android Debug APK：

```powershell
Set-Location android
./gradlew assembleDebug
```

输出位于 `android/app/build/outputs/apk/debug/app-debug.apk`。

## 远程数据脚本

`scripts/seed-remote-travel-data.cjs` 不保存服务器凭据。运行前需显式提供：

```text
XINTU_SSH_HOST=
XINTU_SSH_PORT=22
XINTU_SSH_USER=
XINTU_SSH_PASSWORD=
```

## 安全说明

- `.env*`、签名证书、APK、上传文件、日志和构建产物均被忽略。
- 示例配置只包含占位值，不包含生产数据库、SMTP、地图或 AI 密钥。
- 公开提交前建议执行凭据扫描，并立即轮换任何曾在聊天、日志或截图中暴露的密钥。

## 更多文档

- [完整本地开发与真机联调](docs/full-app-local-dev.md)
- [Android / APK 构建](docs/android-build.md)
- [安全策略](SECURITY.md)
