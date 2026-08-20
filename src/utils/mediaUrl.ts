import { apiBaseUrl } from "../api/client";

export const fallbackAvatarImage =
  "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=300&q=80";

function getOrigin(url: string) {
  try {
    return new URL(url).origin;
  } catch {
    return url.replace(/\/$/, "");
  }
}

function isLocalUploadUrl(url: URL) {
  const localHosts = new Set(["localhost", "127.0.0.1", "::1"]);
  return localHosts.has(url.hostname) && url.pathname.startsWith("/uploads/");
}

export function toDisplayMediaUrl(value: string | null | undefined, baseUrl = apiBaseUrl) {
  const source = value?.trim();
  if (!source) return "";

  const baseOrigin = getOrigin(baseUrl);
  if (source.startsWith("/uploads/")) return `${baseOrigin}${source}`;

  try {
    const url = new URL(source);
    if (isLocalUploadUrl(url)) return `${baseOrigin}${url.pathname}${url.search}`;
    return source;
  } catch {
    return source;
  }
}

export function getDisplayAvatar(value: string | null | undefined, baseUrl = apiBaseUrl) {
  return toDisplayMediaUrl(value, baseUrl) || fallbackAvatarImage;
}
