import assert from "node:assert/strict";
import test from "node:test";
import { clearBackLayers, registerBackLayer, runTopBackLayer } from "./backLayerRegistry";

test("runTopBackLayer closes the most recently registered layer when priorities match", () => {
  clearBackLayers();
  const calls: string[] = [];

  const removeFirst = registerBackLayer("first", () => {
    calls.push("first");
  });
  const removeSecond = registerBackLayer("second", () => {
    calls.push("second");
  });

  assert.equal(runTopBackLayer(), true);
  assert.deepEqual(calls, ["second"]);

  removeSecond();
  assert.equal(runTopBackLayer(), true);
  assert.deepEqual(calls, ["second", "first"]);

  removeFirst();
  assert.equal(runTopBackLayer(), false);
});

test("runTopBackLayer prefers the higher-priority layer", () => {
  clearBackLayers();
  const calls: string[] = [];

  const removeLow = registerBackLayer("low", () => {
    calls.push("low");
  }, 10);
  const removeHigh = registerBackLayer("high", () => {
    calls.push("high");
  }, 20);

  assert.equal(runTopBackLayer(), true);
  assert.deepEqual(calls, ["high"]);

  removeHigh();
  removeLow();
  assert.equal(runTopBackLayer(), false);
});
