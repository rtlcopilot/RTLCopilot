import test from "node:test";
import assert from "node:assert/strict";
import { fingerprintRtl, createPDRunContext, canAttachRun } from "../src/workbench/pdRunContext.mjs";

const rtl = { "top.v": "module top; endmodule" };

test("fingerprints depend on content and file names, not key order", () => {
  assert.equal(fingerprintRtl({ a: "x", b: "y" }), fingerprintRtl({ b: "y", a: "x" }));
  assert.notEqual(fingerprintRtl({ a: "x" }), fingerprintRtl({ a: "y" }));
  assert.notEqual(fingerprintRtl({ a: "x" }), fingerprintRtl({ b: "x" }));
  assert.notEqual(fingerprintRtl({ a: "xy", b: "" }), fingerprintRtl({ a: "x", b: "y" }));
  assert.equal(fingerprintRtl({}), "");
});

test("a run matches the RTL it was created from", () => {
  const ctx = createPDRunContext({ rtlFiles: rtl, runId: "r1" });
  assert.deepEqual(canAttachRun(ctx, { ...rtl }), { status: "matched" });
});

test("editing the RTL afterwards makes the run stale", () => {
  const ctx = createPDRunContext({ rtlFiles: rtl, runId: "r1" });
  assert.equal(canAttachRun(ctx, { "top.v": "module top2; endmodule" }).status, "stale");
  assert.equal(canAttachRun(ctx, {}).status, "stale");
});

test("the captured source survives mutation of the caller's object", () => {
  const files = { "top.v": "a" };
  const ctx = createPDRunContext({ rtlFiles: files });
  files["top.v"] = "b";
  assert.equal(ctx.rtlFiles["top.v"], "a");
  assert.equal(canAttachRun(ctx, { "top.v": "a" }).status, "matched");
});

test("a run with no provenance is source-unverified", () => {
  assert.equal(canAttachRun(null, rtl).status, "source-unverified");
  assert.equal(canAttachRun(createPDRunContext({ rtlFiles: {} }), rtl).status, "source-unverified");
});
