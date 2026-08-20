# Android / APK 构建说明

本文说明如何把心途 React/Capacitor 前端同步到 Android 工程，并构建可安装的调试 APK。本文不要求生成发布签名包。

## 1. 准备工具

- Node.js 20 或更新版本
- Android Studio
- Android SDK、Android SDK Build-Tools、Android Platform-Tools
- JDK。若使用命令行 Gradle 构建，需要正确设置 `JAVA_HOME`

先安装根依赖：

```powershell
npm install
```

## 2. 配置 API 地址

浏览器本地调试可以使用：

```text
VITE_API_BASE_URL=http://localhost:3001
```

如果要把 APK 安装到手机并访问电脑上的 Node 后端，必须改为电脑在同一 Wi-Fi 下的 IPv4 地址：

```powershell
ipconfig
$env:VITE_API_BASE_URL="http://<电脑IPv4地址>:3001"
```

示例：

```powershell
$env:VITE_API_BASE_URL="http://192.168.1.23:3001"
```

手机和电脑需要连接同一个 Wi-Fi。Windows 防火墙可能需要允许 Node.js 访问专用网络，或放行 TCP `3001` 端口。

## 3. 同步 Web 资源到 Android

```powershell
npm run android:sync
```

该命令会先运行 `npm run build:web`，再把 `dist/` 同步到 `android/app/src/main/assets/public/`。

## 4. 使用 Android Studio 构建 APK

打开 Android 工程：

```powershell
npm run android:open
```

等待 Gradle Sync 完成后，选择：

```text
Build > Build Bundle(s) / APK(s) > Build APK(s)
```

调试 APK 通常生成在：

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

## 5. 使用命令行构建 APK

如果本机 JDK 和 Android SDK 已配置，可以在项目根目录运行：

```powershell
Push-Location android
.\gradlew.bat assembleDebug --no-daemon --console=plain
Pop-Location
```

如果本机使用固定 JDK/SDK 路径，可先设置环境变量：

```powershell
$env:JAVA_HOME="D:\old java"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
Push-Location android
.\gradlew.bat assembleDebug --no-daemon --console=plain
Pop-Location
```

## 6. 安装到手机

把 `app-debug.apk` 传到手机后，在文件管理器里点击安装。Android 可能提示“未知来源应用”，需要允许当前文件管理器安装未知应用。

APK 本质是 Android 安装包，也是一种压缩格式的二进制文件。如果某些工具尝试直接打开它，看到乱码或不可读内容是正常现象；不要把它当作文本文件打开，直接在 Android 手机上安装即可。

## 7. 常见问题

如果 App 在手机上无法连接后端：

- 确认后端正在电脑上运行：`npm run server:dev`
- 确认 APK 构建前设置了 `VITE_API_BASE_URL=http://<电脑IPv4地址>:3001`
- 确认手机和电脑在同一个 Wi-Fi
- 确认 Windows 防火墙放行 Node.js 或 TCP `3001`

如果安装失败：

- 确认文件后缀是 `.apk`
- 确认 APK 传输完整，没有被聊天工具重命名或压缩
- 确认手机允许安装未知来源应用
