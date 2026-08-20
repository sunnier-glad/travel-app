# Xintu Self-Hosted APK Update Design

Date: 2026-05-24

## Background

The current Xintu Android app is distributed as a locally built APK. During local development, the phone app connects to a Node.js backend running on the developer computer over the local network. Each new APK currently has to be transferred and installed manually.

The goal of this feature is to add a first version of an in-app update flow: when a newer APK is available, the app shows an update prompt. The user can tap update, download the APK from the backend, and complete installation through Android's system installer.

## Scope

This spec covers a self-hosted APK update mechanism for Android debug/local distribution.

In scope:
- Backend version metadata endpoint.
- Backend static APK download hosting.
- Android app startup update check.
- iPhone-style update prompt in the React UI.
- Version comparison using Android `versionCode`.
- Opening a downloadable APK URL from the app so Android can start the install/download flow.
- Documentation for publishing a new local APK version.

Out of scope:
- Silent background installation. Android does not allow normal apps to silently replace themselves.
- Google Play or app-store update integration.
- Production CDN, object storage, release signing, or cloud deployment.
- Differential/patch updates.
- JavaScript-only hot update.
- Forced update lock screen beyond the first UI prompt version.

## Product Behavior

When the app starts and the user has network access, it requests:

```text
GET /api/app/version
```

The backend responds with the latest Android version metadata:

```json
{
  "latestVersionCode": 2,
  "latestVersionName": "1.1.0",
  "minSupportedVersionCode": 1,
  "forceUpdate": false,
  "apkUrl": "http://10.34.16.195:3001/downloads/xintu-1.1.0.apk",
  "releaseNotes": [
    "修复登录网络请求问题",
    "优化首页加载体验"
  ],
  "publishedAt": "2026-05-24T00:00:00.000Z"
}
```

The app compares `latestVersionCode` with its installed `versionCode`.

If `latestVersionCode` is greater than the current app version:
- Show an update dialog.
- Display version name and release notes.
- Show `稍后` and `立即更新` buttons when `forceUpdate` is false.
- Show only `立即更新` when `forceUpdate` is true.

When the user taps `立即更新`:
- Open `apkUrl`.
- Android downloads or opens the APK through the system/browser flow.
- The user confirms installation in the Android installer.

If the update check fails:
- Do not block normal app use.
- Log or surface a quiet error only if needed for debugging.
- Avoid repeated disruptive prompts.

## UX

The update dialog follows the existing mobile app style and the user's requested iPhone-like software button style:
- Clean white modal surface.
- Compact rounded buttons.
- Primary button visually stronger than secondary.
- No emoji.
- Chinese copy.

Suggested copy:

```text
发现新版本
心途 1.1.0 已准备好

更新内容
修复登录网络请求问题
优化首页加载体验

稍后
立即更新
```

For forced updates:

```text
需要更新后继续使用
当前版本过旧，请安装新版本后继续使用。

立即更新
```

## Backend Design

Add an app route module:

```text
server/src/routes/app.ts
```

Register it in:

```text
server/src/app.ts
```

Endpoint:

```text
GET /api/app/version
```

The first implementation can use environment variables, which is simpler than adding a database table for one local development release record.

Environment variables:

```text
APP_LATEST_VERSION_CODE=2
APP_LATEST_VERSION_NAME=1.1.0
APP_MIN_SUPPORTED_VERSION_CODE=1
APP_FORCE_UPDATE=false
APP_APK_URL=http://10.34.16.195:3001/downloads/xintu-1.1.0.apk
APP_RELEASE_NOTES=修复登录网络请求问题|优化首页加载体验
APP_PUBLISHED_AT=2026-05-24T00:00:00.000Z
```

Static APK hosting:

```text
server/public/downloads/
```

Express should serve this folder:

```text
/downloads/<apk-file-name>
```

The route should validate and normalize numeric/boolean fields before responding.

## Frontend Design

Add a small update client and UI:

```text
src/api/app.ts
src/components/UpdateDialog.tsx
src/hooks/useAppUpdate.ts
```

Expected responsibilities:
- `src/api/app.ts`: fetch update metadata.
- `src/hooks/useAppUpdate.ts`: compare versions and expose dialog state.
- `src/components/UpdateDialog.tsx`: render the update prompt and action buttons.

The update check should run once during app startup after core app initialization. It should not block login or normal content loading.

Opening the APK URL can use the browser link flow in the first version. If needed later, a Capacitor native download/install plugin can replace it.

## Current Version Source

The Android app already defines version metadata in:

```text
android/app/build.gradle
```

Current values:

```text
versionCode 1
versionName "1.0"
```

The app needs access to its own installed version. Preferred options:
- Use Capacitor App plugin if added to the project.
- Or expose a build-time constant from Vite when building each APK.

For the first version, use a build-time constant if it keeps the implementation smaller:

```text
VITE_APP_VERSION_CODE=1
VITE_APP_VERSION_NAME=1.0
```

When building a new APK, update both Android Gradle version fields and frontend build-time constants so comparison remains accurate.

## Release Workflow

To publish a new local APK:

1. Increase `versionCode` and `versionName` in `android/app/build.gradle`.
2. Build the APK with the current backend IP in `VITE_API_BASE_URL`.
3. Copy the APK to:

```text
server/public/downloads/xintu-<versionName>.apk
```

4. Update backend app version environment variables.
5. Restart the backend.
6. Old installed app opens, checks `/api/app/version`, sees the new version, and prompts for update.

## Risks And Constraints

- Android requires user confirmation for APK installation.
- Some phones require allowing unknown app installation for the browser/file manager.
- Debug APK updates only work if the package id and signing certificate remain compatible.
- If the backend IP changes, old APKs may not reach the version endpoint until rebuilt or the backend is deployed to a stable address.
- If the APK URL is local-network-only, users must be on the same network as the backend computer.
- For public users, this should later move to a cloud server with HTTPS and a stable domain.

## Validation

Implementation should verify:
- `GET /api/app/version` returns valid JSON.
- `/downloads/<apk>` serves the APK file.
- Existing login and app API flows still work.
- Frontend build passes.
- Android sync/build passes.
- APK signature verification passes.
- Manual phone test:
  - Install version 1.
  - Backend advertises version 2.
  - App shows update prompt.
  - Tapping update opens the APK download/install flow.

## Acceptance Criteria

- App can detect that a newer APK exists.
- User sees a clear update dialog in Chinese.
- User can tap update and reach the APK download/install flow.
- Backend can change latest version metadata without changing frontend code.
- Normal app use is not blocked when update check fails and `forceUpdate` is false.
- Documentation explains how to publish a new local APK version.
