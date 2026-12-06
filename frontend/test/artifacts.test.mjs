import test from "node:test";
import assert from "node:assert/strict";
import { artifactStatus, stampArtifact } from "../src/workbench/artifacts.mjs";

const ctx = { sourceFingerprint: "S1", stimulusFingerprint: "T1" };

test("missing when no artifact", () => assert.equal(artifactStatus(null, ctx), "missing"));

test("rtl is current until semantics change; stimulus change does not stale it", () => {
  const rtl = stampArtifact("rtl", { files: {} }, ctx);
  assert.equal(artifactStatus(rtl, ctx), "current");
  assert.equal(artifactStatus(rtl, { ...ctx, stimulusFingerprint: "T2" }), "current");
  assert.equal(artifactStatus(rtl, { ...ctx, sourceFingerprint: "S2" }), "stale");
});

test("testbench and simulation go stale on either source or stimulus change", () => {
  for (const kind of ["testbench", "simulation"]) {
    const a = stampArtifact(kind, {}, ctx);
    assert.equal(artifactStatus(a, ctx), "current");
    assert.equal(artifactStatus(a, { ...ctx, stimulusFingerprint: "T2" }), "stale");
    assert.equal(artifactStatus(a, { ...ctx, sourceFingerprint: "S2" }), "stale");
  }
});

test("artifacts without a source stamp are source-unverified, not current", () => {
  const a = stampArtifact("rtl", {}, { sourceFingerprint: null });
  assert.equal(artifactStatus(a, ctx), "source-unverified");
});

test("stale artifacts keep their content", () => {
  const a = stampArtifact("rtl", { files: { "top.v": "x" } }, ctx);
  assert.equal(a.content.files["top.v"], "x");
  assert.equal(artifactStatus(a, { ...ctx, sourceFingerprint: "S9" }), "stale");
});
