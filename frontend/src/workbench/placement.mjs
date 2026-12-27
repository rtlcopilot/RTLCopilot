// Placement of new blocks inside the visible canvas rectangle (flow coordinates).

export const GRID = 20;
const MARGIN = 16;

const hits = (a, b) =>
  a.x < b.x + b.w + MARGIN && b.x - MARGIN < a.x + a.w && a.y < b.y + b.h + MARGIN && b.y - MARGIN < a.y + a.h;

const clampTo = (p, bounds, size) => ({
  x: Math.max(bounds.x, Math.min(p.x, bounds.x + bounds.width - size.w)),
  y: Math.max(bounds.y, Math.min(p.y, bounds.y + bounds.height - size.h)),
});

// Top-left position for a new block: the view centre if free, otherwise the
// nearest free spot found by searching outward, always inside `bounds`.
export function findFreePosition({ bounds, size, existing, step = 40 }) {
  const start = clampTo(
    { x: bounds.x + (bounds.width - size.w) / 2, y: bounds.y + (bounds.height - size.h) / 2 },
    bounds,
    size,
  );
  const free = (p) => !existing.some((e) => hits({ ...p, ...size }, e));
  if (free(start)) return start;
  const maxRing = Math.ceil(Math.max(bounds.width, bounds.height) / step);
  for (let ring = 1; ring <= maxRing; ring++) {
    for (let dx = -ring; dx <= ring; dx++) {
      for (let dy = -ring; dy <= ring; dy++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== ring) continue;
        const cand = { x: start.x + dx * step, y: start.y + dy * step };
        const inside = cand.x >= bounds.x && cand.y >= bounds.y &&
          cand.x + size.w <= bounds.x + bounds.width && cand.y + size.h <= bounds.y + bounds.height;
        if (inside && free(cand)) return cand;
      }
    }
  }
  // View is full: cascade so blocks stay visible and reachable instead of stacking.
  return clampTo({ x: start.x + existing.length * step, y: start.y + existing.length * step }, bounds, size);
}

export function snapPoint(p, grid) {
  if (!grid) return { ...p };
  return { x: Math.round(p.x / grid) * grid, y: Math.round(p.y / grid) * grid };
}
