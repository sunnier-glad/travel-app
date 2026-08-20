import assert from "node:assert/strict";
import test from "node:test";
import {
  AUTH_EMAIL_KEY,
  clearRememberedAuthEmail,
  isValidEmailFormat,
  loadRememberedAuthEmail,
  saveRememberedAuthEmail
} from "./authEmailMemory";

test("isValidEmailFormat accepts a normal email and rejects malformed input", () => {
  assert.equal(isValidEmailFormat("traveler@example.com"), true);
  assert.equal(isValidEmailFormat("demo@xintu.local"), true);
  assert.equal(isValidEmailFormat("bad-email"), false);
  assert.equal(isValidEmailFormat("a@b"), false);
});

test("remembered auth email is trimmed when saved and loaded", () => {
  const store = new Map<string, string>();
  const storage = {
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
    removeItem(key: string) {
      store.delete(key);
    }
  };

  saveRememberedAuthEmail("  demo@xintu.local  ", storage);
  assert.equal(loadRememberedAuthEmail(storage), "demo@xintu.local");
  assert.equal(store.get(AUTH_EMAIL_KEY), "demo@xintu.local");

  clearRememberedAuthEmail(storage);
  assert.equal(loadRememberedAuthEmail(storage), "");
});
