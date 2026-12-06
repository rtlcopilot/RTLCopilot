import test from "node:test";
import assert from "node:assert/strict";
import {
  getInspectorFields,
  validateInspectorEdit,
  applyInspectorEdit,
  findInvalidConnections,
} from "../src/workbench/inspectorFields.mjs";

// Minimal contract stub mirroring portContract.js rules used by the inspector.
const contract = {
  canonical: (h) => h,
  validHandles(pattern, dir, data = {}) {
    if (pattern === "mux" && dir === "inputs") {
      const n = Math.max(2, parseInt(data.muxSize, 10) || 2);
      const sel = Math.max(1, Math.ceil(Math.log2(n)));
      return [...Array.from({ length: n }, (_, i) => `in${i}`), ...Array.from({ length: sel }, (_, i) => `sel${i}`)];
    }
    if (pattern === "comb" && dir === "inputs") return ["in0", "in1"];
    if (pattern === "comb" || pattern === "mux") return ["out"];
    if (pattern === "output") return dir === "inputs" ? ["in"] : [];
    if (pattern === "input") return dir === "inputs" ? [] : ["out"];
    return [];
  },
  resolveWidth(pattern, handle, dir, data = {}) {
    const dw = parseInt(data.width, 10) || 8;
    if (pattern === "comb" && dir === "outputs") {
      if (["eq", "gt", "lt"].includes(data.op)) return 1;
      if (data.op === "mul") return 2 * dw;
    }
    return dw;
  },
};

const node = (id, type, data = {}) => ({ id, type, position: { x: 0, y: 0 }, data: { name: id, width: "8", ...data } });
const snap = (nodes, edges = []) => ({ nodes, edges, params: [] });
const sel = (...ids) => ({ nodeIds: ids, edgeIds: [] });
const field = (fields, key) => fields.find((f) => f.key === key);

test("comparator shows a 1-bit output while operands use the node width", () => {
  const s = snap([node("c", "comb", { op: "eq", width: "16" })]);
  const f = getInspectorFields(sel("c"), s, contract);
  assert.equal(field(f, "width").value, "16");
  const out = field(f, "outputWidth");
  assert.equal(out.value, "1");
  assert.equal(out.readOnly, true);
});

test("multiplication output width is derived, not editable", () => {
  const s = snap([node("m", "comb", { op: "mul", width: "8" })]);
  assert.equal(field(getInspectorFields(sel("m"), s, contract), "outputWidth").value, "16");
});

test("parameterized fields appear only for the types that own them", () => {
  const s = snap([node("f", "macro_fifo", { fifoDepth: "16", aeThresh: "4" }), node("a", "comb", { op: "add" })]);
  assert.ok(field(getInspectorFields(sel("f"), s, contract), "fifoDepth"));
  assert.ok(field(getInspectorFields(sel("f"), s, contract), "aeThresh"));
  assert.equal(field(getInspectorFields(sel("a"), s, contract), "fifoDepth"), undefined);
});

test("custom blocks expose name and read-only ports, not width", () => {
  const s = snap([node("cb", "custom_block", { customPorts: [{ name: "a", dir: "input", width: "4" }, { name: "y", dir: "output", width: "4" }] })]);
  const f = getInspectorFields(sel("cb"), s, contract);
  assert.ok(field(f, "name"));
  assert.equal(field(f, "width"), undefined);
  assert.equal(field(f, "ports").readOnly, true);
  assert.match(field(f, "ports").value, /a.*y/);
});

test("invalid numeric and parameter drafts are rejected without a value", () => {
  const s = snap([node("f", "macro_fifo", { fifoDepth: "16", aeThresh: "4" }), node("g", "comb", { op: "add" })]);
  for (const [fieldId, draft, id] of [["fifoDepth", "abc", "f"], ["fifoDepth", "1", "f"], ["width", "0", "g"], ["width", "-4", "g"], ["aeThresh", "16", "f"]]) {
    const r = validateInspectorEdit({ selection: sel(id), fieldId, draft, snapshot: s, contract });
    assert.equal(r.ok, false, `${fieldId}=${draft}`);
    assert.ok(r.error);
    assert.equal(r.value, undefined);
  }
  const ok = validateInspectorEdit({ selection: sel("g"), fieldId: "width", draft: "12", snapshot: s, contract });
  assert.deepEqual([ok.ok, ok.value], [true, "12"]);
});

test("names must be valid unique identifiers", () => {
  const s = snap([node("a", "comb"), node("b", "comb")]);
  assert.equal(validateInspectorEdit({ selection: sel("a"), fieldId: "name", draft: "1bad", snapshot: s, contract }).ok, false);
  assert.equal(validateInspectorEdit({ selection: sel("a"), fieldId: "name", draft: "b", snapshot: s, contract }).ok, false);
  assert.equal(validateInspectorEdit({ selection: sel("a"), fieldId: "name", draft: "a", snapshot: s, contract }).ok, true);
  assert.equal(validateInspectorEdit({ selection: sel("a"), fieldId: "name", draft: "adder", snapshot: s, contract }).ok, true);
});

test("splitter bit ranges accept N or hi:lo only", () => {
  const s = snap([node("s", "splitter", { bitIndex: "0" })]);
  for (const d of ["3", "7:4"]) assert.equal(validateInspectorEdit({ selection: sel("s"), fieldId: "bitIndex", draft: d, snapshot: s, contract }).ok, true);
  for (const d of ["", "4:7", "a", "1:2:3"]) assert.equal(validateInspectorEdit({ selection: sel("s"), fieldId: "bitIndex", draft: d, snapshot: s, contract }).ok, false, d);
});

test("mixed selections show only shared fields and flag differing values", () => {
  const s = snap([node("a", "comb", { op: "add", width: "8" }), node("b", "comb", { op: "sub", width: "16" }), node("c", "macro_fifo")]);
  const two = getInspectorFields(sel("a", "b"), s, contract);
  assert.equal(field(two, "width").mixed, true);
  assert.equal(field(two, "name"), undefined, "names are never edited in bulk");
  const three = getInspectorFields(sel("a", "b", "c"), s, contract);
  assert.equal(field(three, "fifoDepth"), undefined);
});

test("shrinking a mux keeps the edge and reports the invalid handle", () => {
  const edge = { id: "e1", source: "i", target: "mx", sourceHandle: "out", targetHandle: "in3", data: {} };
  const s = snap([node("i", "input"), node("mx", "mux", { muxSize: "4" })], [edge]);
  assert.deepEqual(findInvalidConnections(s, contract), []);
  const r = validateInspectorEdit({ selection: sel("mx"), fieldId: "muxSize", draft: "2", snapshot: s, contract });
  assert.equal(r.ok, true);
  assert.equal(r.warnings.length, 1);
  assert.equal(r.warnings[0].edgeId, "e1");
  const next = applyInspectorEdit({ selection: sel("mx"), fieldId: "muxSize", value: r.value, snapshot: s });
  assert.equal(next.edges.length, 1, "edge must not be dropped");
  assert.equal(next.edges[0].targetHandle, "in3", "edge must not be rewired");
  assert.equal(findInvalidConnections(next, contract)[0].edgeId, "e1");
});

test("fsm edges expose condition and priority", () => {
  const e = { id: "t", source: "s0", target: "s1", data: { isFsm: true, condition: "go" }, priority: 2 };
  const s = snap([node("s0", "fsm_state"), node("s1", "fsm_state")], [e]);
  const f = getInspectorFields({ nodeIds: [], edgeIds: ["t"] }, s, contract);
  assert.equal(field(f, "condition").value, "go");
  assert.equal(field(f, "priority").value, "2");
  const next = applyInspectorEdit({ selection: { nodeIds: [], edgeIds: ["t"] }, fieldId: "condition", value: "stop", snapshot: s });
  assert.equal(next.edges[0].data.condition, "stop");
});

test("applying an edit changes only the selected nodes", () => {
  const s = snap([node("a", "comb", { width: "8" }), node("b", "comb", { width: "8" })]);
  const next = applyInspectorEdit({ selection: sel("a"), fieldId: "width", value: "4", snapshot: s });
  assert.equal(next.nodes[0].data.width, "4");
  assert.equal(next.nodes[1].data.width, "8");
});
