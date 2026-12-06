import { snapshotsEqual } from "./graphSerialization.mjs";

export const HISTORY_LIMIT = 100;

export function createGraphState(snapshot) {
  return { present: snapshot, past: [], future: [], revision: 0 };
}

export function reduceGraph(state, action) {
  switch (action.type) {
    case "commit": {
      if (snapshotsEqual(state.present, action.snapshot)) return state;
      const past = [...state.past, state.present].slice(-HISTORY_LIMIT);
      return { present: action.snapshot, past, future: [], revision: state.revision + 1 };
    }
    case "undo": {
      if (state.past.length === 0) return state;
      const present = state.past[state.past.length - 1];
      return {
        present,
        past: state.past.slice(0, -1),
        future: [state.present, ...state.future],
        revision: state.revision + 1,
      };
    }
    case "redo": {
      if (state.future.length === 0) return state;
      const [present, ...future] = state.future;
      return { present, past: [...state.past, state.present], future, revision: state.revision + 1 };
    }
    case "replace":
      return { present: action.snapshot, past: [], future: [], revision: state.revision + 1 };
    default:
      return state;
  }
}
