package com.xintu.community;

import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.provider.Settings;
import androidx.core.content.FileProvider;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.File;

@CapacitorPlugin(name = "AppUpdater")
public class AppUpdaterPlugin extends Plugin {
    private Long pendingDownloadId;
    private File pendingApkFile;
    private PluginCall pendingCall;
    private BroadcastReceiver receiver;

    @PluginMethod
    public void startUpdate(PluginCall call) {
        String url = call.getString("url");
        String versionName = call.getString("versionName", "latest");
        if (url == null || url.trim().isEmpty()) {
            call.reject("缺少 APK 下载地址。");
            return;
        }
        if (pendingDownloadId != null) {
            call.reject("已有更新正在下载，请稍后。");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getContext().getPackageManager().canRequestPackageInstalls()) {
            Intent intent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
            intent.setData(Uri.parse("package:" + getContext().getPackageName()));
            getActivity().startActivity(intent);
            call.reject("请先允许心途安装未知应用，然后回到 App 再点击下载更新。");
            return;
        }

        try {
            File downloadDir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
            if (downloadDir == null) {
                call.reject("无法访问下载目录。");
                return;
            }
            if (!downloadDir.exists() && !downloadDir.mkdirs()) {
                call.reject("无法创建下载目录。");
                return;
            }

            String safeVersion = versionName.replaceAll("[^A-Za-z0-9._-]", "_");
            pendingApkFile = new File(downloadDir, "xintu-" + safeVersion + ".apk");
            if (pendingApkFile.exists()) {
                //noinspection ResultOfMethodCallIgnored
                pendingApkFile.delete();
            }

            DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url));
            request.setTitle("心途 " + versionName);
            request.setDescription("正在下载更新包");
            request.setMimeType("application/vnd.android.package-archive");
            request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            request.setDestinationUri(Uri.fromFile(pendingApkFile));
            request.setAllowedOverMetered(true);
            request.setAllowedOverRoaming(true);

            DownloadManager manager = (DownloadManager) getContext().getSystemService(Context.DOWNLOAD_SERVICE);
            if (manager == null) {
                call.reject("系统下载服务不可用。");
                return;
            }

            pendingCall = call;
            pendingDownloadId = manager.enqueue(request);
            registerDownloadReceiver();
        } catch (Exception error) {
            clearPending();
            call.reject(error.getMessage() != null ? error.getMessage() : "下载更新失败。");
        }
    }

    private void registerDownloadReceiver() {
        if (receiver != null) return;
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long completedId = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (pendingDownloadId == null || completedId != pendingDownloadId) return;
                handleDownloadComplete();
            }
        };
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            getContext().registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED);
        } else {
            getContext().registerReceiver(receiver, filter);
        }
    }

    private void handleDownloadComplete() {
        PluginCall call = pendingCall;
        File apkFile = pendingApkFile;
        try {
            unregisterDownloadReceiver();
            if (apkFile == null || !apkFile.exists()) {
                if (call != null) call.reject("更新包下载失败，请重试。");
                clearPending();
                return;
            }

            Uri apkUri = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", apkFile);
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(apkUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            getContext().startActivity(installIntent);

            if (call != null) {
                JSObject result = new JSObject();
                result.put("status", "installer_opened");
                call.resolve(result);
            }
        } catch (Exception error) {
            if (call != null) call.reject(error.getMessage() != null ? error.getMessage() : "打开安装器失败。");
        } finally {
            clearPending();
        }
    }

    private void unregisterDownloadReceiver() {
        if (receiver == null) return;
        try {
            getContext().unregisterReceiver(receiver);
        } catch (Exception ignored) {
            // Receiver may already be unregistered if Android destroys the plugin.
        }
        receiver = null;
    }

    private void clearPending() {
        pendingDownloadId = null;
        pendingApkFile = null;
        pendingCall = null;
    }

    @Override
    protected void handleOnDestroy() {
        unregisterDownloadReceiver();
        clearPending();
        super.handleOnDestroy();
    }
}
