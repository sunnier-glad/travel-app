import type { TabId } from "../types";

export interface AppBackNavigationState {
  hasUpdateDialog: boolean;
  hasMessageToast: boolean;
  hasChatModal: boolean;
  hasTripMatesModal: boolean;
  hasFriendsModal: boolean;
  hasUserProfileModal: boolean;
  hasSelectedPost: boolean;
  activeTab: TabId;
}

export type AppBackNavigationAction =
  | "dismiss-update"
  | "dismiss-toast"
  | "close-chat"
  | "close-tripmates"
  | "close-friends"
  | "close-user-profile"
  | "close-post"
  | "exit-app";

export function getNextBackAction(state: AppBackNavigationState): AppBackNavigationAction {
  if (state.hasUpdateDialog) return "dismiss-update";
  if (state.hasMessageToast) return "dismiss-toast";
  if (state.hasChatModal) return "close-chat";
  if (state.hasTripMatesModal) return "close-tripmates";
  if (state.hasFriendsModal) return "close-friends";
  if (state.hasUserProfileModal) return "close-user-profile";
  if (state.hasSelectedPost) return "close-post";
  return "exit-app";
}
