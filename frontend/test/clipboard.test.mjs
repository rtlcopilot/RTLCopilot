import test from "node:test";
import assert from "node:assert/strict";
import { copySelection, pasteClipboard } from "../src/workbench/clipboard.mjs";

const node = (id, type, data = {}, x = 0, y = 0) => ({ id, type, position: { x, y }, data: { name: id, width: "8", ...data } });
const edge = (id, source, target, extra = {}) => ({ id, source, target, sourceHandle: "out", targetHandle: "in0", data: {}, ...extra });
const snap = (nodes, edges = []) => ({ nodes, edges, params: [] });

test("copy keeps only edges whose both ends are selected, and does not alias the source", () => {
  const s = snap([node("a", "comb"), node("b", "comb"), node("c", "comb")], [edge("e1", "a", "b"), edge("e2", "b", "c")]);
  const clip = copySelection(s, ["a", "b"]);
  assert.deepEqual(clip.nodes.map((n) => n.id), ["a", "b"]);
  assert.deepEqual(clip.edges.map((e) => e.id), ["e1"]);
  clip.nodes[0].data.width = "99";
  assert.equal(s.nodes[0].data.width, "8");
});

test("paste yields fresh unique ids, offset positions, and remapped internal edges", () => {
  const s = snap([node("comb_0", "comb", {}, 100, 100), node("comb_1", "comb", {}, 300, 100)], [edge("e1", "comb_0", "comb_1")]);
  const clip = copySelection(s, ["comb_0", "comb_1"]);
  const out = pasteClipboard(clip, s, { offset: { x: 40, y: 40 } });
  const ids = out.nodes.map((n) => n.id);
  assert.equal(new Set([...ids, "comb_0", "comb_1"]).size, 4);
  assert.deepEqual(out.nodes[0].position, { x: 140, y: 140 });
  assert.equal(out.edges.length, 1);
  assert.ok(ids.includes(out.edges[0].source) && ids.includes(out.edges[0].target));
  assert.ok(![ "e1" ].includes(out.edges[0].id));
});

test("names that mirror the old id follow the new id; custom names stay unique", () => {
  const s = snap([node("comb_0", "comb"), node("x", "comb", { name: "adder" })]);
  const out = pasteClipboard(copySelection(s, ["comb_0", "x"]), s, {});
  const byOld = Object.fromEntries(out.nodes.map((n, i) => [["comb_0", "x"][i], n]));
  assert.equal(byOld.comb_0.data.name, byOld.comb_0.id);
  const names = new Set([...s.nodes.map((n) => n.data.name), ...out.nodes.map((n) => n.data.name)]);
  assert.equal(names.size, 4);
});

test("pasting twice never collides with earlier pastes", () => {
  let s = snap([node("reg_0", "reg")]);
  const clip = copySelection(s, ["reg_0"]);
  const p1 = pasteClipboard(clip, s, {});
  s = { ...s, nodes: [...s.nodes, ...p1.nodes] };
  const p2 = pasteClipboard(clip, s, {});
  assert.equal(new Set([...s.nodes.map((n) => n.id), ...p2.nodes.map((n) => n.id)]).size, 3);
});

test("pasted nodes are selected, preserve custom block data and FSM conditions, and carry no callbacks", () => {
  const cb = node("custom_block_0", "custom_block", { customPorts: [{ name: "a", dir: "input", width: "4" }], customVerilog: "module x; endmodule", onDelete() {} });
  const s0 = node("fsm_state_0", "fsm_state"), s1 = node("fsm_state_1", "fsm_state");
  const fsm = edge("t", "fsm_state_0", "fsm_state_1", { data: { isFsm: true, condition: "go" }, priority: 2 });
  const s = snap([cb, s0, s1], [fsm]);
  const out = pasteClipboard(copySelection(s, ["custom_block_0", "fsm_state_0", "fsm_state_1"]), s, {});
  assert.ok(out.nodes.every((n) => n.selected === true));
  assert.equal(out.nodes[0].data.customVerilog, "module x; endmodule");
  assert.equal(out.nodes[0].data.onDelete, undefined);
  assert.equal(out.edges[0].data.condition, "go");
  assert.equal(out.edges[0].priority, 2);
});

test("empty selection copies nothing and pastes nothing", () => {
  const s = snap([node("a", "comb")]);
  const clip = copySelection(s, []);
  assert.deepEqual(pasteClipboard(clip, s, {}), { nodes: [], edges: [] });
});
