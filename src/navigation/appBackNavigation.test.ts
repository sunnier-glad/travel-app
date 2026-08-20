import assert from "node:assert/strict";
import test from "node:test";
import { getNextBackAction } from "./appBackNavigation";

const baseState = {
  hasUpdateDialog: false,
  hasMessageToast: false,
  hasChatModal: false,
  hasTripMatesModal: false,
  hasFriendsModal: false,
  hasUserProfileModal: false,
  hasSelectedPost: false,
  activeTab: "home" as const
};

test("back closes a selected post before exiting the app", () => {
  assert.equal(
    getNextBackAction({ ...baseState, hasSelectedPost: true }),
    "close-post"
  );
});

test("back exits the app when already on a non-home root tab", () => {
  assert.equal(
    getNextBackAction({ ...baseState, activeTab: "messages" }),
    "exit-app"
  );
});

test("back exits the app only when already on the home root state", () => {
  assert.equal(getNextBackAction(baseState), "exit-app");
});

test("back closes the topmost modal before page-level navigation", () => {
  assert.equal(
    getNextBackAction({ ...baseState, hasFriendsModal: true, hasSelectedPost: true }),
    "close-friends"
  );
});

test("back closes chat and keeps the underlying messages tab intact", () => {
  assert.equal(
    getNextBackAction({ ...baseState, activeTab: "messages", hasChatModal: true }),
    "close-chat"
  );
});
