import assert from "node:assert/strict";
import test from "node:test";
import { formatDateValueLabel, isSelectableDate, toDateInputValue } from "./DatePickerModal";

test("toDateInputValue formats month and day with zero padding", () => {
  assert.equal(toDateInputValue(new Date("2026-05-31T10:00:00.000Z")), "2026-05-31");
});

test("isSelectableDate blocks dates before the minimum and allows today", () => {
  assert.equal(isSelectableDate("2026-05-31", "2026-05-31"), true);
  assert.equal(isSelectableDate("2026-06-01", "2026-05-31"), true);
  assert.equal(isSelectableDate("2026-05-30", "2026-05-31"), false);
});

test("formatDateValueLabel returns a readable date label", () => {
  assert.equal(formatDateValueLabel("2026-05-31"), "2026年5月31日");
});
