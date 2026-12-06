// Maps a keyboard event to a workbench action. Pure: the caller performs the
// action. One guard keeps every shortcut out of text entry and dialogs.

export function isEditableTarget(target) {
  if (!target) return false;
  const tag = String(target.tagName || "").toUpperCase();
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  if (target.isContentEditable) return true;
  return !!target.closest?.('[role="dialog"], [aria-modal="true"], [contenteditable="true"]');
}

const ARROWS = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function resolveShortcut(event, { modalOpen = false, hasTextSelection = false } = {}) {
  if (modalOpen || isEditableTarget(event.target) || event.altKey) return null;
  const key = event.key;
  const mod = event.ctrlKey || event.metaKey;
  const lower = key.length === 1 ? key.toLowerCase() : key;

  if (!mod) {
    if (key === "Delete" || key === "Backspace") return { id: "delete" };
    if (ARROWS[key]) {
      const step = event.shiftKey ? 10 : 1;
      return { id: "nudge", dx: ARROWS[key][0] * step, dy: ARROWS[key][1] * step };
    }
    return null;
  }

  if (key === "Enter") return { id: event.shiftKey ? "simulate" : "rtl" };
  if (lower === "c") {
    if (event.shiftKey) return { id: "check" };
    return hasTextSelection ? null : { id: "copy" };
  }
  if (event.shiftKey) return lower === "z" ? { id: "redo" } : null;
  switch (lower) {
    case "v": return { id: "paste" };
    case "d": return { id: "duplicate" };
    case "a": return { id: "selectAll" };
    case "z": return { id: "undo" };
    case "y": return { id: "redo" };
    default: return null;
  }
}
