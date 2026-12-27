import test from "node:test";
import assert from "node:assert/strict";
import { resolveDockVisibility } from "../src/workbench/layout.mjs";
const bothOpen = { leftCollapsed: false, rightCollapsed: false };
test("laptop layout shows only the requested side even after switching sides", () => {
  assert.deepEqual(resolveDockVisibility(bothOpen, 1280, "left"), {
    leftCollapsed: false,
    rightCollapsed: true,
  });
  assert.deepEqual(resolveDockVisibility(bothOpen, 1280, "right"), {
    leftCollapsed: true,
    rightCollapsed: false,
  });
});
test("wide workspaces retain both docks while small views use one explicit drawer", () => {
  assert.deepEqual(resolveDockVisibility(bothOpen, 1440, null), {
    leftCollapsed: false,
    rightCollapsed: false,
  });
  assert.deepEqual(resolveDockVisibility(bothOpen, 720, null), {
    leftCollapsed: true,
    rightCollapsed: true,
  });
  assert.deepEqual(resolveDockVisibility(bothOpen, 720, "left"), {
    leftCollapsed: false,
    rightCollapsed: true,
  });
});
