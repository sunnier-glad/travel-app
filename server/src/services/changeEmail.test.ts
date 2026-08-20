import assert from "node:assert/strict";
import test from "node:test";
import { HttpError } from "../middleware/error.js";
import { assertChangeEmailIsAllowed } from "./changeEmail.js";

test("assertChangeEmailIsAllowed rejects unchanged email", () => {
  assert.throws(
    () =>
      assertChangeEmailIsAllowed({
        currentEmail: "demo@xintu.local",
        newEmail: "demo@xintu.local",
        currentUserId: "user-1"
      }),
    (error) => error instanceof HttpError && error.status === 400
  );
});

test("assertChangeEmailIsAllowed rejects an email owned by another user", () => {
  assert.throws(
    () =>
      assertChangeEmailIsAllowed({
        currentEmail: "demo@xintu.local",
        newEmail: "other@xintu.local",
        existingUserId: "user-2",
        currentUserId: "user-1"
      }),
    (error) => error instanceof HttpError && error.status === 409
  );
});

test("assertChangeEmailIsAllowed allows unused email", () => {
  assert.doesNotThrow(() =>
    assertChangeEmailIsAllowed({
      currentEmail: "demo@xintu.local",
      newEmail: "new@xintu.local",
      currentUserId: "user-1"
    })
  );
});
