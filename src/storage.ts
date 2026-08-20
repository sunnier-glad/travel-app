import { initialState } from "./data";
import type { AppState } from "./types";

const STORAGE_KEY = "xintu.community.state.v1";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function loadAppState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;

    const parsed = JSON.parse(raw);
    if (!isRecord(parsed)) return initialState;

    return {
      ...initialState,
      ...parsed,
      posts: Array.isArray(parsed.posts) ? parsed.posts : initialState.posts,
      comments: Array.isArray(parsed.comments) ? parsed.comments : initialState.comments,
      destinations: Array.isArray(parsed.destinations) ? parsed.destinations : initialState.destinations,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : initialState.notifications,
      draft: isRecord(parsed.draft) ? { ...initialState.draft, ...parsed.draft } : initialState.draft,
      profile: isRecord(parsed.profile) ? { ...initialState.profile, ...parsed.profile } : initialState.profile
    } as AppState;
  } catch {
    return initialState;
  }
}

export function saveAppState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.warn("Failed to save local app state.", error);
  }
}

export function resetAppState() {
  localStorage.removeItem(STORAGE_KEY);
}
