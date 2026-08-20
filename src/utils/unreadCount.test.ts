import assert from "node:assert/strict";
import { getMessageBadgeCount } from "./unreadCount";

assert.equal(
  getMessageBadgeCount(
    [
      { read: false },
      { read: true },
      { read: false }
    ],
    [{ unreadCount: 3 }, { unreadCount: 0 }, { unreadCount: 1 }]
  ),
  6
);

assert.equal(getMessageBadgeCount([], []), 0);

console.log("unreadCount tests passed");
