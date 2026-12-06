// Center-area documents (tabs). The canvas is permanent; generated and settings
// documents open on demand and are keyed by id so reopening focuses the tab.

const CANVAS = { id: "canvas", kind: "canvas", title: "Canvas" };

export const createDocumentState = () => ({ docs: [CANVAS], activeId: "canvas" });

export function openDocument(state, doc) {
  if (state.docs.some((d) => d.id === doc.id)) return { ...state, activeId: doc.id };
  return { docs: [...state.docs, doc], activeId: doc.id };
}

export function closeDocument(state, id) {
  if (id === "canvas") return state;
  const index = state.docs.findIndex((d) => d.id === id);
  if (index < 0) return state;
  const docs = state.docs.filter((d) => d.id !== id);
  if (state.activeId !== id) return { ...state, docs };
  return { docs, activeId: docs[Math.min(index - 1, docs.length - 1)]?.id ?? "canvas" };
}

export const resetDocuments = () => createDocumentState();

const EMPTY = {
  rtl: "No RTL yet. Generate RTL from the design to see its source here.",
  testbench: "No testbench yet. Generate a testbench to see it here.",
};

// Stale content stays visible (labelled); only a missing artifact is empty.
export function documentEmptyState(kind, status) {
  return status === "missing" ? EMPTY[kind] ?? "Nothing to show yet." : null;
}

const SEVERITY = { error: "error", warn: "warning", pass: "info", info: "info" };

// Cross-probing needs an object id supplied by the diagnostic's producer;
// none is ever guessed from message text.
export function toEvidence(entry, index) {
  return {
    id: `ev-${index}`,
    severity: SEVERITY[entry.type] ?? "info",
    sourceKind: entry.sourceKind ?? "design-check",
    message: entry.msg,
    objectId: entry.objectId,
    canReveal: !!entry.objectId,
    provenance: entry.provenance,
  };
}
