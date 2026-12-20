import React from "react";
import BrandMark from "./BrandMark";
import {
  CircuitBoard,
  Sparkles,
  Folder,
  ArrowRight,
  Sun,
  Moon,
  BookOpen,
} from "lucide-react";
import { useWorkbenchTheme } from "./ThemeProvider";
export default function StartScreen({
  onEnter,
  onDescribe,
  onOpenProject,
  projects = [],
  projectsLoading,
  onRefresh,
  offline,
  onDocs,
  hasDesign = false,
  user = null,
  onSignIn,
}) {
  const { theme, setTheme } = useWorkbenchTheme();
  return (
    <div className="wb-start">
      <header className="wb-start-header">
        <span className="wb-brand">
          <BrandMark size={26} />
          <span>RTLCopilot</span>
        </span>
        <div style={{ display: "flex", gap: 10 }}>
          {!offline && !user && onSignIn && (
            <button className="wb-button" onClick={onSignIn}>
              Sign in
            </button>
          )}
          <button className="wb-button wb-quiet" onClick={onDocs}>
            <BookOpen size={15} />
            Documentation
          </button>
          <button
            className="wb-button wb-icon"
            aria-label={`Switch to ${theme === "light" ? "dark" : "light"} theme`}
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>
      <main className="wb-start-main">
        <span className="wb-start-eyebrow">Your hardware workbench</span>
        <h1>What will you design today?</h1>
        <p className="wb-start-description">
          Build a circuit, inspect the RTL, and see how it behaves.
          <br />A focused workspace from your first block to physical design.
        </p>
        <div className="wb-start-options">
          <button className="wb-start-card" onClick={onEnter}>
            <CircuitBoard />
            <strong>
              {hasDesign ? "Resume on canvas" : "Build on canvas"}
            </strong>
            <span>
              Connect digital blocks and generate Verilog.
              <br />
              {hasDesign
                ? "Return to your open design."
                : "Start with an empty design."}
            </span>
            <ArrowRight size={16} />
          </button>
          <button className="wb-start-card" onClick={onDescribe}>
            <Sparkles />
            <strong>Describe a circuit</strong>
            <span>
              Work with Copilot to turn an idea into a design.
              <br />
              Configure your AI provider when you're ready.
            </span>
            <ArrowRight size={16} />
          </button>
        </div>
        <section className="wb-start-recent">
          <h2>
            Recent projects{" "}
            <button className="wb-button wb-quiet" onClick={onRefresh}>
              Open / refresh projects
            </button>
          </h2>
          {projectsLoading ? (
            <p>Loading projects…</p>
          ) : projects.length ? (
            projects.map((p) => (
              <button key={p.id} onClick={() => onOpenProject(p)}>
                <Folder size={17} />
                {p.name}
                <small>Open project →</small>
              </button>
            ))
          ) : (
            <p
              style={{ color: "var(--quiet)", fontSize: 12, padding: "14px 0" }}
            >
              Your saved projects will appear here.
            </p>
          )}
        </section>
      </main>
      <footer className="wb-start-footer">
        <span>
          {offline
            ? "Local mode · Projects stay on this computer"
            : "Account mode · Sign in to access saved projects"}
        </span>
        <span>Design · Verify · Implement</span>
      </footer>
    </div>
  );
}
