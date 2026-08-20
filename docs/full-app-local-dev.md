# 心途完整 App 本地开发说明

本文说明如何在本机启动 Docker MySQL、Node 后端、React 前端，并把 Capacitor Android APK 安装到手机进行局域网联调。

## 1. 安装根依赖

```powershell
npm install
```

## 2. 启动数据库

项目使用本地 Docker MySQL。先确认 Docker Desktop 已启动，然后运行：

```powershell
npm run db:up
```

如需停止数据库容器：

```powershell
npm run db:down
```

## 3. 安装后端依赖

```powershell
npm run server:install
```

## 4. 配置后端环境变量

复制后端环境变量模板：

```powershell
Copy-Item server/.env.example server/.env
```

默认本地数据库连接通常为：

```text
DATABASE_URL=mysql://xintu:xintu_password@localhost:3307/xintu
SHADOW_DATABASE_URL=mysql://root:xintu_root_password@localhost:3307/xintu_shadow
PORT=3001
CORS_ORIGIN=http://localhost:5173,http://127.0.0.1:5173
```

`JWT_SECRET` 请保持为足够长的本地开发密钥。`GEMINI_API_KEY` 是可选项；数据库版启用后，移动端不应直接调用 Gemini，AI 润色应由 Node 后端代为调用。

Docker 容器内部仍使用 MySQL `3306`，但映射到电脑本机 `3307`，这样不会占用你电脑已有的 MySQL `3306` 端口。`SHADOW_DATABASE_URL` 只供 Prisma 本地迁移创建临时数据库使用，App 后端业务连接仍走普通 `xintu` 用户。

## 5. 迁移和种子数据

首次初始化数据库：

```powershell
npm run server:migrate -- --name init
npm run server:seed
```

如果数据库已经初始化，后续通常只需要按后端实际变更运行迁移。

## 6. 启动后端

在一个终端运行：

```powershell
npm run server:dev
```

后端默认监听：

```text
http://localhost:3001
```

健康检查地址：

```text
http://localhost:3001/api/health
```

## 7. 启动前端

在另一个终端运行：

```powershell
npm run dev:web
```

浏览器本地开发时，根目录 `.env` 可使用：

```text
VITE_API_BASE_URL=http://localhost:3001
```

## 8. API 冒烟检查

后端和数据库运行后，可以执行轻量 API 检查：

```powershell
npm run check --prefix server
```

预期输出包含：

```text
API smoke check passed.
```

## 9. 手机真机局域网联调

手机安装的 APK 运行在手机上，`localhost` 指向手机自己，不是电脑。因此，真机访问本机后端时必须使用电脑的局域网 IPv4 地址。

1. 确认手机和电脑连接同一个 Wi-Fi。
2. 在电脑上查看 IPv4 地址：

```powershell
ipconfig
```

找到当前 Wi-Fi 网卡的 `IPv4 地址`，例如 `192.168.1.23`。

3. 构建或同步 Android 前设置 API 地址：

```powershell
$env:VITE_API_BASE_URL="http://192.168.1.23:3001"
npm run android:sync
```

4. 确认后端仍在运行：

```powershell
npm run server:dev
```

5. 如手机无法访问接口，检查 Windows 防火墙。通常需要允许 Node.js 访问专用网络，或手动放行 TCP `3001` 端口。

## 10. APK 安装说明

生成的 APK 是 Android 安装包，本质上是一个压缩格式的二进制文件。如果在聊天软件、文件管理器或某些传输工具中直接预览，内容可能看起来像乱码，这是正常现象，不代表文件损坏。

安装步骤：

1. 把 `.apk` 文件传到手机。
2. 在手机文件管理器中点击 APK。
3. 如果系统提示风险或未知来源，允许当前文件管理器安装未知应用。
4. 完成安装后打开“心途”。

如果安装失败，优先确认文件后缀仍是 `.apk`，并且传输过程中没有被重命名为 `.txt`、`.zip` 或被安全软件截断。

## 11. 常用命令汇总

```powershell
npm run db:up
npm run server:install
Copy-Item server/.env.example server/.env
npm run server:migrate -- --name init
npm run server:seed
npm run server:dev
npm run dev:web
npm run check --prefix server
npm run lint
npm run build:web
npm run android:sync
```

## App 内版本更新流程

Android 普通应用不能静默更新自己。心途的本地更新流程是：旧版本 App 启动后请求后端版本接口，如果发现新版 APK，就弹出更新窗口；用户点击“立即更新”后，系统会打开 APK 下载或安装流程，仍然需要用户确认安装。

发布一个新的本地 APK 版本：

1. 修改 `android/app/build.gradle` 里的 `versionCode` 和 `versionName`。`versionCode` 必须比旧版本大。
2. 使用当前电脑局域网 IP 构建新版 APK：

```powershell
$env:VITE_API_BASE_URL="http://<电脑IPv4>:3001"
$env:VITE_APP_VERSION_CODE="<versionCode>"
$env:VITE_APP_VERSION_NAME="<versionName>"
npm run android:sync
```

3. 使用 Gradle 生成 APK。
4. 将 APK 复制到 `server/public/downloads/`，例如：

```powershell
Copy-Item android/app/build/outputs/apk/debug/app-debug.apk server/public/downloads/xintu-1.1.0.apk -Force
```

5. 修改 `server/.env` 中的版本发布配置：

```text
APP_LATEST_VERSION_CODE=2
APP_LATEST_VERSION_NAME=1.1.0
APP_MIN_SUPPORTED_VERSION_CODE=1
APP_FORCE_UPDATE=false
APP_APK_URL=http://<电脑IPv4>:3001/downloads/xintu-1.1.0.apk
APP_RELEASE_NOTES=修复登录网络请求问题|新增应用内版本更新提示
APP_PUBLISHED_AT=2026-05-24T00:00:00.000Z
```

6. 重启后端。
7. 旧版本 App 启动后会请求 `/api/app/version`，如果发现 `APP_LATEST_VERSION_CODE` 更高，就显示更新弹窗。
