import test from "node:test";
import assert from "node:assert/strict";
import { serializeGraph, sourceFingerprint, normalizeForHistory } from "../src/workbench/graphSerialization.mjs";
import { createGraphState, reduceGraph, HISTORY_LIMIT } from "../src/workbench/graphState.mjs";

const node = (id, extra = {}) => ({ id, type: "and", position: { x: 0, y: 0 }, data: { name: id, width: "8", ...extra } });
const snap = (nodes = [], edges = [], params = []) => serializeGraph({ nodes, edges, params });

test("serializeGraph drops callbacks, selection, measurements and diagnostic styling", () => {
  const s = serializeGraph({
    nodes: [{ ...node("a", { onDelete() {}, rename() {} }), selected: true, width: 10, height: 5, style: { border: "2px solid red" }, dragging: true }],
    edges: [{ id: "e", source: "a", target: "b", sourceHandle: "out", targetHandle: "in0", data: { condition: "1", isEditing: true }, selected: true }],
    params: [{ name: "W", value: "8" }],
  });
  assert.deepEqual(Object.keys(s.nodes[0]).sort(), ["data", "id", "position", "type"]);
  assert.deepEqual(s.nodes[0].data, { name: "a", width: "8" });
  assert.equal(s.edges[0].data.isEditing, undefined);
  assert.equal(s.edges[0].selected, undefined);
});

test("commit records one transaction and clears redo", () => {
  let st = createGraphState(snap());
  st = reduceGraph(st, { type: "commit", snapshot: snap([node("a")]) });
  st = reduceGraph(st, { type: "commit", snapshot: snap([node("a"), node("b")]) });
  assert.equal(st.past.length, 2);
  st = reduceGraph(st, { type: "undo" });
  assert.equal(st.future.length, 1);
  st = reduceGraph(st, { type: "commit", snapshot: snap([node("c")]) });
  assert.equal(st.future.length, 0);
});

test("committing an identical snapshot is a no-op", () => {
  const st = createGraphState(snap([node("a")]));
  const next = reduceGraph(st, { type: "commit", snapshot: snap([node("a")]) });
  assert.equal(next, st);
});

test("undo/redo preserve ids, edge conditions and priorities", () => {
  const edge = { id: "e1", source: "a", target: "b", sourceHandle: "out", targetHandle: "in0", data: { condition: "x==1", isFsm: true }, priority: 2 };
  let st = createGraphState(snap());
  st = reduceGraph(st, { type: "commit", snapshot: snap([node("a"), node("b")], [edge]) });
  const withEdge = st.present;
  st = reduceGraph(st, { type: "undo" });
  assert.equal(st.present.edges.length, 0);
  st = reduceGraph(st, { type: "redo" });
  assert.deepEqual(st.present, withEdge);
  assert.equal(st.present.edges[0].data.condition, "x==1");
  assert.equal(st.present.edges[0].priority, 2);
});

test("undo and redo on empty stacks are no-ops; revision advances on change", () => {
  let st = createGraphState(snap());
  assert.equal(reduceGraph(st, { type: "undo" }), st);
  assert.equal(reduceGraph(st, { type: "redo" }), st);
  const r0 = st.revision;
  st = reduceGraph(st, { type: "commit", snapshot: snap([node("a")]) });
  assert.ok(st.revision > r0);
  const r1 = st.revision;
  st = reduceGraph(st, { type: "undo" });
  assert.ok(st.revision > r1, "undo must change revision so pending requests are invalidated");
});

test("history is bounded and replace resets it", () => {
  let st = createGraphState(snap());
  for (let i = 0; i < HISTORY_LIMIT + 20; i++) st = reduceGraph(st, { type: "commit", snapshot: snap([node("n" + i)]) });
  assert.equal(st.past.length, HISTORY_LIMIT);
  st = reduceGraph(st, { type: "replace", snapshot: snap([node("z")]) });
  assert.equal(st.past.length, 0);
  assert.equal(st.future.length, 0);
});

test("position-only and selection changes keep the source fingerprint", () => {
  const a = snap([node("a")]);
  const moved = snap([{ ...node("a"), position: { x: 99, y: 5 }, selected: true }]);
  assert.equal(sourceFingerprint(a), sourceFingerprint(moved));
  assert.notEqual(sourceFingerprint(a), sourceFingerprint(snap([node("a", { width: "16" })])));
});

test("fingerprint is independent of node/edge order and key order", () => {
  const n1 = node("a"), n2 = node("b");
  assert.equal(sourceFingerprint(snap([n1, n2])), sourceFingerprint(snap([n2, n1])));
  const d1 = { id: "a", type: "and", position: { x: 0, y: 0 }, data: { name: "a", width: "8" } };
  const d2 = { id: "a", type: "and", position: { x: 0, y: 0 }, data: { width: "8", name: "a" } };
  assert.equal(sourceFingerprint(snap([d1])), sourceFingerprint(snap([d2])));
});

test("live simulated values do not change the fingerprint of computed nodes", () => {
  const a = snap([node("g", { value: 0 })]);
  const b = snap([node("g", { value: 5 })]);
  assert.equal(sourceFingerprint(a), sourceFingerprint(b));
  const i0 = snap([{ ...node("i"), type: "input", data: { name: "i", value: 0 } }]);
  const i1 = snap([{ ...node("i"), type: "input", data: { name: "i", value: 1 } }]);
  assert.notEqual(sourceFingerprint(i0), sourceFingerprint(i1));
});

test("history normalization ignores live values of computed nodes only", () => {
  const a = normalizeForHistory(snap([node("g", { value: 1 })]));
  const b = normalizeForHistory(snap([node("g", { value: 2 })]));
  assert.deepEqual(a, b);
  const i = normalizeForHistory(snap([{ ...node("i"), type: "input", data: { name: "i", value: 3 } }]));
  assert.equal(i.nodes[0].data.value, 3);
});
