export const PREFERENCE_KEY = "rtlcopilot.workbench.v1";
export const DEFAULT_PREFERENCES = Object.freeze({
  theme: "light",
  leftWidth: 248,
  rightWidth: 304,
  bottomHeight: 192,
  leftCollapsed: false,
  rightCollapsed: false,
  snapToGrid: true,
  showGrid: false,
});
const bounded = (value, fallback, min, max) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;
export function normalizePreferences(value = {}) {
  const p = value && typeof value === "object" ? value : {};
  return {
    theme: p.theme === "dark" ? "dark" : "light",
    leftWidth: bounded(p.leftWidth, 248, 200, 360),
    rightWidth: bounded(p.rightWidth, 304, 280, 420),
    bottomHeight: bounded(p.bottomHeight, 192, 120, 600),
    leftCollapsed:
      typeof p.leftCollapsed === "boolean" ? p.leftCollapsed : false,
    rightCollapsed:
      typeof p.rightCollapsed === "boolean" ? p.rightCollapsed : false,
    snapToGrid: typeof p.snapToGrid === "boolean" ? p.snapToGrid : true,
    showGrid: typeof p.showGrid === "boolean" ? p.showGrid : false,
  };
}
export function readPreferences(storage) {
  try {
    return normalizePreferences(JSON.parse(storage.getItem(PREFERENCE_KEY)));
  } catch {
    return { ...DEFAULT_PREFERENCES };
  }
}
export function writePreferences(storage, preferences) {
  try {
    storage.setItem(
      PREFERENCE_KEY,
      JSON.stringify(normalizePreferences(preferences)),
    );
    return { ok: true };
  } catch {
    return { ok: false };
  }
}
