import { Browser } from "@capacitor/browser";
import { useState } from "react";
import type { AppVersionInfo } from "../api/app";
import { canUseNativeUpdater, startNativeUpdate } from "../native/appUpdater";
import { currentAppVersion } from "../version";

type UpdateDialogProps = {
  update: AppVersionInfo;
  onDismiss: () => void;
};

export function UpdateDialog({ update, onDismiss }: UpdateDialogProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [status, setStatus] = useState("");
  const releaseNotes = update.releaseNotes.length > 0 ? update.releaseNotes : ["修复已知问题，提升使用体验。"];

  const openBrowserDownload = async () => {
    await Browser.open({ url: update.apkUrl });
  };

  const startUpdate = async () => {
    if (isDownloading) return;
    setIsDownloading(true);
    setStatus(canUseNativeUpdater() ? "正在下载更新包，完成后会自动打开安装界面。" : "正在打开下载链接。");
    try {
      if (canUseNativeUpdater()) {
        await startNativeUpdate({
          url: update.apkUrl,
          versionName: update.latestVersionName
        });
        setStatus("安装界面已打开，请按系统提示完成安装。");
        return;
      }
      await openBrowserDownload();
      setStatus("下载链接已打开。");
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "下载更新失败，请稍后重试。");
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/35 px-4 pb-[calc(env(safe-area-inset-bottom)+18px)] sm:items-center sm:pb-4">
      <div className="w-full max-w-[420px] rounded-[28px] bg-white p-5 shadow-2xl">
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">版本更新</p>
          <h2 className="mt-2 text-xl font-extrabold text-slate-950">发现新版本</h2>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            当前 {currentAppVersion.name}，可更新到 {update.latestVersionName}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 p-4">
          <p className="text-sm font-extrabold text-slate-900">更新内容</p>
          <ul className="mt-2 space-y-2 text-sm leading-6 text-slate-600">
            {releaseNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>

        {status ? <div className="mt-4 rounded-2xl bg-slate-950 px-4 py-3 text-sm font-semibold leading-6 text-white">{status}</div> : null}

        <div className="mt-5 grid grid-cols-2 gap-3">
          {update.forceUpdate ? null : (
            <button className="ios-button bg-slate-100 text-slate-700 disabled:opacity-60" type="button" onClick={onDismiss} disabled={isDownloading}>
              稍后
            </button>
          )}
          <button
            className={`ios-button bg-slate-950 text-white disabled:bg-slate-300 ${update.forceUpdate ? "col-span-2" : ""}`}
            type="button"
            onClick={() => void startUpdate()}
            disabled={isDownloading}
          >
            {isDownloading ? "下载中..." : "下载更新"}
          </button>
        </div>

        {canUseNativeUpdater() ? (
          <button type="button" onClick={() => void openBrowserDownload()} className="mt-3 w-full text-center text-xs font-bold text-slate-400">
            下载失败时点这里使用浏览器下载
          </button>
        ) : null}
      </div>
    </div>
  );
}
