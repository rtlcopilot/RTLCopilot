// Copy / paste / duplicate of graph selections. Pure: works on serialized
// snapshots (no callbacks) and never mutates its inputs.

const clone = (v) => JSON.parse(JSON.stringify(v));

export function copySelection(snapshot, nodeIds) {
  const ids = new Set(nodeIds);
  return {
    nodes: snapshot.nodes.filter((n) => ids.has(n.id)).map(clone),
    edges: snapshot.edges.filter((e) => ids.has(e.source) && ids.has(e.target)).map(clone),
  };
}

function nextIndex(type, takenIds) {
  let i = 0;
  while (takenIds.has(`${type}_${i}`)) i++;
  return i;
}

function uniqueName(base, takenNames) {
  if (!takenNames.has(base)) return base;
  let i = 1;
  while (takenNames.has(`${base}_${i}`)) i++;
  return `${base}_${i}`;
}

export function pasteClipboard(clip, snapshot, { offset = { x: 40, y: 40 } } = {}) {
  if (!clip.nodes.length) return { nodes: [], edges: [] };
  const takenIds = new Set(snapshot.nodes.map((n) => n.id));
  const takenNames = new Set(snapshot.nodes.map((n) => n.data?.name).filter(Boolean));
  const takenEdgeIds = new Set(snapshot.edges.map((e) => e.id));
  const idMap = new Map();

  const nodes = clip.nodes.map((n) => {
    const id = `${n.type}_${nextIndex(n.type, takenIds)}`;
    takenIds.add(id);
    idMap.set(n.id, id);
    const data = clone(n.data);
    // A name that mirrors the old id follows the new id; custom names get a suffix.
    data.name = n.data?.name === n.id ? id : uniqueName(n.data?.name ?? id, takenNames);
    takenNames.add(data.name);
    return {
      ...clone(n),
      id,
      selected: true,
      position: { x: n.position.x + offset.x, y: n.position.y + offset.y },
      data,
    };
  });

  const edges = clip.edges.map((e) => {
    const source = idMap.get(e.source);
    const target = idMap.get(e.target);
    let id = `edge-${source}${e.sourceHandle ?? ""}-${target}${e.targetHandle ?? ""}`;
    while (takenEdgeIds.has(id)) id += "_";
    takenEdgeIds.add(id);
    return { ...clone(e), id, source, target, selected: false };
  });
  return { nodes, edges };
}
