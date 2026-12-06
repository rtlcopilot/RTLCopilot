export const SHORTCUTS = {
  save: "Ctrl+S",
  rtl: "Ctrl+Enter",
  simulate: "Ctrl+Shift+Enter",
  check: "Ctrl+Shift+C",
  undo: "Ctrl+Z",
  redo: "Ctrl+Shift+Z",
};

export function createCommands({ handlers = {}, capabilities = {} }) {
  const c = capabilities;
  return [
    [
      "save",
      "Save project",
      c.canSave && !c.isSaving,
      c.isSaving ? "Save in progress." : "Sign in to save.",
    ],
    ["rtl", "Generate RTL", c.hasNodes, "Add a block first."],
    ["testbench", "Generate testbench", c.rtlReady, "Generate RTL first."],
    [
      "simulate",
      "Run simulation",
      c.tbReady && !c.simulating && !c.simBlocked,
      c.simulating
        ? "Simulation is running."
        : c.tbReady && c.simBlocked
          ? c.simBlockedReason
          : "Generate a testbench first.",
    ],
    ["check", "Check design", c.hasNodes, "Add a block first."],
    ["copilot", "Open Copilot", true],
    ["key", "Configure AI provider", true],
    ["projects", "Open project", true],
    ["home", "Go to start", true],
    ["docs", "Open documentation", true],
    ["feedback", "Send feedback", true],
    ["physical", "Open physical design", true],
    ["console", "Toggle output panel", true],
    ["fit", "Fit circuit to view", true],
    ["theme", "Toggle light / dark theme", true],
    ["clock", "Step clock", c.hasNodes, "Add a block first."],
    ["export", "Export generated files", c.exportReady, c.exportReason || "Generate current RTL first."],
    ["undo", "Undo", c.canUndo, "Nothing to undo."],
    ["redo", "Redo", c.canRedo, "Nothing to redo."],
  ].map(([id, label, enabled, reason]) => ({
    id,
    label,
    shortcut: SHORTCUTS[id],
    enabled: !!enabled && typeof handlers[id] === "function",
    disabledReason: reason || "Command unavailable.",
    run: handlers[id],
  }));
}
export async function executeCommand(commands, id) {
  const command = commands.find((c) => c.id === id);
  if (!command) return { executed: false, reason: "Command unavailable." };
  if (!command.enabled)
    return { executed: false, reason: command.disabledReason };
  await command.run();
  return { executed: true };
}

export function filterCommands(commands, query) {
  const term = query.trim().toLowerCase();
  return commands.filter((command) =>
    `${command.id} ${command.label}`.toLowerCase().includes(term),
  );
}

export function shouldHandleShortcut(event, modalOpen) {
  return (
    !modalOpen &&
    !!(event.metaKey || event.ctrlKey) &&
    !event.altKey &&
    ["k", "s"].includes(event.key.toLowerCase())
  );
}
