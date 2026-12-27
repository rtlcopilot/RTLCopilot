import React from "react";
import {
  CircuitBoard,
  Activity,
  Layers,
  Check,
  Code2,
  Play,
  FileCode2,
  Sparkles,
  PanelBottom,
  StepForward,
  Undo2,
  Redo2,
} from "lucide-react";
export default function WorkspaceActions({
  workspace,
  onWorkspace,
  commands,
  onCommand,
}) {
  const button = (id, Icon, primary = false) => {
    const c = commands.find((c) => c.id === id);
    return (
      <button
        key={id}
        className={`wb-button ${primary ? "wb-primary" : "wb-secondary-action"}`}
        disabled={!c?.enabled}
        title={c?.enabled ? `${c.label}${c.shortcut ? ` (${c.shortcut})` : ""}` : c?.disabledReason}
        onClick={() => onCommand(id)}
      >
        <Icon />
        {id === "rtl"
          ? "Generate RTL"
          : id === "check"
            ? "Check Design"
            : id === "testbench"
              ? "Testbench"
              : id === "simulate"
                ? "Simulate"
                : id === "clock"
                  ? "Step"
                  : c?.label}
      </button>
    );
  };
  return (
    <nav className="wb-actions" aria-label="Workspace and design actions">
      <div className="wb-workspaces">
        {[
          ["design", "Design", CircuitBoard],
          ["verify", "Verify", Activity],
          ["physical", "Physical Design", Layers],
        ].map(([id, label, Icon]) => (
          <button
            key={id}
            aria-pressed={workspace === id}
            onClick={() => onWorkspace(id)}
          >
            <Icon />
            {label}
          </button>
        ))}
      </div>
      <div className="wb-context-actions">
        <button
          className="wb-button wb-icon wb-secondary-action"
          aria-label="Undo"
          title={commands.find((c) => c.id === "undo")?.enabled ? "Undo (Ctrl+Z)" : "Nothing to undo."}
          disabled={!commands.find((c) => c.id === "undo")?.enabled}
          onClick={() => onCommand("undo")}
        >
          <Undo2 />
        </button>
        <button
          className="wb-button wb-icon wb-secondary-action"
          aria-label="Redo"
          title={commands.find((c) => c.id === "redo")?.enabled ? "Redo (Ctrl+Shift+Z)" : "Nothing to redo."}
          disabled={!commands.find((c) => c.id === "redo")?.enabled}
          onClick={() => onCommand("redo")}
        >
          <Redo2 />
        </button>
        {button("copilot", Sparkles)}
        {workspace === "design" ? (
          <>
            {button("check", Check)}
            {button("rtl", Code2, true)}
          </>
        ) : (
          <>
            {button("testbench", FileCode2)}
            {button("simulate", Play, true)}
          </>
        )}
        <button
          className="wb-button wb-icon"
          aria-label="Toggle output panel"
          title="Toggle output panel"
          onClick={() => onCommand("console")}
        >
          <PanelBottom />
        </button>
        <button
          className="wb-button wb-icon wb-secondary-action"
          aria-label="Step clock"
          title="Step clock"
          onClick={() => onCommand("clock")}
        >
          <StepForward />
        </button>
      </div>
    </nav>
  );
}
