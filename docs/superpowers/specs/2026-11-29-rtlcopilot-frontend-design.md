# RTLCopilot — Frontend Design

Date: 29 November 2026  
Status: proposed design for review; implementation is not part of this document task.  
Reference: [Graphite frontend design reference](../../../design.md)  
Code baseline inspected: local checkout at `945435f`, including the working-tree files named below.

## 1. Product intent

RTLCopilot should feel like one engineering workbench for moving from a circuit idea to a validated RTL design and an optional physical implementation.

Adapt Graphite's quiet surfaces, docked navigation, document tabs, contextual inspector, and restrained copper accent to RTLCopilot's existing React/Electron application. Preserve its identity as a visual RTL tool: block graphs, signal widths, generated Verilog, stimulus, simulation traces, and stage-based physical design form the content of the workbench.

The design serves two working styles: learners who need a visible next step, and engineers who need direct access to artifacts, constraints, and failure evidence. AI is an integrated assistant with an explicit change-review boundary. It does not replace the graph or become the only way to operate the tool.

All appearance and interaction specifications below are **proposed**, except statements explicitly describing the inspected implementation. The user requested a Graphite-inspired RTLCopilot design; detailed dimensions, priorities, and defaults are author recommendations pending review.

### Goals

- Keep circuit editing, generated artifacts, validation evidence, and AI context in one stable shell.
- Make the next valid workflow action clear without hiding advanced controls.
- Make selection, document state, generated-output freshness, and task state understandable.
- Give waveforms, source code, and layout previews enough room to inspect real designs.
- Use consistent light/dark themes and accessible, readable controls.
- Continue supporting the existing Electron desktop workflow and browser development mode.

### Non-goals

This proposal does not add a new EDA engine, change the port-width contract, introduce bidirectional HDL/graph editing, expand PDK support, promise production sign-off, or add collaboration/cloud synchronization. Phone editing and multiple projects open concurrently are deferred. New UI contracts such as reviewable AI changes and revision tracking require implementation; their presence in this design is not evidence that they work today.

## 2. Existing application and the changes proposed

The current implementation has a ReactFlow canvas, component palette, dense top toolbar, parameter strip, AI sidebar, bottom panel, separate waveform region, and a separate Physical Design page. Most colors are dark-blue literals or the `T` object in `constants.js`. Generated RTL and testbench text are read-only. The AI sidebar currently applies returned graph mutations directly.

| Existing surface | Proposed surface | Reason |
| --- | --- | --- |
| Toolbar mixing project, AI, pipeline, account, and export controls | Application bar plus context action strip | Keep global commands separate from the active task |
| Parameters always occupying a full horizontal strip | Project settings document; relevant node values in Properties | Return space to the canvas |
| Component palette as the primary left navigation | Left dock with Project, Blocks, and Runs tabs | Make artifacts and runs discoverable |
| Editable fields inside every block | Compact block summaries plus a contextual inspector | Reduce visual clutter while preserving technical detail |
| RTL/testbench inside a bottom panel | Full-size center documents | Make generated code readable |
| Separate waveform region | Simulation document with waveform and stimulus views | Avoid stacking multiple large bottom panes |
| AI overlay/sidebar | Right-dock Copilot tab beside Properties | Keep assistance available without covering the document |
| Separate Physical Design page | Physical Design workspace inside the same shell | Preserve project context and a predictable return path |

### Approaches considered

| Approach | Tradeoff |
| --- | --- |
| Restyle current screens | Smallest layout change, but retains crowded navigation and fragmented output views |
| Unified docked workbench | More UI restructuring, but gives every existing workflow a clear home; recommended |
| Chat-first workspace | Fast entry for natural-language requests, but constrains detailed graph and waveform work |

The recommended workbench is the design developed here. It has not been independently selected or approved by the user as an implementation plan.

## 3. Information architecture

Keep one active project, with document views for its graph, generated RTL files, testbench/stimulus, simulation results, physical-design run, and project settings. A tab represents a view of project content, not another copy of that content.

```text
Project
├── Design
│   └── Canvas
├── Generated RTL
│   ├── top.v
│   └── generated submodules…
├── Verification
│   ├── Stimulus
│   ├── top_tb.v
│   └── Latest simulation
├── Physical Design
│   └── Available runs and artifacts
├── Custom Blocks
└── Project Settings
```

Do not show fake files, empty run histories, Git branches, or completed-stage counts. Before generation, show a labeled action such as “Generate RTL to create files.” Current run history exposed by the PD service may be service-wide: label that scope until project association is implemented.

### Workspace composition

```text
┌─────────────────────────────────────────────────────────────────────────┐
│ RTL Copilot · Project name •       Search commands        Save  Settings│
├─────────────────────────────────────────────────────────────────────────┤
│ Design  /  Verify  /  Physical Design      Check Design  Generate RTL    │
├─────────────────┬─────────────────────────────────────┬─────────────────┤
│ Project | Blocks│ Canvas | RTL top.v | Simulation      │ Properties | AI │
│                 ├─────────────────────────────────────┤                 │
│ Design          │         Select · Fit · Zoom          │ FIFO · fifo_0   │
│ Generated RTL   │                                     │ DATA_WIDTH   8  │
│ Verification    │       Digital block graph            │ DEPTH       16  │
│ Physical Design │                                     │ Ports           │
│ Custom Blocks   │                                     │ clk    input 1  │
│ Settings        ├─────────────────────────────────────┤ din    input 8  │
│                 │ Problems 2 | Logs | Verification     │ dout  output 8  │
├─────────────────┴─────────────────────────────────────┴─────────────────┤
│ Local project · Saved     RTL: stale       Simulator: available     100% │
└─────────────────────────────────────────────────────────────────────────┘
```

This is a proposed layout with illustrative content, not a screenshot or a claim that these controls currently exist.

### Geometry at 1440 × 900

| Region | Proposed size / constraint |
| --- | --- |
| Application bar | 44 px high |
| Workspace/action strip | 38 px high |
| Document tabs | 34 px high |
| Status strip | 26 px high |
| Left dock | 248 px initial; 200–360 px resizable |
| Right dock | 304 px initial; 280–420 px resizable |
| Bottom evidence dock | 192 px initially when opened; 120 px minimum |
| Collapsed side rail | 32 px |
| Dock header | 30 px |
| Row / field / button | 28 / 30 / 32 px |
| Splitter | 1 px visible; 8 px pointer target |

The bottom dock occupies the center column, allowing navigation and inspector content to remain usable. It starts collapsed on a new project; open it for requested results or actionable failures. Remember layout choices locally. Support dock resize/collapse in the first redesign; arbitrary floating docks, OS-window detachment, and tiled documents are later enhancements.

## 4. Visual system

Use Graphite's warm neutrals and copper for application chrome. Choose Graphite Light for a fresh install, remember the chosen theme, and provide an immediate light/dark toggle. Existing users should retain their preference where one exists; migration details are an implementation decision.

### Proposed semantic palette

| Role | Light | Dark |
| --- | --- | --- |
| App background | `#F6F5F1` | `#111214` |
| Canvas / code background | `#FDFCFA` | `#141518` |
| Panel | `#FFFFFF` | `#17181B` |
| Toolbar | `#FBFAF7` | `#17181B` |
| Raised / field | `#FFFFFF` | `#1D1F23` |
| Sunken / neutral badge | `#F1EFEA` | `#222429` |
| Border | `#E4E2DC` | `#2A2C31` |
| Strong border | `#DCD9D1` | `#34363C` |
| Main text | `#15171A` | `#ECEAE5` |
| Secondary text | `#5B5E66` | `#A3A5AB` |
| Quiet text | `#6B6E75` | `#8B8D93` |
| Accent | `#C2552D` | `#C2552D` |
| Accent text | `#A8452A` | `#E0865C` |
| Accent wash | `#F3E6DF` | `#3A2418` |
| Selected UI row | `#E9E6DF` | `#3D4047` |
| Primary button / text | `#15171A` / `#FFFFFF` | `#ECEAE5` / `#111214` |
| Error / soft fill | `#A8301F` / `#FBEDEA` | `#F2A093` / `#3A1D19` |
| Warning / soft fill | `#8A5A10` / `#FDF7EA` | `#E8C97A` / `#2A2210` |
| Success / soft fill | `#24613A` / `#EAF3EC` | `#7FD1A0` / `#15291D` |
| Information / soft fill | `#1F45AE` / `#EAF0FD` | `#A9C2FF` / `#16223F` |

These values inherit from the Graphite reference. Use semantic names in CSS variables so components do not depend on `bg3`-style numerical names. Avoid duplicating hex values inside JSX, global ReactFlow overrides, and waveform drawing routines.

### Domain colors

Copper indicates application focus and active marks. Keep graph selection green, with a visible outline and handles. Use named port roles and symbols alongside their colors:

| Signal / state | Light | Dark | Additional cue |
| --- | --- | --- | --- |
| Ordinary connection | `#5B5E66` | `#A3A5AB` | Direction and endpoint labels |
| Input | `#1F45AE` | `#A9C2FF` | Input direction/label |
| Output / digital high trace | `#24613A` | `#7FD1A0` | Output direction / high level |
| Clock | `#8A5A10` | `#E8C97A` | Clock glyph and `clk` label |
| Reset | `#A8301F` | `#F2A093` | Reset label and active level |
| Bus | `#7B4BB8` | `#A78BDB` | Width badge / bus values |
| Selected graph object | `#1F9D55` | `#4ADE80` | 2 px outline / endpoint highlight |

A waveform's unknown value uses an `X` label and error-pattern treatment; high impedance uses `Z` and a dashed line. Selection and errors must remain distinguishable when combined. PD preview images retain the renderer's own layer colors; do not apply a CSS tint or theme inversion to an artifact image.

### Component outline update and proposed section palette

User reference (29 November 2026): yellow-on-black electronics diagram. The bright-stroke median sampled from the provided JPEG is approximately `#F3F330`. Use this for resting component outlines in Dark; use `#8A8500` in Light to retain visibility on paper-white surfaces. Apply the same outline to ordinary/custom blocks and FSM state symbols. Text inside individual blocks, including labels and editable values, is black (`#000000`) in Light and white (`#FFFFFF`) in Dark. Pin dots also use black in Light and white in Dark, overriding the earlier colored-port treatment. Keep port role/direction/width labels so identity does not depend on color. Category accents belong to library sections rather than block text. Keep green selection and existing diagnostic indicators distinct. This replaces the neutral resting component border; shell dividers remain neutral.

The user approved the category accents below; they are now applied to block-library section labels, markers, and selected-item accents, including Custom. Use them sparingly for section labels, small category markers, or a subtle header tint; avoid filling whole blocks with saturated color. Keep the common yellow/gold outline across categories.

| Block section | Dark accent | Light accent |
| --- | --- | --- |
| I/O | `#9CCFE7` sky | `#286482` |
| Combinational | `#B8A8E8` lavender | `#665092` |
| Routing | `#8FCBB8` seafoam | `#356B5B` |
| Sequential | `#E5BF86` sand | `#805A25` |
| Arithmetic | `#DD9DAB` dusty rose | `#8C4555` |
| Memory | `#9EBBE8` periwinkle blue | `#45658D` |
| Utility | `#B7C993` sage | `#596D32` |
| Custom | `#C8AAD6` mauve | `#79578A` |

Recommended direction: charcoal surfaces, the shared yellow outline, and these muted accents. Keep warning/error colors reserved for actual findings rather than borrowing the outline yellow as a success or warning claim.

### Type, space, and shape

Adopt Inter for interface text and Ioskeley Mono for code, signal names, numbers, logs, waveform readouts, and keyboard hints. This replaces the earlier JetBrains Mono choice following the user’s decision on 29 November 2026. Bundle fonts locally so the application does not require an external font request. Use 13 px body/controls, 12 px secondary text, 11 px compact metadata, 14 px panel titles, 16 px dialog headings, and 24 px start-screen heading. Code defaults to 13 px with adjustable zoom; line height is 1.5.

Use the unmodified Standard Ioskeley Mono WOFF2 web build, Normal width, with regular (400), medium (500), and bold (700) weights where available. Disable programming ligatures in HDL, logs, and signal readouts so operators retain their literal appearance. Use `"Ioskeley Mono", monospace` as the technical font stack. Preserve the upstream copyright notices and full SIL Open Font License 1.1 alongside bundled assets and in distributed application notices; the font retains its OFL license independently of the application license. Sources: [font project](https://ahatem.github.io/IoskeleyMono/) and [license](https://github.com/ahatem/IoskeleyMono/blob/main/LICENSE).

Use a 4 / 8 / 12 / 16 / 24 px spacing scale. Radii: 4 px keycaps, 6 px rows, 7 px fields, 8 px buttons, 10 px cards, and 12 px dialogs. These larger text and control choices are intentional RTLCopilot adaptations of the denser native Graphite reference.

Use 1 px dividers and no resting card shadows. Floating toolbars, menus, and dialogs may use a `(0, 6)` offset / 20 px blur shadow. Use Lucide outline icons already available in the repository, with 16 px glyphs in 28–32 px controls. Replace emoji action icons with consistent symbols and readable labels. Motion is limited to 120–160 ms state changes; respect reduced motion.

## 5. Screen and component design

### Start and project entry

Show the product name, New Design, Open Project, and recent projects when persistence supplies them. Under those actions, offer two equal paths: “Build on canvas” and “Describe a circuit.” Keep a small template section only for circuits the application actually supports.

Show the active storage mode explicitly: local/offline or signed-in storage. Existing offline mode uses backend local JSON and initializes a synthetic `local_user` identity, satisfying the current save flow's user check without a cloud sign-in. Retain that local save path; this is not a new client filesystem project format. Runtime validation remains part of implementation. Keep sign-in and API-provider setup separate from circuit creation.

### Application bar and workflow actions

Application bar: product/home, editable project name, dirty indicator, command search, Save, theme, and settings/account. Keep implementation ports and Docker internals out of the normal header.

Workspace strip: Design, Verify, Physical Design. These are views over one project, not automatic workflow execution. The active workspace supplies one primary action and a small set of secondary actions:

| Workspace | Primary action | Secondary actions |
| --- | --- | --- |
| Design | Generate RTL | Check Design, Add Block, open Copilot |
| Verify | Run Simulation | Generate Testbench, stimulus settings, verification |
| Physical Design | Run selected stage | Configure, run remaining stages, inspect/download outputs |

When prerequisites are missing, retain the action with a reason, e.g. “Generate RTL first.” Do not show a green completion check just because output text exists. Export lists available current artifacts and labels historical exports with their revision/run identity.

### Left dock: Project, Blocks, Runs

Project lists canvas and generated artifacts. Blocks offers search plus the current categories: I/O, Combinational, Routing, Sequential, Arithmetic, Memory, Utility, and Custom. Clicking a block places it near the current viewport center; drag-and-drop is an optional additional input. Preserve the current simple click-to-add path.

Each block entry has a name, short role, and optional width/configuration hint; avoid large decorative tiles. Custom-block creation opens a dedicated form using the existing flow. Runs lists only persisted records returned by the service; session-only simulation results must be labeled accordingly.

### Canvas and graph objects

Give every node a compact header with instance name, block kind, and width/parameter summary. Inputs are consistently on the left and outputs on the right where the node type permits. Keep handle labels readable; bus width such as `[7:0]` appears beside the port. Clock/reset roles carry explicit glyphs/labels. A selected wire highlights its source and destination.

Move routine width and iteration editors out of resting nodes into Properties. Retain deliberate inline renaming on double click or F2. Remove the permanent floating delete button from every node; offer Delete in the inspector, context menu, and keyboard path. Structural edits use one graph transaction.

The floating canvas toolbar contains Select, Fit, zoom, and snap controls; only expose tools that exist or are implemented in this redesign. Node placement remains block-based; do not borrow PCB routing or schematic drawing commands. Keep hand-written FSM transition labels and custom-block port contracts visible in their relevant inspector sections.

### Right dock: Properties and Copilot

Properties follows selection:

| Selection | Inspector content |
| --- | --- |
| Nothing | Design summary, parameters, validation status |
| Single block | Instance identity, operation, editable parameters, resolved ports |
| Connection | Source/target handles, resolved widths, connection diagnostics |
| FSM state/transition | Existing state or transition attributes appropriate to the object |
| Multiple objects | Count and shared editable fields; mixed values explicitly marked |
| PD stage | Stage configuration, selected run, result metadata |

Validate drafts before commit. Derive port widths and compatibility from `portContract.js` and the backend contract. The inspector must not invent a second width table. Show comparator output widths and multiplication widths as resolved results, not assumptions that all ports equal `DATA_WIDTH`.

Copilot has **Ask** and **Build** modes matching the existing conceptual split. Ask explains the current context and does not mutate it. Build shows generation status, clarification questions, and a proposed graph change summary. Preserve the original request when answering clarification questions, as the current sidebar does.

Proposed Build interaction:

1. Submit the request with an explicit context summary: design name, selected objects, relevant parameters.
2. Show actual request progress. Do not animate invented pipeline-stage completions when the endpoint returns only a final response.
3. Display additions, removals, parameter changes, and compile/IR issues before applying.
4. Offer Apply and Discard; Apply commits one undoable transaction against the revision used to generate the proposal.
5. If the graph changed while the request ran, require regeneration/review against the new state. Never apply a response from another project.
6. Mark compile-failed output as Draft and retain export blocking; do not label a plausible graph as verified RTL.

Review-before-apply and undo are new contracts. Current `AiSidebar.jsx` mutates nodes/edges directly, so this needs a mutation adapter and pending-proposal state. A short-lived in-memory graph undo/redo stack is part of this proposal; persisted history is deferred. Preserve the user's prior graph until a new proposal is applied. Show provider/model and configuration state; never expose a full API key in chat or logs.

### RTL and testbench documents

Open generated files as full center documents, with file name, read-only marker, source revision, freshness, Copy, and Download. Keep generated content read-only in this redesign. Syntax highlighting, line numbers, search, and text selection should work without turning this into a bidirectional HDL editor.

Stimulus is editable in a structured table with time units, input values, expected outputs, and labels. Reset type/level, simulation duration, random seed, and corner-case options have explicit fields. Label randomized tests and preserve the seed in the result context. Changing stimulus makes the testbench stale; it does not make the circuit graph dirty unless project persistence includes those settings.

### Simulation document

Use a shared time axis with a fixed signal-name/value column and horizontally scrollable traces. The signal list supports the existing pin, hide, and reorder actions. Retain cursor, second marker, zoom, bus labels, and timing readouts. Give waveforms the full central document height when selected, rather than stacking them beneath source code.

Show run summary above the trace: completed/failed, simulated duration, source revision, and assertion results when supplied. “Simulation completed” and “all tested expectations passed” are separate claims. A successful simulation is not formal verification or physical sign-off. Compile errors open logs with a source link only when file/line information is actually present.

### Bottom evidence dock

Use Problems, Logs, and Verification tabs. Problems consolidates graph contract/loop findings with source and severity. Call graph checks “Design checks”; reserve “Physical DRC” for the physical-design context. Clicking a graph finding selects and reveals its object when a stable object identifier is available; otherwise show the textual location without pretending cross-probing succeeded.

Logs retain task output and failures; concise summaries precede raw output. Verification shows executed checks, tested expectations, failures, and AI explanations as separate sections. Distinguish evidence from a suggested explanation. Counts derive from current data, and clearing the dock must not clear the circuit.

### Physical Design workspace

Keep the common shell. The left dock changes to run/stage navigation, the center shows Summary, Layout, Reports, and Artifacts, and Properties shows the selected stage configuration. Retain Copilot access for existing PD assistance without obscuring run evidence.

Use the actual stage order from `PDPage.jsx`:

```text
Synthesis → Floorplan → PDN → Placement → CTS → Routing
          → RC Extraction → Timing Analysis → DRC + GDS
```

Each stage has a textual state: Not run, Ready, Running, Completed, Failed, or Stale. A separate check badge reads Not checked, Passed, Warnings, or Failed. A completed tool process and a passed quality check are not the same state. Unset verification thresholds are “Not configured,” never an automatic pass.

Start with a setup summary: source RTL snapshot, top module, clock port/period, Sky130 library/corner, run identity, and tool availability. Show only measured values returned for the selected stage. Area, WNS/TNS, utilization, timing units, and violation counts must carry labels/units and an unavailable state. Offer artifact downloads only after a successful response confirms the artifact exists.

Preserve existing deterministic fix suggestions and AI explanations, but review changes before applying configuration and rerunning. A fix is a proposal, not proof that the violation is gone.

PD session ownership requires deliberate integration: current `pdSession.mjs` starts/stops tools with the page lifecycle. A workbench tab switch must not unmount the owning session or silently stop tools. Keep one session owner mounted for the active PD session; switching document/workspace only changes visibility. Leaving the project/app must offer an explicit disposition if work is active, using existing stop behavior only with its actual semantics. Do not expose “Cancel stage” unless backend process cancellation is implemented and verified. Until then, allow monitoring and explain that navigating views does not cancel computation.

## 7. Revision, task, and persistence contracts

The redesign must replace ambiguous readiness booleans with enough metadata to explain what each output represents. This is proposed application-state work, not an existing backend guarantee.

| Input changed | Derived results affected |
| --- | --- |
| Graph structure, relevant node properties, design parameters | RTL, generated testbench, simulation, dependent PD source snapshot |
| Stimulus/reset/testbench configuration | Testbench, simulation, verification using it |
| PD configuration | That stage and dependent downstream stages within the new configuration context |
| Selection, viewport, dock size, theme | No generated-result invalidation |

Stamp outputs with a project identity and source revision; testbench/result identity also includes stimulus configuration. Treat graph-based checks and simulation-based checks according to their actual inputs. Never silently relabel old artifacts as current: keep them inspectable with a Stale badge and an explicit regenerate action. Historical PD runs remain immutable snapshots; edits create or identify a new run/configuration context rather than rewriting old evidence.

Capture request identity at dispatch. Ignore or quarantine late responses after project switching, superseding requests, or edits that invalidate their inputs. A UI request abort only stops waiting unless the service actually confirms computation was cancelled.

Save status uses Unsaved, Saving, Saved, or Save failed. The current save payload includes graph nodes/edges/parameters. Extend the project payload with a versioned workbench section using the following proposed persistence contract:

| Data | Save / restore behavior |
| --- | --- |
| Project name, graph, design parameters | Saved as today; relevant edits mark the project dirty |
| Stimulus steps and testbench configuration, including random seed | Saved/restored; edits mark the project dirty and invalidate dependent outputs |
| PD configuration and explicit linked run IDs | Saved/restored; configuration/link changes mark the project dirty; links do not embed service artifacts |
| Source revision/fingerprint for the saved graph and linked PD source | Saved as provenance; changing graph/parameters advances revision; never restore a result as current without matching inputs |
| Generated RTL/testbench text, simulation traces, diagnostics, AI chat/proposals | Session-only in this redesign; reopening requires regeneration/rechecks, with a clear empty state |
| PD files and result evidence | Remain owned by the PD service; resolve linked IDs and verify source metadata before display; a missing run is shown as unavailable |
| Theme, dock sizes, last active view | Local UI preferences; do not mark project dirty |
| API keys and account credentials | Excluded from the project payload |

Persist the additional settings under the existing project's `canvas` object, whose request model accepts a dictionary, rather than requiring a new project-file format. Validate and version the extension. Older projects without it load the existing graph plus default stimulus/PD settings; they have no linked runs or restored result claims. Initialize provenance from their loaded graph and stamp subsequent outputs. Keep old metadata unchanged until a successful save. Loading a linked run validates its source fingerprint before any current/stale label; absent provenance means “Source unverified.”

For active requests, allow safe viewing but gate mutations that would compromise their captured inputs or present them as creating a newer revision. Background results alone do not mark the graph dirty; explicitly attaching a PD run does mark project metadata dirty. Preserve project dirty state until the full intended payload has been saved successfully.

## 8. Empty, loading, and failure states

| Situation | Required presentation |
| --- | --- |
| Empty graph | Add Block and Describe Circuit actions in the canvas |
| No generated RTL | Explanation and Generate RTL action; no fake source file |
| RTL generation failed | Failure summary and logs; retain previous output with stale/previous label |
| Missing AI configuration | Configure provider action; manual editing remains available |
| Clarification needed | Questions tied to the original generation request |
| Backend unavailable | Service status and Retry; retain unsaved work |
| Simulator missing | Prerequisite message; keep graph and code accessible |
| PD tools unavailable | Show actual Docker/image/service readiness and an actionable setup error |
| Save failed | Persistent dirty state, reason, Retry; never display Saved |
| Project switch with unsaved changes | Save, Discard changes, Cancel; failed save prevents switch |
| No waveform data | Distinguish not run, no trace returned, and failed simulation |
| Export unavailable | Explain missing/stale artifact; do not create an empty ZIP |

Short notifications may acknowledge successful actions. Errors that require user action stay visible in context and in Logs. Preserve form drafts on recoverable failures. For the first redesign, warn before window/project exit; automatic crash recovery is deferred rather than implied.

## 9. Responsive and accessible interaction

Desktop is the main target. At 1440 px, show both docks comfortably; at 1280 px, collapse the left dock by default when both side docks would leave less than 640 px for the document. At smaller desktop widths, allow one side dock open at a time. At narrow widths/large text scale, use a single document with explicit navigation drawers; do not shrink control text to preserve the diagram layout. Below 1024 px, clearly identify the limited workspace; mobile authoring is outside this redesign.

Use semantic buttons, tabs, tables, labels, and dialogs. Every icon action has an accessible name; fields have persistent labels and unit hints. Use a visible focus ring, keyboard-operated splitter controls, modal focus containment/restoration, and sufficient pointer targets. Target 4.5:1 text contrast and 3:1 meaningful control/state graphics; verify tokens in context rather than treating the palette as proof of compliance.

Proposed shortcuts: Ctrl/Cmd+S Save, Ctrl/Cmd+K command search, Ctrl/Cmd+Z undo, Ctrl/Cmd+Shift+Z redo, Delete selected graph objects, and F2 rename. Suppress graph shortcuts inside text inputs. Check browser/OS conflicts before finalizing bindings; publish only implemented shortcuts in hints. Provide keyboard selection and add-block paths as alternatives to dragging. Full canvas screen-reader equivalence needs a structured node/connection list and explicit accessibility work; do not claim it based solely on semantic shell controls.

## 10. Implementation boundaries and component structure

Retain React 18, ReactFlow 11, Vite, Electron, and the existing service contracts. The design does not require replacing ReactFlow or introducing a docking framework. Build reusable shell components around existing workflow logic and gradually move inline styling to semantic tokens.

Proposed component ownership:

```text
WorkbenchShell
├── ApplicationBar / CommandPalette
├── WorkspaceActions
├── LeftDock: ProjectTree / BlockLibrary / RunList
├── DocumentHost: Canvas / GeneratedCode / Stimulus / Simulation / PD
├── RightDock: SelectionInspector / Copilot
├── EvidenceDock: Problems / Logs / Verification
└── StatusBar

ProjectState        graph, parameters, dirty state, revision identity
ArtifactState       generated files, freshness, testbench, simulation
TaskState           requests, PD session, stage results, captured inputs
WorkbenchState      active views, selection, docks, preferences
```

Use a single command layer for toolbar, palette, context menu, and shortcuts. Read-only views can share document selection and task context. Route graph mutations, including AI Apply, through the same history/invalidation boundary. Avoid moving existing backend orchestration into decorative components or duplicating readiness state in multiple places.

Suggested delivery order, subject to a later implementation plan:

1. Semantic tokens, fonts, shared controls, shell skeleton, and light/dark styles.
2. Canvas workspace, block library, inspector, and consistent graph transactions.
3. Generated documents, stimulus, freshness, and evidence dock.
4. Simulation document and reviewed Copilot proposals.
5. PD workspace integration with session ownership and source/run provenance.
6. Persistence extensions, keyboard/accessibility checks, and visual verification.

This sequence describes dependencies, not approved implementation tasks or a commitment to dates. Keep provider/backend/storage behavior stable until a required change has a defined contract.

## 11. Acceptance scenarios

- Create a design manually without configuring AI; add a FIFO and inspect its actual port widths.
- Change a block parameter; the graph becomes dirty and dependent generated artifacts become stale.
- Generate RTL and open `top.v` at readable size; the view explicitly remains read-only.
- Edit stimulus; the old testbench and simulation remain inspectable as stale results.
- Run simulation; inspect/pin/reorder signals and distinguish process completion from tested assertions.
- Request an AI edit; inspect the change summary, discard it without graph mutation, or apply it as one reversible transaction.
- Switch projects while AI is pending; the response cannot modify the newly selected project.
- Trigger a width mismatch or combinational loop; inspect the finding and reveal the referenced object where identifiers permit.
- Enter PD with a captured RTL source; inspect actual stage/check state and available artifacts.
- Switch from a running PD view to the canvas and back; the session continues under its owner and no false cancellation appears.
- Lose a service or fail a save; preserve work and provide a retry path without a false success badge.
- Use both themes at 1440 × 900 and 1280 × 800, plus enlarged text/interface scaling; no essential action is clipped.
- Operate Save, command search, selection, inspector fields, tabs, and dialogs by keyboard with visible focus.

## 12. Evidence and remaining choices

Local sources inspected for this proposal:

- [App.jsx](../../../frontend/src/App.jsx): graph state, generation/simulation, project save/load, current screen composition.
- [constants.js](../../../frontend/src/constants.js): existing tokens, inline CSS, graph styling.
- [Toolbar.jsx](../../../frontend/src/components/Toolbar.jsx): mixed command/project/pipeline navigation.
- [BottomPanel.jsx](../../../frontend/src/components/BottomPanel.jsx): stimulus, generated text, design checks, verification.
- [AiSidebar.jsx](../../../frontend/src/components/AiSidebar.jsx): Ask/Build paths, clarification handling, immediate mutations.
- [Component categories](../../../frontend/src/componentCategories.js): available block groups.
- [NodeWrapper.jsx](../../../frontend/src/components/shared/NodeWrapper.jsx): inline width/iteration editing and delete control.
- [WaveformViewer.jsx](../../../frontend/src/components/WaveformViewer.jsx): signal operations and trace rendering.
- [PDPage.jsx](../../../frontend/src/PDPage.jsx): actual stage order, setup, checks, assistance, artifacts, lifecycle integration.
- [pdSession.mjs](../../../frontend/src/pdSession.mjs): desktop PD session start/stop ownership.
- [portContract.js](../../../frontend/src/portContract.js): shared width/handle contract client.
- [Graphite reference](../../../design.md): source-linked visual system and workbench inspiration.

Open for design review: default theme preference, the proposed dock layout, and review-before-apply for AI. The author recommends Light by default, the docked workbench, and explicit AI Apply. Builders may choose low-level component filenames, CSS organization, syntax-highlighting implementation, and internal state-library details while preserving these contracts. Persistent undo, multi-project workspaces, full OS-window docking, editable generated HDL, and mobile authoring remain deferred.

No application code has been changed and no runtime behavior has been validated by this document. Approval of this proposal would authorize creation of an implementation plan, not retroactively establish that the proposed features already exist.

### Additional palette candidates — not applied

The approved muted category palette remains active. These alternatives retain the shared yellow outline and are offered for later visual comparison:

| Direction | Canvas | Block fill | Supporting accents |
| --- | --- | --- | --- |
| Olive instrument | `#11130F` | `#1B2017` | Sage `#B7C993`, cream `#E8DFC3`, muted teal `#8FCBB8` |
| Blueprint night | `#10151C` | `#192330` | Ice blue `#9CCFE7`, periwinkle `#9EBBE8`, lavender `#B8A8E8` |
| Warm graphite | `#171412` | `#241E19` | Sand `#E5BF86`, dusty rose `#DD9DAB`, mauve `#C8AAD6` |

Olive instrument is the closest tonal companion to the yellow reference. Blueprint night emphasizes cool technical contrast; warm graphite gives the workspace a softer instrument-panel appearance. These are proposed colors, not verified accessible combinations in every control state.
