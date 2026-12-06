// Framework-independent graph snapshots and semantic fingerprints.

const SOURCE_VALUE_TYPES = new Set(["input", "const"]);

function cleanData(data = {}) {
  const out = {};
  for (const [k, v] of Object.entries(data)) {
    if (typeof v === "function") continue;
    if (k === "isEditing") continue;
    out[k] = v;
  }
  return out;
}

export function serializeGraph({ nodes = [], edges = [], params = [] } = {}) {
  return {
    nodes: nodes.map((n) => ({
      id: n.id,
      type: n.type,
      position: { x: n.position?.x ?? 0, y: n.position?.y ?? 0 },
      data: cleanData(n.data),
    })),
    edges: edges.map((e) => {
      const out = {
        id: e.id,
        source: e.source,
        target: e.target,
        sourceHandle: e.sourceHandle ?? null,
        targetHandle: e.targetHandle ?? null,
        data: cleanData(e.data),
      };
      if (e.priority !== undefined) out.priority = e.priority;
      if (e.label !== undefined) out.label = e.label;
      return out;
    }),
    params: params.map((p) => ({ ...p })),
  };
}

// History compares user-authored state only: simulated live values are derived.
export function normalizeForHistory(snapshot) {
  return {
    ...snapshot,
    nodes: snapshot.nodes.map((n) => {
      if (SOURCE_VALUE_TYPES.has(n.type) || !("value" in n.data)) return n;
      const { value: _v, ...data } = n.data;
      return { ...n, data };
    }),
  };
}

export function snapshotsEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

function canonicalize(value) {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === "object") {
    const out = {};
    for (const k of Object.keys(value).sort()) {
      if (value[k] !== undefined) out[k] = canonicalize(value[k]);
    }
    return out;
  }
  return value;
}

// Stable serialization of emitted semantics: no positions, selection,
// callbacks, or simulated live values (except user-set input/const values).
export function sourceFingerprint(snapshot) {
  const nodes = snapshot.nodes
    .map((n) => {
      const data = { ...n.data };
      if (!SOURCE_VALUE_TYPES.has(n.type)) delete data.value;
      return { id: n.id, type: n.type, data: canonicalize(data) };
    })
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const edges = snapshot.edges
    .map((e) => canonicalize({
      id: e.id, source: e.source, target: e.target,
      sourceHandle: e.sourceHandle, targetHandle: e.targetHandle,
      data: e.data, priority: e.priority, label: e.label,
    }))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return JSON.stringify({ nodes, edges, params: canonicalize(snapshot.params) });
}
