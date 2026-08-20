const env = (import.meta as ImportMeta & { env?: Record<string, string | undefined> }).env;

function parseVersionCode(value: string | undefined) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
}

export const currentAppVersion = {
  code: parseVersionCode(env?.VITE_APP_VERSION_CODE ?? "68"),
  name: env?.VITE_APP_VERSION_NAME ?? "1.5.51"
};
