import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("footprint map modal does not draw route lines between cities", async () => {
  const source = await readFile(new URL("./FootprintMapModal.tsx", import.meta.url), "utf8");

  assert.equal(source.includes("AMap.Polyline"), false);
});
