import test from "node:test";
import assert from "node:assert/strict";
import { findFreePosition, snapPoint } from "../src/workbench/placement.mjs";
import { normalizePreferences, DEFAULT_PREFERENCES } from "../src/workbench/preferences.mjs";

const bounds = { x: 0, y: 0, width: 1000, height: 600 };
const size = { w: 200, h: 160 };
const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

test("empty view: block is centred on the view centre", () => {
  const p = findFreePosition({ bounds, size, existing: [] });
  assert.deepEqual(p, { x: 400, y: 220 });
});

test("an occupied centre moves the block to a free spot inside the view", () => {
  const existing = [{ x: 400, y: 220, w: 200, h: 160 }];
  const p = findFreePosition({ bounds, size, existing });
  assert.ok(!overlaps({ ...p, ...size }, existing[0]));
  assert.ok(p.x >= 0 && p.y >= 0 && p.x + size.w <= 1000 && p.y + size.h <= 600);
});

test("repeated adds never overlap while space remains", () => {
  const existing = [];
  for (let i = 0; i < 8; i++) {
    const p = findFreePosition({ bounds, size, existing });
    for (const e of existing) assert.ok(!overlaps({ ...p, ...size }, e), `add ${i}`);
    existing.push({ ...p, ...size });
  }
});

test("a full view still returns an in-bounds position", () => {
  const existing = [{ x: -50, y: -50, w: 1200, h: 800 }];
  const p = findFreePosition({ bounds, size, existing });
  assert.ok(p.x >= 0 && p.y >= 0 && p.x + size.w <= 1000 && p.y + size.h <= 600);
});

test("a view smaller than the block pins it to the top-left of the view", () => {
  const p = findFreePosition({ bounds: { x: 10, y: 20, width: 100, height: 100 }, size, existing: [] });
  assert.deepEqual(p, { x: 10, y: 20 });
});

test("snapPoint rounds to the grid and ignores a missing grid", () => {
  assert.deepEqual(snapPoint({ x: 29, y: 31 }, 20), { x: 20, y: 40 });
  assert.deepEqual(snapPoint({ x: 29, y: 31 }, 0), { x: 29, y: 31 });
});

test("snapToGrid preference defaults on and rejects non-booleans", () => {
  assert.equal(DEFAULT_PREFERENCES.snapToGrid, true);
  assert.equal(normalizePreferences({}).snapToGrid, true);
  assert.equal(normalizePreferences({ snapToGrid: false }).snapToGrid, false);
  assert.equal(normalizePreferences({ snapToGrid: "no" }).snapToGrid, true);
});
