import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  CircuitBoard,
  Code2,
  Activity,
  Layers,
  Settings,
  Folder,
  Box,
  Maximize2,
  Plus,
  Minus,
  Sparkles,
  Grid3x3,
  Magnet,
} from "lucide-react";
import JSZip from "jszip";
import { saveAs } from "file-saver";
import PDWorkspace from "./PDWorkspace";
import WorkbenchShell from "./WorkbenchShell";
import ApplicationBar from "./ApplicationBar";
import WorkspaceActions from "./WorkspaceActions";
import DockFrame from "./DockFrame";
import StatusBar from "./StatusBar";
import CommandPalette from "./CommandPalette";
import { useWorkbenchTheme } from "./ThemeProvider";
import {
  createCommands,
  executeCommand,
  shouldHandleShortcut,
} from "./commands.mjs";
import { resolveDockVisibility } from "./layout.mjs";
import { resolveShortcut } from "./shortcuts.mjs";
export default function EditorWorkbench({
  controls: c,
  palette,
  canvas,
  parameters,
  evidence,
  waveform,
  copilot,
  inspector,
  renderDocument,
  snapToGrid,
  onToggleSnap,
  showGrid,
  onToggleGrid,
  selectionCount = 0,
  offline,
  onFit,
  onZoom,
}) {
  const {
    theme,
    setTheme,
    preferences: p,
    updatePreferences,
  } = useWorkbenchTheme();
  const [workspace, setWorkspace] = useState("design"),
    [leftTab, setLeftTab] = useState("blocks"),
    [rightTab, setRightTab] = useState(c.isAiOpen ? "copilot" : "overview"),
    [search, setSearch] = useState(false);
  const [viewport, setViewport] = useState(() => window.innerWidth);
  const [note, setNote] = useState("");
  const noteTimer = useRef(null);
  useEffect(() => {
    const resize = () => setViewport(window.innerWidth);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      clearTimeout(noteTimer.current);
    };
  }, []);
  const [activeDock, setActiveDock] = useState(null);
  const { leftCollapsed, rightCollapsed } = resolveDockVisibility(
    p,
    viewport,
    activeDock,
  );
  const expandLeft = () => {
    setActiveDock("left");
    updatePreferences({
      leftCollapsed: false,
      ...(viewport < 1400 ? { rightCollapsed: true } : {}),
    });
  };
  const expandRight = () => {
    setActiveDock("right");
    updatePreferences({
      rightCollapsed: false,
      ...(viewport < 1400 ? { leftCollapsed: true } : {}),
    });
  };
  const toggleLeft = () => {
    if (leftCollapsed) expandLeft();
    else {
      setActiveDock(null);
      updatePreferences({ leftCollapsed: true });
    }
  };
  const toggleRight = () => {
    if (rightCollapsed) expandRight();
    else {
      setActiveDock(null);
      updatePreferences({ rightCollapsed: true });
    }
  };
  useEffect(() => {
    setActiveDock(null);
  }, [viewport]);
  useEffect(() => {
    if (c.physicalRequest) setWorkspace("physical");
  }, [c.physicalRequest]);
  useEffect(() => {
    setRightTab(c.isAiOpen ? "copilot" : "overview");
    if (c.isAiOpen) expandRight();
  }, [c.isAiOpen]);
  // Selecting something while looking at the overview reveals its properties.
  useEffect(() => {
    if (selectionCount > 0) {
      setRightTab((t) => (t === "overview" ? "properties" : t));
    }
  }, [selectionCount]);
  const openPanel = (tab) => {
    if (tab === "rtl") return c.openRtl();
    if (tab === "tb") return c.openTestbench();
    c.setShowBottomPanel(true);
    c.setActiveTab(tab);
  };
  const openCopilot = () => {
    setRightTab("copilot");
    c.setIsAiOpen(true);
    expandRight();
  };
  const exportFiles = async () => {
    const files = Object.entries(c.verilogFiles);
    if (!c.exportReady || files.length === 0) return;
    const zip = new JSZip();
    files.forEach(([name, code]) => zip.file(name, code));
    // Only ship a testbench that matches this RTL and stimulus.
    if (c.testbenchCode && c.tbStatus === "current")
      zip.file("top_tb.v", c.testbenchCode);
    saveAs(await zip.generateAsync({ type: "blob" }), "rtl_design.zip");
  };
  const commands = createCommands({
    handlers: {
      save: c.saveProject,
      rtl: async () => {
        await c.generateVerilog();
        openPanel("rtl");
      },
      testbench: async () => {
        await c.generateTB();
        openPanel("tb");
      },
      simulate: c.runSimulation,
      check: c.runDRC,
      copilot: openCopilot,
      key: () => c.setIsByokOpen(true),
      projects: () => {
        setLeftTab("project");
        expandLeft();
        c.fetchProjects();
      },
      home: () => c.setHasEntered(false),
      docs: () => c.setCurrentPage("docs"),
      feedback: c.openFeedback,
      physical: () => setWorkspace("physical"),
      console: () => c.setShowBottomPanel((v) => !v),
      fit: onFit,
      theme: () => setTheme(theme === "light" ? "dark" : "light"),
      clock: c.triggerClockTick,
      export: exportFiles,
      undo: c.undo,
      redo: c.redo,
    },
    capabilities: {
      canSave: !!c.user,
      isSaving: c.isSaving,
      hasNodes: c.nodes.length > 0,
      rtlReady: c.rtlReady,
      tbReady: c.tbReady,
      simulating: c.simulating,
      simBlocked: c.simBlocked,
      simBlockedReason: c.simBlockedReason,
      exportReady: c.exportReady,
      exportReason: c.exportReason,
      canUndo: c.canUndo,
      canRedo: c.canRedo,
    },
  });
  const commandRef = useRef(commands);
  commandRef.current = commands;
  const run = useCallback(async (id) => {
    if (id === "search") {
      setSearch(true);
      return;
    }
    try {
      const result = await executeCommand(commandRef.current, id);
      if (!result.executed) {
        setNote(result.reason);
        clearTimeout(noteTimer.current);
        noteTimer.current = setTimeout(() => setNote(""), 5000);
      }
    } catch {
      setNote("Action failed. Your design is still open.");
    }
  }, []);
  useEffect(() => {
    const key = (e) => {
      if (e.target.closest?.('[role="dialog"], [aria-modal="true"]')) return;
      if (shouldHandleShortcut(e, c.modalOpen)) {
        e.preventDefault();
        run(e.key.toLowerCase() === "k" ? "search" : "save");
      }
      const action = resolveShortcut(e, { modalOpen: c.modalOpen || !!document.querySelector(".wb-pd:not([hidden])") });
      if (action && ["rtl", "simulate", "check"].includes(action.id)) {
        e.preventDefault();
        run(action.id);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [run, c.modalOpen]);
  const newProject = () => {
    if (
      c.isDirty &&
      !window.confirm("Discard unsaved changes and start a new design?")
    )
      return;
    c.resetCanvas();
  };
  const onWorkspace = (id) => {
    setWorkspace(id);
    if (id === "verify") openPanel("stimulus");
  };
  const projectTree = (
    <>
      <div className="wb-tree">
        <button aria-current={true} onClick={() => setWorkspace("design")}>
          <Folder />
          {c.projectName}
        </button>
        <button
          onClick={() => {
            setWorkspace("design");
            c.openDoc({ id: "canvas", kind: "canvas", title: "Canvas" });
            c.setShowBottomPanel(false);
          }}
        >
          <CircuitBoard />
          Canvas
        </button>
        <button onClick={() => openPanel("rtl")}>
          <Code2 />
          Generated RTL
        </button>
        {Object.keys(c.verilogFiles).map((name) => (
          <button
            className="wb-file"
            key={name}
            onClick={() => c.openRtl(name)}
          >
            {name}
          </button>
        ))}
        {!Object.keys(c.verilogFiles).length && (
          <small>Generate RTL to create source files.</small>
        )}
        <button
          onClick={() => {
            setWorkspace("verify");
            openPanel("stimulus");
          }}
        >
          <Activity />
          Verification
        </button>
        <button onClick={() => run("physical")}>
          <Layers />
          Physical Design
        </button>
        <button onClick={() => c.openDoc({ id: "settings", kind: "settings", title: "Project settings" })}>
          <Settings />
          Project settings
        </button>
        <button
          onClick={() => {
            setLeftTab("blocks");
          }}
        >
          <Box />
          Blocks & custom blocks
        </button>
        <button onClick={() => run("key")}>
          <Settings />
          AI provider
        </button>
      </div>
      <div className="wb-section">
        <div className="wb-section-label">Saved projects</div>
        <button className="wb-button wb-quiet" onClick={c.fetchProjects}>
          Refresh projects
        </button>
        {c.projectsLoading ? (
          <p>Loading…</p>
        ) : (
          c.projects.map((project) => (
            <button
              className="wb-button wb-quiet"
              style={{
                width: "100%",
                justifyContent: "flex-start",
                marginTop: 4,
              }}
              key={project.id}
              onClick={() => c.loadProject(project)}
            >
              <Folder size={14} />
              {project.name}
            </button>
          ))
        )}
        {!c.projects.length && !c.projectsLoading && (
          <p>No saved projects yet.</p>
        )}
      </div>
    </>
  );
  const overview = (
    <>
      <section className="wb-section">
        <div className="wb-section-label">Design overview</div>
        <h3>{c.projectName}</h3>
        <div className="wb-stats">
          <div className="wb-stat">
            <strong>{c.nodes.length}</strong>
            <span>Blocks</span>
          </div>
          <div className="wb-stat">
            <strong>{c.edgeCount}</strong>
            <span>Connections</span>
          </div>
        </div>
      </section>
      <section className="wb-section">
        <div className="wb-section-label">Workflow</div>
        <h3>From blocks to behavior</h3>
        <p>
          Build your circuit on the canvas, check connections, then generate
          RTL.
        </p>
        <button
          className="wb-button"
          style={{ width: "100%", marginBottom: 8 }}
          disabled={!c.rtlReady}
          onClick={() => run("testbench")}
        >
          Generate testbench
        </button>
        <button
          className="wb-button wb-primary"
          style={{ width: "100%" }}
          disabled={!c.tbReady || c.simulating || c.simBlocked}
          title={c.tbReady && c.simBlocked ? c.simBlockedReason : undefined}
          onClick={() => run("simulate")}
        >
          {c.simulating ? "Running simulation…" : "Run simulation"}
        </button>
      </section>
      <section className="wb-section">
        <div className="wb-section-label">Project tools</div>
        <button className="wb-button wb-quiet" onClick={() => run("key")}>
          Configure AI provider
        </button>
        <button className="wb-button wb-quiet" onClick={() => run("docs")}>
          Documentation
        </button>
        <p style={{ marginTop: 12 }}>
          Edit block parameters directly on the canvas.
        </p>
      </section>
    </>
  );
  return (
    <>
      <WorkbenchShell
        physicalActive={workspace === "physical"}
        physical={<PDWorkspace key={c.projectSession} active={workspace === "physical"} verilogFiles={c.verilogFiles} onExit={() => setWorkspace("design")} />}
        applicationBar={
          <ApplicationBar
            {...c}
            onCommand={run}
            onHome={() => c.setHasEntered(false)}
            onProjects={c.fetchProjects}
            onLoadProject={c.loadProject}
            onDeleteProject={c.deleteProject}
            onNewProject={newProject}
            onSignIn={() => c.setIsAuthOpen(true)}
            onSignOut={c.handleSignOut}
          />
        }
        actions={
          <WorkspaceActions
            workspace={workspace}
            onWorkspace={onWorkspace}
            commands={commands}
            onCommand={run}
          />
        }
        left={
          <DockFrame
            title="Navigation"
            tabs={[
              { id: "project", label: "Project" },
              { id: "blocks", label: "Blocks" },
            ]}
            activeTab={leftTab}
            onTabChange={setLeftTab}
            collapsed={leftCollapsed}
            onToggle={toggleLeft}
            side="left"
            width={p.leftWidth}
            onResize={(leftWidth) => updatePreferences({ leftWidth })}
          >
            {leftTab === "project" ? (
              projectTree
            ) : (
              <div className="wb-embedded-palette">{palette}</div>
            )}
          </DockFrame>
        }
        document={
          <>
            <div
              className="wb-document-tabs"
              role="tablist"
              aria-label="Editor views"
            >
              {c.docState.docs.map((d) => (
                <button
                  key={d.id}
                  role="tab"
                  aria-selected={c.docState.activeId === d.id}
                  onClick={() => c.openDoc(d)}
                >
                  {d.kind === "canvas" ? <CircuitBoard /> : d.kind === "settings" ? <Settings /> : <Code2 />}
                  {d.title}
                  {d.kind !== "canvas" && (
                    <span
                      className="wb-doc-close"
                      role="button"
                      aria-label={`Close ${d.title}`}
                      tabIndex={0}
                      onClick={(e) => { e.stopPropagation(); c.closeDoc(d.id); }}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); c.closeDoc(d.id); } }}
                    >×</span>
                  )}
                </button>
              ))}
            </div>
            <div className="wb-document">
              {c.docState.activeId !== "canvas" && (
                <div className="wb-document-canvas">{renderDocument(c.docState.docs.find((d) => d.id === c.docState.activeId))}</div>
              )}
              <div className="wb-document-canvas" hidden={c.docState.activeId !== "canvas"}>
                {canvas}
                <div className="wb-canvas-tools">
                  <button
                    className="wb-button"
                    aria-pressed={showGrid}
                    aria-label="Show grid lines"
                    title={showGrid ? "Grid lines: on" : "Grid lines: off"}
                    onClick={onToggleGrid}
                  >
                    <Grid3x3 size={14} />
                    Grid
                  </button>
                  <button
                    className="wb-button"
                    aria-pressed={snapToGrid}
                    aria-label="Snap to grid"
                    title={snapToGrid ? "Snap to grid: on" : "Snap to grid: off"}
                    onClick={onToggleSnap}
                  >
                    <Magnet size={14} />
                    Snap
                  </button>
                  <button
                    className="wb-button"
                    aria-label="Fit circuit to view"
                    onClick={onFit}
                  >
                    <Maximize2 size={14} />
                    Fit
                  </button>
                  <button
                    className="wb-button wb-icon"
                    aria-label="Zoom out"
                    onClick={() => onZoom(-1)}
                  >
                    <Minus size={14} />
                  </button>
                  <button
                    className="wb-button wb-icon"
                    aria-label="Zoom in"
                    onClick={() => onZoom(1)}
                  >
                    <Plus size={14} />
                  </button>
                </div>
                {!c.nodes.length && (
                  <div className="wb-empty">
                    <div className="wb-empty-icon">
                      <CircuitBoard size={25} />
                    </div>
                    <h2>A new circuit starts here</h2>
                    <p>
                      Add a block from the library, or describe
                      <br />
                      what you'd like to build with Copilot.
                    </p>
                    <div className="wb-empty-actions">
                      <button
                        className="wb-button"
                        onClick={() => {
                          setLeftTab("blocks");
                          expandLeft();
                          if (viewport < 1400)
                            updatePreferences({ rightCollapsed: true });
                          updatePreferences({ leftCollapsed: false });
                        }}
                      >
                        <Plus size={14} />
                        Add a block
                      </button>
                      <button
                        className="wb-button wb-primary"
                        onClick={openCopilot}
                      >
                        <Sparkles size={14} />
                        Describe a circuit
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        }
        right={
          <DockFrame
            title="Details"
            side="right"
            width={p.rightWidth}
            onResize={(rightWidth) => updatePreferences({ rightWidth })}
            collapsed={rightCollapsed}
            onToggle={toggleRight}
            tabs={[
              { id: "overview", label: "Overview" },
              { id: "properties", label: "Properties" },
              { id: "copilot", label: "Copilot" },
            ]}
            activeTab={rightTab}
            onTabChange={(tab) => {
              setRightTab(tab);
              c.setIsAiOpen(tab === "copilot");
            }}
          >
            {rightTab === "copilot" ? copilot : rightTab === "properties" ? inspector : overview}
          </DockFrame>
        }
        evidence={
          <>
            <div className="wb-evidence">{evidence}</div>
            <div className="wb-waveform">{waveform}</div>
          </>
        }
        status={
          <StatusBar
            offline={offline}
            isDirty={c.isDirty}
            isSaving={c.isSaving}
            nodeCount={c.nodes.length}
            edgeCount={c.edgeCount}
            rtlStatus={c.rtlStatus}
            tbStatus={c.tbStatus}
            simStatus={c.simStatus}
          />
        }
      />
      {search && (
        <CommandPalette
          commands={commands}
          onClose={() => setSearch(false)}
          onSelect={(id) => {
            setSearch(false);
            run(id);
          }}
        />
      )}
      {note && (
        <div
          role="status"
          style={{
            position: "fixed",
            bottom: 38,
            left: "50%",
            transform: "translateX(-50%)",
            background: "var(--raised)",
            border: "1px solid var(--line)",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "var(--shadow)",
            zIndex: 100,
          }}
        >
          {note}
        </div>
      )}
    </>
  );
}
