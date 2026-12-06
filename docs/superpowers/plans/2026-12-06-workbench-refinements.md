# Workbench Refinements Plan

Requested 6 December 2026, after review of Stages 1–3. Four stages, each verified in the browser before the next. Nothing is committed until the user asks.

## Decisions from the user
- Shortcuts: Ctrl+C, Ctrl+V, Delete/Backspace to delete, Ctrl+D duplicate, plus generate/run shortcuts and canvas editing shortcuts.
- Feedback prompt: never auto-open; keep a manual entry point.
- Simulation console: improve its UI (it is a 60 px strip) with a structured, colour-coded log.
- Block section headings: neutral text colour, in both themes.

## Assumptions (change if wrong)
- "Center the cross": the red × delete badge on each block; its glyph should be optically centred in its circle.
- "Drop new component in current view": new blocks must land inside the visible canvas and never stack on an existing block; library items can also be dragged onto the canvas and drop at the pointer.
- Snap to grid: 20 px grid, on by default, toggled from the canvas tools, remembered across sessions.

## Stage A — Visual and prompt fixes
Files: `frontend/src/components/ComponentPalette.jsx`, `frontend/src/constants.js`, `frontend/src/workbench/theme.css`, `frontend/src/App.jsx`, `frontend/src/workbench/ApplicationBar.jsx`.
- Section headings use the muted text token; keep the per-category dot.
- Delete badge: fixed 20 px circle, `display:grid; place-items:center`, glyph line-height 1, no baseline offset.
- Remove the automatic feedback pop-up triggers; add "Send feedback" to the project/settings menu that opens the existing modal.
- Check: headings identical colour in light/dark; badge glyph centred; no modal after RTL generate; menu opens modal.

## Stage B — Canvas placement and snapping
Files: `frontend/src/App.jsx`, `frontend/src/components/ComponentPalette.jsx`, `frontend/src/workbench/preferences.mjs`, `frontend/src/workbench/placement.mjs`, `frontend/test/placement.test.mjs`, `frontend/test/preferences.test.mjs`, `frontend/src/workbench/EditorWorkbench.jsx`.
- `placement.mjs`: `findFreePosition(center, existing, size)` searches outward from the view centre, clamped to the visible rectangle, avoiding overlap.
- Drag a library item onto the canvas: drop at pointer (screen→flow), snapped if enabled.
- `snapToGrid` preference (default true, 20 px); React Flow `snapToGrid`/`snapGrid`; Snap toggle button in canvas tools.
- TDD: placement avoids overlap, stays inside bounds; preferences default/clamp for the new flag.

## Stage C — Keyboard shortcuts
Files: `frontend/src/workbench/shortcuts.mjs`, `frontend/src/workbench/clipboard.mjs`, tests for both, `frontend/src/App.jsx`, `frontend/src/workbench/commands.mjs`, `frontend/src/workbench/CommandPalette.jsx`.
- `shortcuts.mjs`: `resolveShortcut(event, {modalOpen}) -> commandId|null` with one guard (inputs, dialogs, contenteditable ignored). Map: Ctrl+C copy, Ctrl+V paste, Ctrl+D duplicate, Delete/Backspace delete, Ctrl+A select all, arrows nudge (Shift = 10 px steps), Ctrl+Enter generate RTL, Ctrl+Shift+Enter run simulation, Ctrl+Shift+C check design, existing Ctrl+K/S/Z/Y.
- `clipboard.mjs`: `copySelection(snapshot, ids)`, `pasteClipboard(clip, snapshot, offset)` giving fresh ids and names; only edges with both ends in the selection; custom-block data preserved; FSM edge conditions kept.
- Shortcut hints shown in command palette rows and button tooltips.
- TDD: id/name uniqueness, internal edges only, no mutation of the source, guard behaviour in text fields.

## Stage D — Simulation console
Files: `frontend/src/workbench/SimulationConsole.jsx`, `frontend/src/workbench/consoleLog.mjs`, `frontend/test/console-log.test.mjs`, `frontend/src/components/WaveformViewer.jsx`, `frontend/src/workbench/theme.css`.
- `consoleLog.mjs`: `parseConsole(text) -> [{id, severity, time?, text}]` (error/warn/pass/info from FAIL/ERROR/WARNING/PASS markers and `$time` prefixes), `summarize(lines)`.
- Console panel: resizable (default ≈ 180 px), collapsible, severity colouring, counts, filter chips (All/Errors/Warnings/Pass), Copy, monospace with wrap toggle; replaces the 60 px strip.
- TDD: classification, counts, filter.

## Risks
- Delete via Backspace must not fire inside inputs; React Flow's built-in `deleteKeyCode` is replaced by the shortcut layer so deletes go through the same history path.
- Paste must not leave `canonicalIR` stale; every graph edit clears it as elsewhere.
