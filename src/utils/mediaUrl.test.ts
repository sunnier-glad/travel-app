import assert from "node:assert/strict";
import { getDisplayAvatar, toDisplayMediaUrl } from "./mediaUrl";

const apiBase = "http://172.28.252.195:3001";

assert.equal(toDisplayMediaUrl("/uploads/avatars/user.jpg", apiBase), "http://172.28.252.195:3001/uploads/avatars/user.jpg");
assert.equal(toDisplayMediaUrl("http://localhost:3001/uploads/avatars/user.jpg", apiBase), "http://172.28.252.195:3001/uploads/avatars/user.jpg");
assert.equal(toDisplayMediaUrl("http://127.0.0.1:3001/uploads/avatars/user.jpg", apiBase), "http://172.28.252.195:3001/uploads/avatars/user.jpg");
assert.equal(toDisplayMediaUrl("https://example.com/avatar.jpg", apiBase), "https://example.com/avatar.jpg");
assert.ok(getDisplayAvatar("", apiBase).startsWith("https://images.unsplash.com/"));

console.log("mediaUrl tests passed");
