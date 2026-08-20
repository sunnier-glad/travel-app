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
