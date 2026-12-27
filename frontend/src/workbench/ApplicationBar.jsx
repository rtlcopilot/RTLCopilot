import React, { useState, useRef, useEffect } from "react";
import BrandMark from "./BrandMark";
import {
  Search,
  Save,
  Sun,
  Moon,
  Settings,
  FolderOpen,
  KeyRound,
  BookOpen,
  MessageSquare,
  LogOut,
  Trash2,
  Plus,
  Download,
} from "lucide-react";
import { useWorkbenchTheme } from "./ThemeProvider";
export default function ApplicationBar({
  projectName,
  setProjectName,
  isDirty,
  isSaving,
  onCommand,
  onHome,
  onProjects,
  projects,
  projectsLoading,
  onLoadProject,
  onDeleteProject,
  onNewProject,
  user,
  onSignIn,
  onSignOut,
}) {
  const { theme } = useWorkbenchTheme();
  const [menu, setMenu] = useState(false);
  const host = useRef(null);
  useEffect(() => {
    if (!menu) return;
    const close = (e) => {
      if (e.type === "keydown" && e.key === "Escape") {
        setMenu(false);
        host.current?.querySelector("button")?.focus();
      } else if (e.type === "pointerdown" && !host.current?.contains(e.target))
        setMenu(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", close);
    };
  }, [menu]);
  return (
    <header className="wb-appbar">
      <button
        className="wb-brand"
        onClick={onHome}
        aria-label="RTLCopilot start"
      >
        <BrandMark size={26} />
        <span>RTLCopilot</span>
      </button>
      <input
        className="wb-project-name"
        aria-label="Project name"
        value={projectName}
        onChange={(e) => setProjectName(e.target.value)}
      />
      {isDirty && (
        <span
          className="wb-dirty"
          title="Unsaved changes"
          aria-label="Unsaved changes"
        >
          •
        </span>
      )}
      <button
        className="wb-button wb-search"
        onClick={() => onCommand("search")}
        title="Search commands (Ctrl/⌘ K)"
        aria-label="Search commands"
      >
        <Search size={14} />
        <span>Search commands</span>
        <kbd>⌘ / Ctrl K</kbd>
      </button>
      <div className="wb-appbar-tail">
        <button
          className="wb-button"
          onClick={() => onCommand("save")}
          disabled={isSaving}
        >
          <Save />
          {isSaving ? "Saving…" : "Save"}
        </button>
        <button
          className="wb-button wb-icon"
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
          onClick={() => onCommand("theme")}
        >
          {theme === "light" ? <Moon /> : <Sun />}
        </button>
        <div ref={host} style={{ position: "relative" }}>
          <button
            className="wb-button wb-icon"
            aria-label="Project and settings menu"
            aria-expanded={menu}
            onClick={() => {
              setMenu(!menu);
              if (!menu) onProjects();
            }}
          >
            <Settings />
          </button>
          {menu && (
            <div className="wb-popover">
              <div className="wb-popover-label">Project</div>
              <button
                onClick={() => {
                  setMenu(false);
                  onNewProject();
                }}
              >
                <Plus size={15} />
                New design
              </button>
              <button onClick={() => onProjects()}>
                <FolderOpen size={15} />
                Refresh projects
              </button>
              {projectsLoading ? (
                <div className="wb-popover-label">Loading projects…</div>
              ) : (
                projects.map((p) => (
                  <div className="wb-popover-project" key={p.id}>
                    <button
                      onClick={() => {
                        onLoadProject(p);
                        setMenu(false);
                      }}
                    >
                      {p.name}
                    </button>
                    <button
                      aria-label={`Delete project ${p.name}`}
                      onClick={() => onDeleteProject(p.id, p.name)}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))
              )}
              {!projectsLoading && !projects.length && (
                <div className="wb-popover-label">No saved projects</div>
              )}
              <div className="wb-popover-label">Tools</div>
              {[
                ["key", KeyRound, "AI provider"],
                ["export", Download, "Export generated files"],
                ["docs", BookOpen, "Documentation"],
                ["feedback", MessageSquare, "Send feedback"],
              ].map(([id, Icon, label]) => (
                <button
                  key={id}
                  onClick={() => {
                    setMenu(false);
                    onCommand(id);
                  }}
                >
                  <Icon size={15} />
                  {label}
                </button>
              ))}
              {user ? (
                <button
                  onClick={() => {
                    setMenu(false);
                    onSignOut();
                  }}
                >
                  <LogOut size={15} />
                  Sign out
                </button>
              ) : (
                <button onClick={onSignIn}>Sign in</button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
