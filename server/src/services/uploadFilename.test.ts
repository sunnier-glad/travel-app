import assert from "node:assert/strict";
import test from "node:test";
import { buildUploadFilename } from "./uploadFilename.js";

test("buildUploadFilename preserves the extension for known types", () => {
  const filename = buildUploadFilename("user-1", "image/png", "photo.png");
  assert.match(filename, /^user-1-\d+-[\w-]+\.png$/);
});

test("buildUploadFilename returns unique names for sequential uploads", () => {
  const first = buildUploadFilename("user-1", "image/jpeg", "a.jpg");
  const second = buildUploadFilename("user-1", "image/jpeg", "a.jpg");
  assert.notEqual(first, second);
});
