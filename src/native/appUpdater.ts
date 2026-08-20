import { Capacitor, registerPlugin } from "@capacitor/core";

type StartUpdateOptions = {
  url: string;
  versionName: string;
};

type StartUpdateResult = {
  status: "installer_opened";
};

type AppUpdaterPlugin = {
  startUpdate(options: StartUpdateOptions): Promise<StartUpdateResult>;
};

const AppUpdater = registerPlugin<AppUpdaterPlugin>("AppUpdater");

export function canUseNativeUpdater() {
  return Capacitor.getPlatform() === "android";
}

export function startNativeUpdate(options: StartUpdateOptions) {
  return AppUpdater.startUpdate(options);
}
