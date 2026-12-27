// Contract-driven inspector fields. Framework-independent so it can be tested
// with node:test. Widths come from the injected port contract (the same
// resolution the DRC and emitter use); no parallel width table lives here.

const IDENT = /^[A-Za-z_][A-Za-z0-9_]*$/;

const intIn = (min, max = Infinity, label = "Value") => (draft) => {
  const t = String(draft).trim();
  if (!/^\d+$/.test(t)) return { ok: false, error: `${label} must be a whole number.` };
  const n = Number(t);
  if (n < min) return { ok: false, error: `${label} must be at least ${min}.` };
  if (n > max) return { ok: false, error: `${label} must be at most ${max}.` };
  return { ok: true, value: String(n) };
};

const selectOf = (options, asNumber = false) => (draft) => {
  const hit = options.find((o) => String(o.value) === String(draft));
  return hit ? { ok: true, value: asNumber ? Number(hit.value) : hit.value } : { ok: false, error: "Choose one of the listed options." };
};

const NO_WIDTH = new Set(["splitter", "concatenator", "fsm_state", "custom_block", "macro_sync", "probe", "macro_edgedet"]);

const OPTIONS = {
  srMode: ["SISO", "SIPO", "PISO", "PIPO"].map((v) => ({ value: v, label: v })),
  shiftDir: [{ value: "left", label: "Left" }, { value: "right", label: "Right" }],
  countDir: [{ value: 0, label: "Down" }, { value: 1, label: "Up" }],
  lsbPriority: [{ value: 0, label: "MSB first" }, { value: 1, label: "LSB first" }],
  edgeType: [{ value: 0, label: "Rising" }, { value: 1, label: "Falling" }, { value: 2, label: "Both" }],
  pipelineStages: [{ value: 0, label: "Combinational" }, { value: 1, label: "Registered" }],
};

// Per-type editable fields (beyond name/width): key -> descriptor.
const TYPE_FIELDS = {
  input: [["value", "Value", "int", intIn(0, Infinity, "Value"), "0"]],
  const: [["value", "Value", "int", intIn(0, Infinity, "Value"), "0"]],
  mux: [["muxSize", "Inputs", "int", intIn(2, 32, "Inputs"), "2"]],
  splitter: [["bitIndex", "Bit range", "bits", validateBits, "0"]],
  concatenator: [["joinerSize", "Inputs", "int", intIn(2, 16, "Inputs"), "2"]],
  macro_cfgcounter: [["countDir", "Direction", "select", selectOf(OPTIONS.countDir, true), 1, OPTIONS.countDir]],
  macro_shiftreg: [
    ["srMode", "Mode", "select", selectOf(OPTIONS.srMode), "PISO", OPTIONS.srMode],
    ["shiftDir", "Shift direction", "select", selectOf(OPTIONS.shiftDir), "right", OPTIONS.shiftDir],
  ],
  macro_fifo: [
    ["fifoDepth", "Depth", "int", intIn(2, 65536, "Depth"), "16"],
    ["aeThresh", "Almost-empty threshold", "int", (d, ctx) => {
      const r = intIn(0, Infinity, "Threshold")(d);
      if (!r.ok) return r;
      const depth = parseInt(ctx.node.data.fifoDepth ?? "16", 10);
      return Number(r.value) >= depth ? { ok: false, error: `Threshold must be below the depth (${depth}).` } : r;
    }, "4"],
  ],
  macro_dpram: [["addrWidth", "Address width", "int", intIn(1, 32, "Address width"), "6"]],
  macro_mac: [
    ["accWidth", "Accumulator width", "int", intIn(1, 128, "Accumulator width"), "32"],
    ["pipelineStages", "Pipeline", "select", selectOf(OPTIONS.pipelineStages, true), 1, OPTIONS.pipelineStages],
  ],
  macro_penc: [["lsbPriority", "Priority", "select", selectOf(OPTIONS.lsbPriority, true), 0, OPTIONS.lsbPriority]],
  macro_edgedet: [["edgeType", "Edge", "select", selectOf(OPTIONS.edgeType, true), 0, OPTIONS.edgeType]],
};

function validateBits(draft) {
  const t = String(draft).trim();
  let m = /^(\d+)$/.exec(t);
  if (m) return { ok: true, value: t };
  m = /^(\d+):(\d+)$/.exec(t);
  if (m && Number(m[1]) >= Number(m[2])) return { ok: true, value: t };
  return { ok: false, error: "Use a bit index like 3, or a range like 7:4 (high:low)." };
}

function nodeFieldDefs(node) {
  const defs = [
    ["name", "Name", "text", (d, ctx) => {
      const t = String(d).trim();
      if (!IDENT.test(t)) return { ok: false, error: "Use letters, digits and underscores, starting with a letter or underscore." };
      if (ctx.snapshot.nodes.some((n) => n.id !== ctx.node.id && n.data?.name === t)) return { ok: false, error: `"${t}" is already used by another block.` };
      return { ok: true, value: t };
    }, ""],
  ];
  if (!NO_WIDTH.has(node.type)) defs.push(["width", "Width", "int", intIn(1, 1024, "Width"), "8"]);
  for (const f of TYPE_FIELDS[node.type] || []) defs.push(f);
  if (node.data?.iterations !== undefined) defs.push(["iterations", "Iterations", "int", intIn(1, 64, "Iterations"), "16"]);
  return defs;
}

function describe(def, nodes) {
  const [key, label, type, validate, dflt, options] = def;
  const values = nodes.map((n) => String(n.data?.[key] ?? dflt));
  const mixed = new Set(values).size > 1;
  return { key, label, type, validate, options, value: mixed ? "" : values[0], mixed, readOnly: false, target: "node" };
}

function edgeFields(edge) {
  if (edge.data?.isFsm) {
    return [
      { key: "condition", label: "Condition", type: "text", value: String(edge.data?.condition ?? "1"), mixed: false, readOnly: false, target: "edge",
        validate: (d) => (String(d).trim() ? { ok: true, value: String(d).trim() } : { ok: false, error: "A transition needs a condition (use 1 for always)." }) },
      { key: "priority", label: "Priority", type: "int", value: edge.priority === undefined ? "" : String(edge.priority), mixed: false, readOnly: false, target: "edge",
        validate: (d) => (String(d).trim() === "" ? { ok: true, value: undefined } : intIn(0, 1000, "Priority")(d)) },
    ];
  }
  return [{ key: "connection", label: "Connection", type: "readonly", value: `${edge.source}.${edge.sourceHandle ?? "out"} → ${edge.target}.${edge.targetHandle ?? "in"}`, mixed: false, readOnly: true, target: "edge" }];
}

export function getInspectorFields(selection, snapshot, contract) {
  const nodes = (selection.nodeIds || []).map((id) => snapshot.nodes.find((n) => n.id === id)).filter(Boolean);
  if (nodes.length === 0) {
    const edge = (selection.edgeIds || []).length === 1 ? snapshot.edges.find((e) => e.id === selection.edgeIds[0]) : null;
    return edge ? edgeFields(edge) : [];
  }
  // Fields shared by every selected node, in the first node's order.
  const defsPer = nodes.map(nodeFieldDefs);
  const shared = defsPer[0].filter((d) => defsPer.every((list) => list.some((x) => x[0] === d[0] && x[2] === d[2])));
  const fields = shared.filter((d) => nodes.length === 1 || d[0] !== "name").map((d) => describe(d, nodes));
  if (nodes.length === 1) {
    const node = nodes[0];
    if (node.type === "comb") {
      const w = contract.resolveWidth(node.type, "out", "outputs", node.data);
      fields.push({ key: "outputWidth", label: "Output width", type: "readonly", value: w == null ? "—" : String(w), mixed: false, readOnly: true, target: "node" });
    }
    if (node.type === "custom_block") {
      const ports = (node.data?.customPorts || []).map((p) => `${p.name}${String(p.width) === "1" ? "" : `[${p.width}]`} (${p.dir})`).join(", ");
      fields.push({ key: "ports", label: "Ports", type: "readonly", value: ports || "none", mixed: false, readOnly: true, target: "node" });
    }
  }
  return fields;
}

export function applyInspectorEdit({ selection, fieldId, value, snapshot }) {
  if ((selection.nodeIds || []).length) {
    const ids = new Set(selection.nodeIds);
    return {
      ...snapshot,
      nodes: snapshot.nodes.map((n) => {
        if (!ids.has(n.id)) return n;
        const data = { ...n.data, [fieldId]: value };
        if (fieldId === "muxSize") data.selWidth = Math.max(1, Math.ceil(Math.log2(Number(value) || 2)));
        return { ...n, data };
      }),
    };
  }
  const ids = new Set(selection.edgeIds || []);
  return {
    ...snapshot,
    edges: snapshot.edges.map((e) => {
      if (!ids.has(e.id)) return e;
      if (fieldId === "priority") {
        const { priority: _p, ...rest } = e;
        return value === undefined ? rest : { ...rest, priority: Number(value) };
      }
      return { ...e, data: { ...e.data, [fieldId]: value } };
    }),
  };
}

function portsOf(node, contract) {
  if (["fsm_state", "fsm", "probe", "splitter"].includes(node.type)) return { inputs: null, outputs: null };
  if (node.type === "custom_block") {
    const p = node.data?.customPorts || [];
    return { inputs: new Set(p.filter((x) => x.dir === "input").map((x) => x.name)), outputs: new Set(p.filter((x) => x.dir === "output").map((x) => x.name)) };
  }
  if (node.type === "concatenator") {
    const n = Math.max(2, parseInt(node.data?.joinerSize, 10) || 2);
    return { inputs: new Set(Array.from({ length: n }, (_, i) => `in${i}`)), outputs: new Set(["out"]) };
  }
  return {
    inputs: new Set(contract.validHandles(node.type, "inputs", node.data)),
    outputs: new Set(contract.validHandles(node.type, "outputs", node.data)),
  };
}

// Edges that reference a handle their node no longer has. The graph is never
// rewired or pruned here; the user sees and fixes the invalid connection.
export function findInvalidConnections(snapshot, contract) {
  const byId = new Map(snapshot.nodes.map((n) => [n.id, n]));
  const out = [];
  for (const e of snapshot.edges) {
    for (const [nodeId, handle, dir] of [[e.target, e.targetHandle, "inputs"], [e.source, e.sourceHandle, "outputs"]]) {
      const node = byId.get(nodeId);
      if (!node || !handle) continue;
      const ports = portsOf(node, contract)[dir];
      if (!ports) continue;
      if (!ports.has(contract.canonical(handle, node.type))) {
        out.push({ edgeId: e.id, nodeId, handle, direction: dir, message: `${node.data?.name ?? nodeId} no longer has ${dir === "inputs" ? "input" : "output"} "${handle}".` });
      }
    }
  }
  return out;
}

export function validateInspectorEdit({ selection, fieldId, draft, snapshot, contract }) {
  const fields = getInspectorFields(selection, snapshot, contract);
  const field = fields.find((f) => f.key === fieldId);
  if (!field || field.readOnly) return { ok: false, error: "This field cannot be edited." };
  const nodes = (selection.nodeIds || []).map((id) => snapshot.nodes.find((n) => n.id === id)).filter(Boolean);
  const edge = nodes.length ? null : snapshot.edges.find((e) => e.id === (selection.edgeIds || [])[0]);
  const failures = [];
  let value;
  for (const node of nodes.length ? nodes : [null]) {
    const r = field.validate(draft, { snapshot, node, edge });
    if (!r.ok) failures.push(r.error);
    else value = r.value;
  }
  if (failures.length) return { ok: false, error: failures[0] };
  const before = new Set(findInvalidConnections(snapshot, contract).map((w) => `${w.edgeId}:${w.handle}`));
  const next = applyInspectorEdit({ selection, fieldId, value, snapshot });
  const warnings = findInvalidConnections(next, contract).filter((w) => !before.has(`${w.edgeId}:${w.handle}`));
  return { ok: true, value, warnings };
}
