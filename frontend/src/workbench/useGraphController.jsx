import { useCallback, useEffect, useRef, useState } from "react";
import { serializeGraph, normalizeForHistory } from "./graphSerialization.mjs";
import { createGraphState, reduceGraph } from "./graphState.mjs";

const snapshotOf = (nodes, edges, params) =>
  normalizeForHistory(serializeGraph({ nodes, edges, params }));

// Observes the live graph and records one history transaction per settled
// change (drag frames are skipped until drop). Undo/redo hand the restored
// snapshot to `applySnapshot`, which rehydrates callbacks at the view boundary.
export default function useGraphController({ nodes, edges, params, applySnapshot }) {
  const [state, setState] = useState(() => createGraphState(snapshotOf(nodes, edges, params)));
  const stateRef = useRef(state);
  const replaceNextRef = useRef(false);

  const dispatch = useCallback((action) => {
    const next = reduceGraph(stateRef.current, action);
    if (next !== stateRef.current) {
      stateRef.current = next;
      setState(next);
    }
    return next;
  }, []);

  useEffect(() => {
    if (nodes.some((n) => n.dragging)) return;
    const snapshot = snapshotOf(nodes, edges, params);
    if (replaceNextRef.current) {
      replaceNextRef.current = false;
      dispatch({ type: "replace", snapshot });
    } else {
      dispatch({ type: "commit", snapshot });
    }
  }, [nodes, edges, params, dispatch]);

  // Call just before swapping in a different project's graph (load/new/reset).
  const replaceProjectGraph = useCallback(() => { replaceNextRef.current = true; }, []);

  const undo = useCallback(() => {
    const before = stateRef.current;
    const next = dispatch({ type: "undo" });
    if (next !== before) applySnapshot(next.present);
  }, [dispatch, applySnapshot]);

  const redo = useCallback(() => {
    const before = stateRef.current;
    const next = dispatch({ type: "redo" });
    if (next !== before) applySnapshot(next.present);
  }, [dispatch, applySnapshot]);

  return {
    snapshot: state.present,
    revision: state.revision,
    revisionRef: { get current() { return stateRef.current.revision; } },
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    undo, redo, replaceProjectGraph,
  };
}
