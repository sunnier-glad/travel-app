import assert from "node:assert/strict";
import test from "node:test";
import { changeEmailSchema, resetPasswordSchema, sendChangeEmailCodeSchema } from "./auth.js";

test("resetPasswordSchema accepts matching passwords", () => {
  const parsed = resetPasswordSchema.parse({
    email: "demo@xintu.local",
    verificationCode: "123456",
    newPassword: "new-password",
    confirmPassword: "new-password"
  });

  assert.equal(parsed.email, "demo@xintu.local");
});

test("resetPasswordSchema rejects mismatched passwords", () => {
  assert.throws(
    () =>
      resetPasswordSchema.parse({
        email: "demo@xintu.local",
        verificationCode: "123456",
        newPassword: "new-password",
        confirmPassword: "different-password"
      }),
    /两次输入的密码不一致/
  );
});

test("sendChangeEmailCodeSchema accepts a normal new email", () => {
  const parsed = sendChangeEmailCodeSchema.parse({
    newEmail: "new-mail@example.com"
  });

  assert.equal(parsed.newEmail, "new-mail@example.com");
});

test("changeEmailSchema requires six digit verification code", () => {
  assert.throws(
    () =>
      changeEmailSchema.parse({
        newEmail: "new-mail@example.com",
        verificationCode: "12"
      }),
    /Invalid/
  );
});
