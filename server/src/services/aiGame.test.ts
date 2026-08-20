import assert from "node:assert/strict";
import test from "node:test";
import {
  DAILY_GAME_LIMIT,
  MAX_AI_PLAN_CREDITS,
  UNLIMITED_DAILY_GAME_REMAINING,
  getNextShanghaiResetIso,
  getShanghaiDateKey,
  toAiGameStatus
} from "./aiGame.js";

function state(overrides: Partial<Parameters<typeof toAiGameStatus>[0]> = {}) {
  return {
    userId: "user-1",
    aiPlanCredits: 2,
    dailyGameLimit: DAILY_GAME_LIMIT,
    dailyGamePlayed: 1,
    dailyGameWon: 1,
    dailyResetDate: "2026-06-01",
    updatedAt: new Date("2026-06-01T00:00:00.000Z"),
    ...overrides
  };
}

test("getShanghaiDateKey formats dates in Asia/Shanghai", () => {
  assert.equal(getShanghaiDateKey(new Date("2026-05-31T16:01:00.000Z")), "2026-06-01");
});

test("getNextShanghaiResetIso returns the next Shanghai midnight in UTC", () => {
  assert.equal(getNextShanghaiResetIso(new Date("2026-06-01T05:00:00.000Z")), "2026-06-01T16:00:00.000Z");
});

test("toAiGameStatus exposes unlimited daily attempts", () => {
  const status = toAiGameStatus(state({ dailyGamePlayed: 3 }));
  assert.equal(status.dailyGameLimit, 0);
  assert.equal(status.dailyGamePlayed, 3);
  assert.equal(status.dailyGameRemaining, UNLIMITED_DAILY_GAME_REMAINING);
  assert.equal(status.dailyGameUnlimited, true);
});

test("toAiGameStatus never returns negative values", () => {
  const status = toAiGameStatus(state({ aiPlanCredits: -1, dailyGamePlayed: 8, dailyGameWon: -2 }));
  assert.equal(status.aiPlanCredits, 0);
  assert.equal(status.dailyGameRemaining, UNLIMITED_DAILY_GAME_REMAINING);
  assert.equal(status.dailyGameWon, 0);
});

test("credit cap constant stays conservative", () => {
  assert.equal(MAX_AI_PLAN_CREDITS, 10);
});
