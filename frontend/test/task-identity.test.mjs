import test from "node:test";
import assert from "node:assert/strict";
import { createTaskRegistry } from "../src/workbench/taskIdentity.mjs";

test("earlier request resolving after a later one of the same kind is not latest", () => {
  const reg = createTaskRegistry();
  const a = reg.begin(1, "rtl", { revision: 1 });
  const b = reg.begin(1, "rtl", { revision: 1 });
  assert.equal(reg.isLatest(a, { projectSession: 1, inputs: { revision: 1 } }), false);
  assert.equal(reg.isLatest(b, { projectSession: 1, inputs: { revision: 1 } }), true);
});

test("different kinds do not supersede each other", () => {
  const reg = createTaskRegistry();
  const a = reg.begin(1, "rtl", { revision: 1 });
  reg.begin(1, "simulation", { revision: 1 });
  assert.equal(reg.isLatest(a, { projectSession: 1, inputs: { revision: 1 } }), true);
});

test("project change invalidates pending tickets", () => {
  const reg = createTaskRegistry();
  const a = reg.begin(1, "rtl", { revision: 1 });
  assert.equal(reg.isLatest(a, { projectSession: 2, inputs: { revision: 1 } }), false);
  reg.invalidateProject();
  assert.equal(reg.isLatest(a, { projectSession: 1, inputs: { revision: 1 } }), false);
});

test("edit then undo does not restore a superseded ticket's authority", () => {
  const reg = createTaskRegistry();
  const a = reg.begin(1, "rtl", { revision: 3, fingerprint: "F" });
  // edit -> revision 4, undo -> revision 5 with the same fingerprint F
  assert.equal(reg.isLatest(a, { projectSession: 1, inputs: { revision: 5, fingerprint: "F" } }), false);
});

test("tickets carry monotonically increasing ids", () => {
  const reg = createTaskRegistry();
  const a = reg.begin(1, "rtl", {});
  const b = reg.begin(1, "tb", {});
  assert.ok(b.id > a.id);
});
