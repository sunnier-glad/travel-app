import assert from "node:assert/strict";
import test from "node:test";
import { getTripMateStatus, parseTripPeopleLimit } from "./tripMateStatus.js";

test("parseTripPeopleLimit extracts the first positive number", () => {
  assert.equal(parseTripPeopleLimit("2-4人"), 2);
  assert.equal(parseTripPeopleLimit("5 人以内"), 5);
  assert.equal(parseTripPeopleLimit("不限"), null);
});

test("getTripMateStatus becomes full only when accepted count reaches the limit", () => {
  const status = getTripMateStatus({
    isRecruiting: true,
    tripPeopleLimit: "2人",
    tripMateRequests: [{ status: "accepted" }, { status: "pending" }, { status: "accepted" }]
  });

  assert.equal(status.acceptedCount, 2);
  assert.equal(status.peopleLimit, 2);
  assert.equal(status.isFull, true);
});
