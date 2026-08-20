# 心途 Android Source

心途是一个移动端优先的旅行社区 App。当前项目包含两种运行方式：

- 原型 / 本地 UI 模式：只运行 Vite 前端，用于查看界面和基础交互。
- 完整数据库模式：使用 Docker MySQL、本地 Node 后端、React 前端和 Capacitor Android，数据读写进入本地数据库。

## 环境要求

- Node.js 20 或更新版本
- Docker Desktop，并启用 `docker compose`
- Android Studio、Android SDK、Android Build-Tools
- 可用的 JDK，命令行构建时需要配置 `JAVA_HOME`

## 原型 / 本地 UI 模式

```powershell
npm install
npm run dev:web
```

如需同步到 Android 工程：

```powershell
npm run build:web
npm run android:sync
npm run android:open
```

## 完整数据库模式快速启动

第一次运行：

```powershell
npm install
npm run db:up
npm run server:install
Copy-Item server/.env.example server/.env
npm run server:migrate -- --name init
npm run server:seed
```

启动后端和前端需要两个终端：

```powershell
npm run server:dev
```

```powershell
npm run dev:web
```

浏览器本地调试时，根目录 `.env` 或终端环境变量可使用：

```text
VITE_API_BASE_URL=http://localhost:3001
```

手机真机安装 APK 后访问电脑后端时，不能使用 `localhost`，需要把 `VITE_API_BASE_URL` 改成电脑在同一 Wi-Fi 下的 IPv4 地址，例如：

```powershell
ipconfig
$env:VITE_API_BASE_URL="http://192.168.1.23:3001"
npm run android:sync
```

Windows 防火墙可能会拦截手机访问本机 Node 后端，需要允许 Node.js 或放行 TCP `3001` 端口。

## 文档

- 完整本地开发和真机联调：[docs/full-app-local-dev.md](docs/full-app-local-dev.md)
- Android/APK 构建说明：[docs/android-build.md](docs/android-build.md)
