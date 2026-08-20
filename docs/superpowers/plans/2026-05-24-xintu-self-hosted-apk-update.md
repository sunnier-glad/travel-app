# Xintu Self-Hosted APK Update Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a self-hosted Android APK update flow where the app checks the backend for a newer version, shows an update prompt, and opens the APK download/install flow.

**Architecture:** The backend exposes version metadata at `/api/app/version` and serves APK files from `/downloads`. The frontend checks that endpoint once at startup, compares the remote `latestVersionCode` with a build-time local version code, then shows an iPhone-style update dialog. The update button opens the APK URL with Capacitor Browser so Android can hand off downloading/installing to the system browser/installer.

**Tech Stack:** React + TypeScript + Vite + Capacitor Android, Node.js + Express, zod configuration validation, Capacitor Browser plugin.

---

## File Map

- Modify: `server/src/config.ts`
  - Add typed app-update environment variables.
  - Export `appUpdateConfig`.
- Create: `server/src/routes/app.ts`
  - Add `GET /api/app/version`.
- Modify: `server/src/app.ts`
  - Serve `server/public` static files under root.
  - Mount `/api/app`.
- Create: `server/public/downloads/.gitkeep`
  - Keep the download directory in source packages.
- Modify: `server/.env.example`
  - Document app-update environment variables.
- Modify: `server/.env`
  - Set local app-update defaults for current hotspot IP.
- Modify: `server/src/scripts/check-api.ts`
  - Add smoke checks for `/api/app/version`.
- Modify: `package.json`
  - Add `@capacitor/browser`.
  - Optionally add update build helper scripts.
- Modify: `package-lock.json`
  - Lock the new dependency.
- Create: `src/api/app.ts`
  - Fetch app version metadata.
- Create: `src/version.ts`
  - Read current version from Vite env.
- Create: `src/hooks/useAppUpdate.ts`
  - Compare versions and expose dialog state/actions.
- Create: `src/components/UpdateDialog.tsx`
  - Render the update prompt and open APK URL.
- Modify: `src/App.tsx`
  - Run update check and render dialog.
- Modify: `android/app/build.gradle`
  - Keep current version fields explicit; bump only when publishing a new APK.
- Modify: `docs/full-app-local-dev.md`
  - Add local APK update publishing workflow.

---

### Task 1: Backend Version Endpoint And Static APK Hosting

**Files:**
- Modify: `server/src/config.ts`
- Create: `server/src/routes/app.ts`
- Modify: `server/src/app.ts`
- Create: `server/public/downloads/.gitkeep`
- Modify: `server/.env.example`
- Modify: `server/.env`

- [ ] **Step 1: Extend backend config**

In `server/src/config.ts`, replace the schema/export block with this structure while preserving the existing imports:

```ts
const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(16),
  PORT: z.coerce.number().default(3001),
  CORS_ORIGIN: z
    .string()
    .default(
      "http://localhost,http://localhost:5173,http://127.0.0.1:5173,https://localhost,capacitor://localhost,ionic://localhost"
    ),
  GEMINI_API_KEY: z.string().optional(),
  APP_LATEST_VERSION_CODE: z.coerce.number().int().positive().default(1),
  APP_LATEST_VERSION_NAME: z.string().min(1).default("1.0"),
  APP_MIN_SUPPORTED_VERSION_CODE: z.coerce.number().int().positive().default(1),
  APP_FORCE_UPDATE: z
    .string()
    .default("false")
    .transform((value) => value.toLowerCase() === "true"),
  APP_APK_URL: z.string().url().default("http://localhost:3001/downloads/xintu-1.0.apk"),
  APP_RELEASE_NOTES: z.string().default("本地开发版本"),
  APP_PUBLISHED_AT: z.string().datetime().default("2026-05-24T00:00:00.000Z")
});

export const config = envSchema.parse(process.env);
export const corsOrigins = config.CORS_ORIGIN.split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const appUpdateConfig = {
  latestVersionCode: config.APP_LATEST_VERSION_CODE,
  latestVersionName: config.APP_LATEST_VERSION_NAME,
  minSupportedVersionCode: config.APP_MIN_SUPPORTED_VERSION_CODE,
  forceUpdate: config.APP_FORCE_UPDATE,
  apkUrl: config.APP_APK_URL,
  releaseNotes: config.APP_RELEASE_NOTES.split("|")
    .map((note) => note.trim())
    .filter(Boolean),
  publishedAt: config.APP_PUBLISHED_AT
};
```

- [ ] **Step 2: Add app route**

Create `server/src/routes/app.ts`:

```ts
import { Router } from "express";
import { appUpdateConfig } from "../config.js";

const router = Router();

router.get("/version", (_req, res) => {
  res.json(appUpdateConfig);
});

export default router;
```

- [ ] **Step 3: Mount route and static downloads**

Modify `server/src/app.ts`:

```ts
import path from "node:path";
import cors from "cors";
import express from "express";
import { corsOrigins } from "./config.js";
import appRoutes from "./routes/app.js";
```

Add these constants after imports:

```ts
const publicDir = path.resolve(process.cwd(), "public");
```

Add static hosting before API routes:

```ts
app.use(express.static(publicDir));
```

Mount the app routes before the existing auth route:

```ts
app.use("/api/app", appRoutes);
```

The route order should be:

```ts
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.use("/api/app", appRoutes);
app.use("/api/auth", authRoutes);
```

- [ ] **Step 4: Create download directory placeholder**

Create `server/public/downloads/.gitkeep` as an empty file.

- [ ] **Step 5: Add env defaults**

Append these lines to both `server/.env.example` and `server/.env`:

```text
APP_LATEST_VERSION_CODE=1
APP_LATEST_VERSION_NAME=1.0
APP_MIN_SUPPORTED_VERSION_CODE=1
APP_FORCE_UPDATE=false
APP_APK_URL=http://10.34.16.195:3001/downloads/xintu-1.0.apk
APP_RELEASE_NOTES=本地开发版本
APP_PUBLISHED_AT=2026-05-24T00:00:00.000Z
```

Do not remove the existing database, JWT, port, CORS, or Gemini variables.

- [ ] **Step 6: Verify backend build**

Run:

```powershell
npm run build --prefix server
```

Expected:

```text
> xintu-server@0.1.0 build
> tsc -p tsconfig.json
```

No TypeScript errors.

- [ ] **Step 7: Restart backend and verify endpoint**

Run:

```powershell
$connections = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
$pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($pidValue in $pids) { Stop-Process -Id $pidValue -Force }
Start-Sleep -Seconds 1
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','server:dev' -WorkingDirectory 'D:\ShiXiZunBei\手机端\心途' -RedirectStandardOutput 'D:\ShiXiZunBei\手机端\心途\server-check.out.log' -RedirectStandardError 'D:\ShiXiZunBei\手机端\心途\server-check.err.log' -WindowStyle Hidden
Start-Sleep -Seconds 5
Invoke-WebRequest -UseBasicParsing 'http://127.0.0.1:3001/api/app/version' | Select-Object -ExpandProperty Content
```

Expected JSON contains:

```json
{
  "latestVersionCode": 1,
  "latestVersionName": "1.0",
  "forceUpdate": false
}
```

---

### Task 2: API Smoke Check Coverage

**Files:**
- Modify: `server/src/scripts/check-api.ts`

- [ ] **Step 1: Read the current check script**

Open `server/src/scripts/check-api.ts` and identify the existing helper style for `fetch`/assertions.

- [ ] **Step 2: Add version endpoint assertion**

Add a check after the health check and before auth/login checks:

```ts
const versionResponse = await fetch(`${baseUrl}/api/app/version`);
assert(versionResponse.ok, "app version endpoint should return ok");
const versionPayload = (await versionResponse.json()) as {
  latestVersionCode?: number;
  latestVersionName?: string;
  minSupportedVersionCode?: number;
  forceUpdate?: boolean;
  apkUrl?: string;
  releaseNotes?: string[];
  publishedAt?: string;
};

assert(typeof versionPayload.latestVersionCode === "number", "latestVersionCode should be a number");
assert(typeof versionPayload.latestVersionName === "string", "latestVersionName should be a string");
assert(typeof versionPayload.minSupportedVersionCode === "number", "minSupportedVersionCode should be a number");
assert(typeof versionPayload.forceUpdate === "boolean", "forceUpdate should be a boolean");
assert(typeof versionPayload.apkUrl === "string" && versionPayload.apkUrl.startsWith("http"), "apkUrl should be an HTTP URL");
assert(Array.isArray(versionPayload.releaseNotes), "releaseNotes should be an array");
assert(typeof versionPayload.publishedAt === "string", "publishedAt should be a string");
```

Use the existing `assert` helper if the file already defines one. If the file uses a different helper name, keep that local pattern and preserve the same assertions.

- [ ] **Step 3: Run smoke check**

Ensure backend and database are running, then run:

```powershell
npm run check --prefix server
```

Expected:

```text
API smoke check passed.
```

---

### Task 3: Frontend Version API And Build-Time Version Source

**Files:**
- Create: `src/api/app.ts`
- Create: `src/version.ts`
- Modify: `vite-env.d.ts` if present; otherwise use local type casting as existing code does.

- [ ] **Step 1: Add version API client**

Create `src/api/app.ts`:

```ts
import { apiRequest } from "./client";

export type AppVersionInfo = {
  latestVersionCode: number;
  latestVersionName: string;
  minSupportedVersionCode: number;
  forceUpdate: boolean;
  apkUrl: string;
  releaseNotes: string[];
  publishedAt: string;
};

export function getAppVersion() {
  return apiRequest<AppVersionInfo>("/api/app/version");
}
```

- [ ] **Step 2: Add current version module**

Create `src/version.ts`:

```ts
const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;

function parseVersionCode(value: string | undefined) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export const currentAppVersion = {
  code: parseVersionCode(env?.VITE_APP_VERSION_CODE),
  name: env?.VITE_APP_VERSION_NAME ?? "1.0"
};
```

- [ ] **Step 3: Run frontend type check**

Run:

```powershell
npm run lint
```

Expected: TypeScript exits with code 0.

---

### Task 4: Update Hook And Dialog UI

**Files:**
- Create: `src/hooks/useAppUpdate.ts`
- Create: `src/components/UpdateDialog.tsx`
- Modify: `package.json`
- Modify: `package-lock.json`

- [ ] **Step 1: Add Capacitor Browser dependency**

Run:

```powershell
npm install @capacitor/browser
```

Expected:
- `package.json` includes `@capacitor/browser`.
- `package-lock.json` updates.

- [ ] **Step 2: Create update hook**

Create `src/hooks/useAppUpdate.ts`:

```ts
import { useCallback, useEffect, useMemo, useState } from "react";
import { getAppVersion, type AppVersionInfo } from "../api/app";
import { currentAppVersion } from "../version";

type UpdateState = {
  isChecking: boolean;
  update: AppVersionInfo | null;
  error: string;
  dismissed: boolean;
};

export function useAppUpdate() {
  const [state, setState] = useState<UpdateState>({
    isChecking: false,
    update: null,
    error: "",
    dismissed: false
  });

  const checkForUpdate = useCallback(async () => {
    setState((current) => ({ ...current, isChecking: true, error: "" }));
    try {
      const version = await getAppVersion();
      const hasUpdate = version.latestVersionCode > currentAppVersion.code;
      setState((current) => ({
        ...current,
        isChecking: false,
        update: hasUpdate ? version : null,
        dismissed: hasUpdate ? current.dismissed : false
      }));
    } catch (error) {
      setState((current) => ({
        ...current,
        isChecking: false,
        error: error instanceof Error ? error.message : "版本检查失败"
      }));
    }
  }, []);

  useEffect(() => {
    void checkForUpdate();
  }, [checkForUpdate]);

  const dismiss = useCallback(() => {
    setState((current) => ({ ...current, dismissed: true }));
  }, []);

  const visibleUpdate = useMemo(() => {
    if (!state.update) return null;
    if (state.update.forceUpdate) return state.update;
    return state.dismissed ? null : state.update;
  }, [state.dismissed, state.update]);

  return {
    currentVersion: currentAppVersion,
    update: visibleUpdate,
    isChecking: state.isChecking,
    error: state.error,
    dismiss,
    checkForUpdate
  };
}
```

- [ ] **Step 3: Create update dialog component**

Create `src/components/UpdateDialog.tsx`:

```tsx
import { Browser } from "@capacitor/browser";
import type { AppVersionInfo } from "../api/app";

type UpdateDialogProps = {
  update: AppVersionInfo;
  onDismiss: () => void;
};

export function UpdateDialog({ update, onDismiss }: UpdateDialogProps) {
  const openUpdate = async () => {
    await Browser.open({ url: update.apkUrl });
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/35 px-4 pb-[calc(env(safe-area-inset-bottom)+18px)] sm:items-center sm:pb-4">
      <div className="w-full max-w-[420px] rounded-[28px] bg-white p-5 shadow-2xl">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">版本更新</p>
          <h2 className="mt-2 text-xl font-extrabold text-slate-950">发现新版本</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">心途 {update.latestVersionName} 已准备好</p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-extrabold text-slate-900">更新内容</p>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-600">
            {update.releaseNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {update.forceUpdate ? null : (
            <button className="ios-button bg-slate-100 text-slate-700" type="button" onClick={onDismiss}>
              稍后
            </button>
          )}
          <button
            className={`ios-button bg-slate-950 text-white ${update.forceUpdate ? "col-span-2" : ""}`}
            type="button"
            onClick={openUpdate}
          >
            立即更新
          </button>
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Run frontend type check**

Run:

```powershell
npm run lint
```

Expected: TypeScript exits with code 0.

---

### Task 5: App Startup Integration

**Files:**
- Modify: `src/App.tsx`

- [ ] **Step 1: Import update hook and dialog**

Add imports near other component imports:

```ts
import { UpdateDialog } from "./components/UpdateDialog";
import { useAppUpdate } from "./hooks/useAppUpdate";
```

- [ ] **Step 2: Initialize update hook**

Inside `App()`, after the state declarations, add:

```ts
const appUpdate = useAppUpdate();
```

- [ ] **Step 3: Render update dialog**

In the returned JSX, before the closing `</div>` of `.app-shell`, add:

```tsx
{appUpdate.update ? <UpdateDialog update={appUpdate.update} onDismiss={appUpdate.dismiss} /> : null}
```

Place this after `BottomNav` so the update dialog overlays the full app.

- [ ] **Step 4: Run checks**

Run:

```powershell
npm run lint
npm run build:web
```

Expected:
- `npm run lint` exits with code 0.
- `npm run build:web` prints a successful Vite build.

---

### Task 6: Android Sync, Download Plugin Registration, And APK Build

**Files:**
- Modify through generated sync: `android/`
- Read/verify: `android/app/build.gradle`

- [ ] **Step 1: Sync Capacitor after adding Browser plugin**

Run with the current hotspot IP:

```powershell
$env:VITE_API_BASE_URL="http://10.34.16.195:3001"
$env:VITE_APP_VERSION_CODE="1"
$env:VITE_APP_VERSION_NAME="1.0"
npm run android:sync
```

Expected:
- Vite build succeeds.
- Capacitor sync succeeds.
- Android plugins update includes Browser plugin.

- [ ] **Step 2: Build Android APK**

Run:

```powershell
$env:JAVA_HOME="D:\old java"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
& "C:\Users\曹毅\.gradle\wrapper\dists\gradle-8.14-bin\2yc9rdobpnrnzfbln4rtd27yw\gradle-8.14\bin\gradle.bat" assembleDebug --no-daemon --console=plain
```

from:

```text
D:\ShiXiZunBei\手机端\心途\android
```

Expected:

```text
BUILD SUCCESSFUL
```

- [ ] **Step 3: Copy APK to versioned package folder**

Run from project root:

```powershell
New-Item -ItemType Directory -Force -Path "dist-packages\版本3" | Out-Null
Copy-Item -Force -Path "android\app\build\outputs\apk\debug\app-debug.apk" -Destination "dist-packages\版本3\xintu-update-flow-v1.apk"
```

- [ ] **Step 4: Verify APK signature**

Run:

```powershell
$env:JAVA_HOME="D:\old java"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$apkSigner = Get-ChildItem -Path "$env:ANDROID_HOME\build-tools" -Recurse -Filter apksigner.bat | Sort-Object FullName -Descending | Select-Object -First 1 -ExpandProperty FullName
& $apkSigner verify --verbose "dist-packages\版本3\xintu-update-flow-v1.apk"
```

Expected:

```text
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
```

---

### Task 7: Publish A Test Update APK From Version 1 To Version 2

**Files:**
- Modify: `android/app/build.gradle`
- Modify: `server/.env`
- Use: `server/public/downloads/`
- Create: `dist-packages/版本4/xintu-1.1.0.apk`

- [ ] **Step 1: Bump Android version for update target**

In `android/app/build.gradle`, change:

```gradle
versionCode 1
versionName "1.0"
```

to:

```gradle
versionCode 2
versionName "1.1.0"
```

- [ ] **Step 2: Build version 2 APK**

Run from project root:

```powershell
$env:VITE_API_BASE_URL="http://10.34.16.195:3001"
$env:VITE_APP_VERSION_CODE="2"
$env:VITE_APP_VERSION_NAME="1.1.0"
npm run android:sync
```

Then run from `android`:

```powershell
$env:JAVA_HOME="D:\old java"
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
& "C:\Users\曹毅\.gradle\wrapper\dists\gradle-8.14-bin\2yc9rdobpnrnzfbln4rtd27yw\gradle-8.14\bin\gradle.bat" assembleDebug --no-daemon --console=plain
```

Expected:

```text
BUILD SUCCESSFUL
```

- [ ] **Step 3: Copy version 2 APK to dist and backend downloads**

Run from project root:

```powershell
New-Item -ItemType Directory -Force -Path "dist-packages\版本4" | Out-Null
Copy-Item -Force -Path "android\app\build\outputs\apk\debug\app-debug.apk" -Destination "dist-packages\版本4\xintu-1.1.0.apk"
Copy-Item -Force -Path "dist-packages\版本4\xintu-1.1.0.apk" -Destination "server\public\downloads\xintu-1.1.0.apk"
```

- [ ] **Step 4: Advertise version 2 in backend env**

In `server/.env`, set:

```text
APP_LATEST_VERSION_CODE=2
APP_LATEST_VERSION_NAME=1.1.0
APP_MIN_SUPPORTED_VERSION_CODE=1
APP_FORCE_UPDATE=false
APP_APK_URL=http://10.34.16.195:3001/downloads/xintu-1.1.0.apk
APP_RELEASE_NOTES=修复登录网络请求问题|新增应用内版本更新提示
APP_PUBLISHED_AT=2026-05-24T00:00:00.000Z
```

- [ ] **Step 5: Restart backend and verify download**

Run:

```powershell
$connections = Get-NetTCPConnection -LocalPort 3001 -State Listen -ErrorAction SilentlyContinue
$pids = $connections | Select-Object -ExpandProperty OwningProcess -Unique
foreach ($pidValue in $pids) { Stop-Process -Id $pidValue -Force }
Start-Sleep -Seconds 1
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','server:dev' -WorkingDirectory 'D:\ShiXiZunBei\手机端\心途' -RedirectStandardOutput 'D:\ShiXiZunBei\手机端\心途\server-check.out.log' -RedirectStandardError 'D:\ShiXiZunBei\手机端\心途\server-check.err.log' -WindowStyle Hidden
Start-Sleep -Seconds 5
Invoke-WebRequest -UseBasicParsing 'http://10.34.16.195:3001/api/app/version' | Select-Object -ExpandProperty Content
Invoke-WebRequest -UseBasicParsing 'http://10.34.16.195:3001/downloads/xintu-1.1.0.apk' -Method Head | Select-Object StatusCode,Headers
```

Expected:
- Version JSON reports `latestVersionCode: 2`.
- APK HEAD request returns status `200`.

---

### Task 8: Documentation

**Files:**
- Modify: `docs/full-app-local-dev.md`

- [ ] **Step 1: Add update workflow section**

Append a section titled:

```markdown
## App 内版本更新流程
```

Include:

```markdown
1. 修改 `android/app/build.gradle` 的 `versionCode` 和 `versionName`。
2. 使用当前电脑局域网 IP 构建新版 APK：

```powershell
$env:VITE_API_BASE_URL="http://<电脑IPv4>:3001"
$env:VITE_APP_VERSION_CODE="<versionCode>"
$env:VITE_APP_VERSION_NAME="<versionName>"
npm run android:sync
```

3. 使用 Gradle 生成 APK。
4. 将 APK 复制到 `server/public/downloads/`。
5. 修改 `server/.env` 中的 `APP_LATEST_VERSION_CODE`、`APP_LATEST_VERSION_NAME`、`APP_APK_URL` 和 `APP_RELEASE_NOTES`。
6. 重启后端。
7. 旧版本 App 启动后会请求 `/api/app/version` 并显示更新弹窗。
```

Also document:

```markdown
Android 不允许普通应用静默更新自身。用户点击“立即更新”后，系统仍会要求确认下载和安装。
```

- [ ] **Step 2: Verify docs file remains readable**

Run:

```powershell
Get-Content docs\full-app-local-dev.md -Tail 80
```

Expected: the new update section is visible and not truncated.

---

### Task 9: Final Verification

**Files:**
- All modified files.

- [ ] **Step 1: Run backend build**

```powershell
npm run build --prefix server
```

Expected: TypeScript exits with code 0.

- [ ] **Step 2: Run API smoke check**

```powershell
npm run check --prefix server
```

Expected:

```text
API smoke check passed.
```

- [ ] **Step 3: Run frontend checks**

```powershell
npm run lint
npm run build:web
```

Expected: both commands exit with code 0.

- [ ] **Step 4: Run Android sync and build**

Use the same commands from Task 6 or Task 7, depending on which version is being delivered.

Expected:

```text
BUILD SUCCESSFUL
```

- [ ] **Step 5: Verify APK signature**

Use `apksigner verify --verbose` on the delivered APK.

Expected:

```text
Verifies
Verified using v1 scheme (JAR signing): true
Verified using v2 scheme (APK Signature Scheme v2): true
```

- [ ] **Step 6: Manual phone test**

On phone:
1. Install `dist-packages\版本3\xintu-update-flow-v1.apk`.
2. Keep computer connected to phone hotspot.
3. Confirm phone browser opens `http://10.34.16.195:3001/api/app/version`.
4. Start the app.
5. Confirm update dialog appears for version `1.1.0`.
6. Tap `立即更新`.
7. Confirm Android opens browser/download/install flow for `xintu-1.1.0.apk`.

Expected: update prompt appears and the update action reaches the APK installation/download flow.

---

## Execution Notes

- This workspace may not be a git repository. Do not include destructive git commands.
- Do not revert existing user changes.
- If the phone hotspot IP changes, update both `VITE_API_BASE_URL` and `APP_APK_URL`.
- Keep `applicationId "com.xintu.community"` unchanged or Android will treat the update APK as a different app.
- Debug updates must use a compatible debug signing key. Building from the same Android project on this machine should satisfy that for local testing.
