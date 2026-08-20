import assert from "node:assert/strict";
import test from "node:test";
import { canAddMoreImages, countRealImages, findImageDropIndex, isPointInsideImageDropSlot, moveImage } from "./PostImageEditor";

test("moveImage promotes the selected image into cover position", () => {
  const images = ["a.jpg", "b.jpg", "c.jpg"];
  assert.deepEqual(moveImage(images, 1, 0), ["b.jpg", "a.jpg", "c.jpg"]);
});

test("moveImage pushes the cover image to the next position", () => {
  const images = ["a.jpg", "b.jpg", "c.jpg"];
  assert.deepEqual(moveImage(images, 0, 1), ["b.jpg", "a.jpg", "c.jpg"]);
});

test("moveImage inserts into the dropped position and shifts later photos back", () => {
  const images = ["a.jpg", "b.jpg", "c.jpg", "d.jpg"];
  assert.deepEqual(moveImage(images, 0, 2), ["b.jpg", "c.jpg", "a.jpg", "d.jpg"]);
});

test("moveImage ignores invalid targets", () => {
  const images = ["a.jpg", "b.jpg", "c.jpg"];
  assert.deepEqual(moveImage(images, 1, 9), images);
  assert.deepEqual(moveImage(images, -1, 0), images);
});

test("countRealImages ignores the placeholder image", () => {
  assert.equal(countRealImages(["__placeholder__", "a.jpg", "b.jpg"], "__placeholder__"), 2);
});

test("canAddMoreImages turns false once 9 real photos are present", () => {
  assert.equal(canAddMoreImages(8), true);
  assert.equal(canAddMoreImages(9), false);
});

test("findImageDropIndex chooses the slot currently under the finger", () => {
  const slots = [
    { left: 0, right: 100, top: 0, bottom: 100 },
    { left: 120, right: 220, top: 0, bottom: 100 },
    { left: 240, right: 340, top: 0, bottom: 100 }
  ];

  assert.equal(findImageDropIndex(slots, 150, 40, 0), 1);
});

test("findImageDropIndex falls back to the nearest slot center", () => {
  const slots = [
    { left: 0, right: 100, top: 0, bottom: 100 },
    { left: 120, right: 220, top: 0, bottom: 100 },
    { left: 240, right: 340, top: 0, bottom: 100 }
  ];

  assert.equal(findImageDropIndex(slots, 250, 150, 0), 2);
});

test("isPointInsideImageDropSlot detects the delete zone", () => {
  const slot = { left: 20, right: 320, top: 500, bottom: 580 };

  assert.equal(isPointInsideImageDropSlot(slot, 120, 540), true);
  assert.equal(isPointInsideImageDropSlot(slot, 120, 490), false);
});
