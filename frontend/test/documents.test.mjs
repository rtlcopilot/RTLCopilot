import test from "node:test";
import assert from "node:assert/strict";
import {
  createDocumentState, openDocument, closeDocument, resetDocuments,
  documentEmptyState, toEvidence,
} from "../src/workbench/documents.mjs";

const rtl = { id: "rtl:top.v", kind: "rtl", resourceId: "top.v", title: "top.v" };

test("canvas is always open and active initially", () => {
  const s = createDocumentState();
  assert.deepEqual(s.docs.map((d) => d.id), ["canvas"]);
  assert.equal(s.activeId, "canvas");
});

test("repeated opens focus the existing tab instead of duplicating it", () => {
  let s = createDocumentState();
  s = openDocument(s, rtl);
  s = openDocument(s, { id: "testbench", kind: "testbench", title: "Testbench" });
  s = openDocument(s, rtl);
  assert.equal(s.docs.filter((d) => d.id === rtl.id).length, 1);
  assert.equal(s.activeId, rtl.id);
  assert.equal(s.docs.length, 3);
});

test("closing the active tab activates a remaining neighbour; canvas cannot be closed", () => {
  let s = openDocument(openDocument(createDocumentState(), rtl), { id: "settings", kind: "settings", title: "Project settings" });
  s = closeDocument(s, "settings");
  assert.equal(s.activeId, rtl.id);
  s = closeDocument(s, rtl.id);
  assert.equal(s.activeId, "canvas");
  assert.equal(closeDocument(s, "canvas"), s);
});

test("closing a background tab keeps the active one", () => {
  let s = openDocument(openDocument(createDocumentState(), rtl), { id: "settings", kind: "settings", title: "Project settings" });
  s = closeDocument(s, rtl.id);
  assert.equal(s.activeId, "settings");
});

test("project replacement clears documents from the previous project", () => {
  const s = resetDocuments(openDocument(createDocumentState(), rtl));
  assert.deepEqual(s.docs.map((d) => d.id), ["canvas"]);
  assert.equal(s.activeId, "canvas");
});

test("missing artifacts produce an explanatory empty state; present ones do not", () => {
  assert.match(documentEmptyState("rtl", "missing"), /generate rtl/i);
  assert.match(documentEmptyState("testbench", "missing"), /testbench/i);
  assert.equal(documentEmptyState("rtl", "current"), null);
  assert.equal(documentEmptyState("rtl", "stale"), null, "stale content stays inspectable");
});

test("text-only diagnostics get no invented cross-probe target", () => {
  const e = toEvidence({ msg: "⚠️ x: required pin \"en\" unconnected", type: "warn" }, 0);
  assert.equal(e.severity, "warning");
  assert.equal(e.objectId, undefined);
  assert.equal(e.canReveal, false);
  const f = toEvidence({ msg: "bad", type: "error", objectId: "n1" }, 1);
  assert.equal(f.canReveal, true);
  assert.equal(f.severity, "error");
  assert.equal(toEvidence({ msg: "ok", type: "pass" }, 2).severity, "info");
});
