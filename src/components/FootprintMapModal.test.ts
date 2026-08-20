import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("footprint map modal does not draw route lines between cities", async () => {
  const source = await readFile(new URL("./FootprintMapModal.tsx", import.meta.url), "utf8");

  assert.equal(source.includes("AMap.Polyline"), false);
});

test("footprint map marker labels remove the default AMap blue frame", async () => {
  const source = await readFile(new URL("./FootprintMapModal.tsx", import.meta.url), "utf8");
  const css = await readFile(new URL("../index.css", import.meta.url), "utf8");

  assert.equal(source.includes("footprint-amap"), true);
  assert.match(css, /\.footprint-amap\s+\.amap-marker-label/);
  assert.match(css, /border:\s*0\s*!important/);
});
