import assert from "node:assert/strict";
import test from "node:test";
import {
  EMAIL_VERIFICATION_EXPIRES_MINUTES,
  buildVerificationExpiry,
  generateVerificationCode,
  isVerificationExpired,
  normalizeVerificationEmail
} from "./emailVerification.js";

test("generateVerificationCode creates a six digit numeric code", () => {
  const code = generateVerificationCode();
  assert.match(code, /^\d{6}$/);
});

test("normalizeVerificationEmail trims and lowercases email", () => {
  assert.equal(normalizeVerificationEmail("  Demo@Xintu.Local "), "demo@xintu.local");
});

test("buildVerificationExpiry defaults to configured expiry window", () => {
  const now = new Date("2026-06-01T00:00:00.000Z");
  const expiresAt = buildVerificationExpiry(now);
  assert.equal(expiresAt.toISOString(), "2026-06-01T00:10:00.000Z");
  assert.equal(EMAIL_VERIFICATION_EXPIRES_MINUTES, 10);
});

test("isVerificationExpired returns true only after expiry time", () => {
  const expiresAt = new Date("2026-06-01T00:10:00.000Z");
  assert.equal(isVerificationExpired(expiresAt, new Date("2026-06-01T00:09:59.000Z")), false);
  assert.equal(isVerificationExpired(expiresAt, new Date("2026-06-01T00:10:01.000Z")), true);
});
