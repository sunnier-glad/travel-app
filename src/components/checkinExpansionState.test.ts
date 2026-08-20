import assert from "node:assert/strict";
import test from "node:test";
import {
  buildInitialExpandedMonths,
  parseStoredExpandedMonths,
  serializeExpandedMonths,
  toggleExpandedMonth
} from "./checkinExpansionState";

test("buildInitialExpandedMonths defaults to the first two months when no preference exists", () => {
  const result = buildInitialExpandedMonths(["2026-05", "2026-04", "2026-03"], null);
  assert.deepEqual([...result], ["2026-05", "2026-04"]);
});

test("buildInitialExpandedMonths respects stored collapsed state and does not auto-expand later months", () => {
  const result = buildInitialExpandedMonths(["2026-05", "2026-04", "2026-03"], ["2026-04"]);
  assert.deepEqual([...result], ["2026-04"]);
});

test("parseStoredExpandedMonths ignores invalid values", () => {
  assert.equal(parseStoredExpandedMonths(null), null);
  assert.equal(parseStoredExpandedMonths("oops"), null);
  assert.equal(parseStoredExpandedMonths("{\"a\":1}"), null);
});

test("serializeExpandedMonths and toggleExpandedMonth preserve explicit user intent", () => {
  const initial = new Set(["2026-05"]);
  const toggled = toggleExpandedMonth(initial, "2026-05");
  assert.deepEqual([...toggled], []);
  assert.equal(serializeExpandedMonths(toggled), "[]");
});
