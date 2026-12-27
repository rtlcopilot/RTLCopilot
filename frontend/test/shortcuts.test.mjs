import test from "node:test";
import assert from "node:assert/strict";
import { resolveShortcut } from "../src/workbench/shortcuts.mjs";

const ev = (key, mods = {}, target = { tagName: "BODY" }) => ({ key, ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, target, ...mods });
const id = (e, o) => resolveShortcut(e, o)?.id ?? null;

test("canvas editing shortcuts", () => {
  assert.equal(id(ev("c", { ctrlKey: true })), "copy");
  assert.equal(id(ev("v", { ctrlKey: true })), "paste");
  assert.equal(id(ev("d", { ctrlKey: true })), "duplicate");
  assert.equal(id(ev("a", { ctrlKey: true })), "selectAll");
  assert.equal(id(ev("Delete")), "delete");
  assert.equal(id(ev("Backspace")), "delete");
  assert.equal(id(ev("c", { metaKey: true })), "copy", "Cmd works like Ctrl");
});

test("run shortcuts", () => {
  assert.equal(id(ev("Enter", { ctrlKey: true })), "rtl");
  assert.equal(id(ev("Enter", { ctrlKey: true, shiftKey: true })), "simulate");
  assert.equal(id(ev("C", { ctrlKey: true, shiftKey: true })), "check");
});

test("undo and redo", () => {
  assert.equal(id(ev("z", { ctrlKey: true })), "undo");
  assert.equal(id(ev("Z", { ctrlKey: true, shiftKey: true })), "redo");
  assert.equal(id(ev("y", { ctrlKey: true })), "redo");
});

test("arrows nudge by 1 px, or 10 px with Shift", () => {
  assert.deepEqual(resolveShortcut(ev("ArrowLeft")), { id: "nudge", dx: -1, dy: 0 });
  assert.deepEqual(resolveShortcut(ev("ArrowDown", { shiftKey: true })), { id: "nudge", dx: 0, dy: 10 });
});

test("nothing fires from text fields, selects, editable content or dialogs", () => {
  for (const target of [{ tagName: "INPUT" }, { tagName: "TEXTAREA" }, { tagName: "SELECT" }, { tagName: "DIV", isContentEditable: true }, { tagName: "DIV", closest: () => ({}) }]) {
    assert.equal(id(ev("Backspace", {}, target)), null);
    assert.equal(id(ev("c", { ctrlKey: true }, target)), null);
    assert.equal(id(ev("z", { ctrlKey: true }, target)), null);
  }
});

test("nothing fires while a modal is open", () => {
  assert.equal(id(ev("Delete"), { modalOpen: true }), null);
  assert.equal(id(ev("Enter", { ctrlKey: true }), { modalOpen: true }), null);
});

test("copy is left to the browser when text is selected; plain letters and alt combos are ignored", () => {
  assert.equal(id(ev("c", { ctrlKey: true }), { hasTextSelection: true }), null);
  assert.equal(id(ev("c")), null);
  assert.equal(id(ev("d", { ctrlKey: true, altKey: true })), null);
  assert.equal(id(ev("Delete", { ctrlKey: true })), null);
});
