export const AUTH_EMAIL_KEY = "xintu.auth.lastEmail.v1";

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function isValidEmailFormat(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function loadRememberedAuthEmail(storage: StorageLike = localStorage) {
  try {
    return (storage.getItem(AUTH_EMAIL_KEY) ?? "").trim();
  } catch {
    return "";
  }
}

export function saveRememberedAuthEmail(email: string, storage: StorageLike = localStorage) {
  const normalized = email.trim();
  if (!normalized) {
    clearRememberedAuthEmail(storage);
    return;
  }

  try {
    storage.setItem(AUTH_EMAIL_KEY, normalized);
  } catch {
    // ignore storage failures
  }
}

export function clearRememberedAuthEmail(storage: StorageLike = localStorage) {
  try {
    storage.removeItem(AUTH_EMAIL_KEY);
  } catch {
    // ignore storage failures
  }
}
