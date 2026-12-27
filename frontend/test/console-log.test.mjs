import test from "node:test";
import assert from "node:assert/strict";
import { parseConsole, summarize, filterLines } from "../src/workbench/consoleLog.mjs";

const sample = [
  "VCD info: dumpfile simulation.vcd opened for output.",
  "=== top testbench start ===",
  "-- User stimulus --",
  "  [PASS] y == 5",
  "  [FAIL] z: expected 7, got 3",
  "WARNING: x is unconnected",
  "t=20 ns  a=1",
  "",
  "=== RESULTS: 1 PASS  1 FAIL ===",
  "  FAILURES DETECTED - review above",
].join("\n");

test("classifies severities and drops blank lines", () => {
  const lines = parseConsole(sample);
  const sev = Object.fromEntries(lines.map((l) => [l.text.trim().slice(0, 12), l.severity]));
  assert.equal(lines.length, 9);
  assert.equal(sev["[PASS] y == "], "pass");
  assert.equal(sev["[FAIL] z: ex"], "error");
  assert.equal(sev["WARNING: x i"], "warn");
  assert.equal(sev["VCD info: du"], "info");
  assert.equal(sev["=== top test"], "section");
  assert.equal(sev["FAILURES DET"], "error");
});

test("a results line with zero failures is a pass, not an error", () => {
  const [l] = parseConsole("=== RESULTS: 4 PASS  0 FAIL ===");
  assert.equal(l.severity, "pass");
});

test("extracts simulation time when present", () => {
  const l = parseConsole("t=20 ns  a=1")[0];
  assert.equal(l.time, 20);
  assert.equal(parseConsole("hello")[0].time, undefined);
});

test("summary counts per severity and reads the results line", () => {
  const s = summarize(parseConsole(sample));
  assert.equal(s.error, 3, "[FAIL] line, RESULTS line with failures, FAILURES DETECTED");
  assert.equal(s.warn, 1);
  assert.equal(s.pass, 1);
  assert.equal(s.total, 9);
  assert.deepEqual(s.results, { pass: 1, fail: 1 });
  assert.equal(summarize(parseConsole("hi")).results, null);
});

test("filters by severity; 'all' keeps everything", () => {
  const lines = parseConsole(sample);
  assert.equal(filterLines(lines, "all", "").length, 9);
  assert.deepEqual(filterLines(lines, "error", "").map((l) => l.severity), ["error", "error", "error"]);
  assert.equal(filterLines(lines, "all", "stimulus").length, 1);
  assert.equal(filterLines(lines, "pass", "zzz").length, 0);
});

test("empty or missing output yields no lines", () => {
  assert.deepEqual(parseConsole(""), []);
  assert.deepEqual(parseConsole(undefined), []);
});
