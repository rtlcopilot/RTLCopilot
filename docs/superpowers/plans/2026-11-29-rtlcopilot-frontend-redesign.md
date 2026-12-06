# RTLCopilot Frontend Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. Execution is inline in this chat. Pause after every stage for the user's review; do not begin the next stage until they ask to continue. Do not infer approval from elapsed time.

**Goal:** Deliver the Graphite-inspired RTLCopilot workbench as six runnable, reviewable stages while preserving circuit generation, verification, local projects, and physical-design behavior.

**Architecture:** Keep ReactFlow and the existing backend/desktop contracts. Introduce themed shell components around the current workflows, then centralize graph transactions, artifact provenance, and asynchronous task identity before moving workflows into their final document views. Keep the PD session owner mounted across workspace changes.

**Tech Stack:** React 18, ReactFlow 11, Vite, Electron, Lucide, FastAPI; existing Node test runner for pure state/contract tests plus browser interaction and visual checks. No new UI framework, router, docking framework, or state-management package is required.

**Spec:** [RTLCopilot frontend design](../specs/2026-11-29-rtlcopilot-frontend-design.md). [Graphite reference](../../../design.md) supplies reference appearance; the RTLCopilot specification wins when they differ. [Concept images](../../../output/design-mockups/prompts.md) are illustrative and are not electrical/layout test fixtures.

## Global Constraints

- User decision: **Pause for my review after each stage.**
- “Retain React 18, ReactFlow 11, Vite, Electron, and the existing service contracts.”
- “Keep generated content read-only in this redesign.”
- “Phone editing and multiple projects open concurrently are deferred.”
- “Persist the additional settings under the existing project's `canvas` object.”
- “API keys and account credentials” are “Excluded from the project payload.”
- “A completed tool process and a passed quality check are not the same state.”
- “Do not expose ‘Cancel stage’ unless backend process cancellation is implemented and verified.”
- Theme: Graphite Light on a fresh install; remembered choice thereafter. Body text 13 px; code 13 px/1.5 line height; Inter and Ioskeley Mono bundled locally with license notices. Ioskeley Mono replaces the original JetBrains Mono choice; see the spec’s typography section for family, weights, ligature policy, and OFL requirements.
- Final shell: 44 px application bar, 38 px action strip, 34 px document tabs, 26 px status strip; side docks initially 248/304 px, collapsed rail 32 px; visible splitter 1 px with 8 px hit target.
- Use existing width resolution and IR semantics. No parallel frontend width table; no HDL-to-graph synchronization, new PDK, sign-off claim, persistent undo, or speculative backend changes.
- Preserve `design.md`, the architecture review, existing output artifacts, environment files, and unrelated changes. Stage only the files owned by each task.

## Review Focus

1. A save finishes after another edit: only the captured payload was saved; newer edits must remain dirty (Task 7).
2. Undo restores the same graph while a request is pending: late output must not bypass request ordering/project identity checks (Tasks 3–4).
3. A width/operation change removes a port used by an existing edge: preserve the user's graph and show the invalid connection rather than silently rewiring or dropping it (Task 5).
4. React StrictMode, workspace switching, and project switching race with PD startup: stop only the intended session and do not start Docker from rendering a hidden pane (Task 10).
5. Persisted preferences or project extensions are malformed/from a newer version: recover layout defaults safely, preserve work, and do not overwrite unsupported project data (Tasks 1 and 7).

## Baseline and execution protocol

Planning baseline: `develop`, HEAD `945435f`. At planning time the Graphite document, RTLCopilot design specification, architecture review, and `output/` are untracked. Do not assume they are present in a new worktree unless deliberately copied or committed. This plan does not authorize committing unrelated artifacts.

Baseline verification on 29 November 2026: `npm test` passed with local socket access: 57 Node tests passed; 13 Python tests passed and 2 Icarus-dependent tests skipped; frontend production build passed. The sandboxed attempt could not create sockets for four CORS tests; rerunning with the required access resolved those setup errors. Existing Vite CJS deprecation and bundle-size warnings remain. No application source was changed during planning. Repeat the baseline when execution begins if the checkout or environment changes.

Before implementation:

- [ ] Re-read applicable `AGENTS.md`, this plan, and the spec; inspect `git status --short` and current HEAD for drift.
- [ ] Use the worktree skill at execution time. Detect existing isolation first. If an isolated workspace is selected, ensure the approved reference/spec/plan travel with it. Do not create a worktree merely to write this plan.
- [ ] Run `npm test` and record results. Report unrelated baseline failures distinctly; do not reclassify a failing baseline as passing.
- [ ] Use the TDD skill for state/behavior changes. Do not write tautological tests for token literals or require pixel-perfect unit tests for cosmetic edits.
- [ ] Before each commit inspect `git diff --check` and stage only explicit task files. Commit at task boundaries if Git writes are available; a sandbox restriction must be reported, not bypassed.

Test convention introduced in Task 1: files under `frontend/test/*.test.mjs` use `node:test` and `node:assert/strict`, importing framework-independent `.mjs` modules. Add root `test:frontend` = `node --test frontend/test/*.test.mjs` and include it in root `npm test` before the frontend build. Avoid introducing a test framework solely to check styling. Real component integration is checked in the browser with deterministic backend fixtures where appropriate; use the existing app entrypoints rather than mocked screenshots.

At the end of every stage, run its focused checks plus `npm run build`, launch the app using the documented root commands, inspect the working screens, save screenshots and a verification note under `output/frontend-redesign/stage-N/`, and send the user the working result and known limitations. **Stop for their review.** Record their approval or requested changes in the stage ledger below. Images alone do not establish that functionality works.

| Stage | Deliverable | Tasks | Approval |
| --- | --- | --- | --- |
| 1 | Theme and functioning workbench shell | 1–2 | Implemented; user asked to continue to Stage 2 on 2026-12-06 |
| 2 | Reliable graph edits, history, and artifact freshness | 3–4 | Committed (8ca7faf); user asked to continue to Stage 3 |
| 3 | Block library, contextual inspector, and project documents | 5–6 | Implemented (uncommitted); awaiting manual review |
| 4 | Saved verification setup and full simulation workspace | 7–8 | Pending |
| 5 | Reviewable Copilot changes | 9 | Pending |
| 6 | Integrated physical design and final interaction pass | 10–11 | Pending |

Stage 1 verification: [results and screenshots](../../../output/frontend-redesign/stage-1/verification.md). Optional tool coverage and existing runtime limitations are called out there.

Stage 1 intentionally retains existing workflow controls inside the new shell until their replacements are usable. Later stages remove temporary legacy surfaces; do not hide a working action just to make an intermediate screenshot match the concept.

---

## Stage 1 — Theme and shell

Typography follow-up (29 November 2026): Stage 1 originally shipped with JetBrains Mono. The user has since selected Ioskeley Mono; the design and plan now reflect that choice. The runtime font migration now bundles Standard Normal-width Regular/Medium/Bold WOFF2 assets and the upstream OFL notice, replacing JetBrains Mono in CSS, shared tokens, and waveform cursor text. Frontend tests and production build are checked for this follow-up; manual visual review remains part of the Stage 1 checkpoint.

### Task 1: Shared theme and durable UI preferences

**Files:** Create `frontend/src/workbench/theme.css`, `frontend/src/workbench/preferences.mjs`, `frontend/test/preferences.test.mjs`, `frontend/src/workbench/ThemeProvider.jsx`, and `frontend/src/assets/fonts/` with font license notices. Modify `frontend/src/constants.js`, `frontend/src/main.jsx`, and root `package.json`.

**Interfaces:** `readPreferences(storage) -> {theme:'light'|'dark',leftWidth:number,rightWidth:number,bottomHeight:number,leftCollapsed:boolean,rightCollapsed:boolean}`; `writePreferences(storage, preferences) -> {ok:boolean}`; storage supports `getItem/setItem`. `ThemeProvider` exposes `{theme,setTheme}` through `useWorkbenchTheme()`. Preferences use a versioned `rtlcopilot.workbench.v1` key, not provider/auth keys.

- [x] Write `preferences.test.mjs`: no stored settings selects Light and 248/304/192 px; invalid JSON/unknown theme recovers defaults; widths clamp to spec ranges; denied storage writes return `{ok:false}` without throwing.
- [x] Run `node --test frontend/test/preferences.test.mjs`; confirm missing-module/function failure before implementation.
- [x] Implement preference parsing and token CSS, including both palettes, domain roles, font faces, focus, reduced motion, and typography. Resolve fonts from official distributable packages during implementation, copy actual local files and notices, and confirm Node/build compatibility before adding any dependency.
- [x] Migrate the shared `T` consumers safely: several callers append hex alpha (`T.blue + '22'`). Do not replace those values with CSS variable strings while leaving suffix concatenation intact. Introduce explicit wash/hover tokens and update affected call sites; waveform rendering must resolve real color strings before assigning canvas context styles. Remove the remote Google Fonts import once bundled fonts load.
- [x] Add the root test script; run `npm run test:frontend` and `npm run build`. In the browser confirm theme switching and local font loading with network unavailable, including existing nodes/modals; legacy hard-coded surfaces are a tracked migration item, not a false claim of complete theming.
- [x] Commit task files as `feat: add workbench theme and preferences`.

### Task 2: Integrate the shell without removing workflow access

**Files:** Create `frontend/src/workbench/WorkbenchShell.jsx`, `ApplicationBar.jsx`, `WorkspaceActions.jsx`, `DockFrame.jsx`, `StatusBar.jsx`, `StartScreen.jsx`, `commands.mjs`, `CommandPalette.jsx`, `frontend/test/commands.test.mjs`. Modify `frontend/src/App.jsx`, `frontend/src/components/Toolbar.jsx`, and `frontend/src/workbench/theme.css`.

**Interfaces:** `WorkbenchShell({applicationBar,actions,left,document,right,evidence,status,layout,onLayoutChange})`; `DockFrame({title,tabs,activeTab,onTabChange,collapsed,onToggle,children})`; `createCommands({handlers,capabilities}) -> [{id,label,enabled,disabledReason,run}]`; `executeCommand(commands,id) -> Promise<{executed:boolean,reason?:string}>`. Existing App handlers remain the owners of requests in this stage. Workspace IDs are `design|verify|physical`; selecting Physical initially opens the existing PD page explicitly.

- [x] Write command tests: disabled simulation never invokes its handler; missing command returns an explanation; Save and Generate RTL invoke their handlers once. Run the focused test and observe failure.
- [x] Implement the shell and accessible resize/collapse controls using the final shell metrics. New Project/Open and start-screen entry reuse current local/online identity and load/save handlers. Recent projects come from real project records. Keep sign-in/BYOK modals reachable and do not make new network requests merely by rendering a navigation tab.
- [x] Mount the existing canvas/palette, bottom panel, and AI sidebar through the shell; temporarily keep their editing fields and output panels. Move global controls to the header and reuse pipeline actions rather than duplicating request logic. Do not introduce final artifact freshness labels until Task 4 owns them.
- [x] Implement command search and Save/theme shortcuts through the command list. Resolve browser/OS conflicts and avoid firing graph actions from input fields. Add clear disabled reasons, visible focus, and resize keyboard operation.
- [x] Run `npm run test:frontend` and `npm run build`; smoke-test add/connect blocks, generate RTL, local save/load, AI configuration dialog, legacy waveform opening, and explicit PD entry. Verify 1440×900 and 1280×800 light/dark layout and 200% zoom without clipped essential controls. PD behavior remains the existing separate-page behavior until Stage 6.
- [x] Commit as `feat: introduce the RTLCopilot workbench shell`; produce Stage 1 screenshots and review note; pause.

## Stage 2 — Editing and result correctness

### Task 3: Central graph transactions and in-memory undo

**Files:** Create `frontend/src/workbench/graphState.mjs`, `graphSerialization.mjs`, `useGraphController.jsx`, and `frontend/test/graph-state.test.mjs`. Modify `frontend/src/App.jsx`, `frontend/src/utils.js`, `frontend/src/components/AiSidebar.jsx` through an adapter, and `frontend/src/components/shared/EditableLabel.jsx` only where callbacks require adaptation.

**Interfaces:** `serializeGraph({nodes,edges,params}) -> GraphSnapshot`; `createGraphState(snapshot) -> {present,past,future,revision}`; `reduceGraph(state,{type:'commit',snapshot}|{type:'undo'}|{type:'redo'}|{type:'replace',snapshot}) -> state`. `GraphSnapshot` contains only serializable node/edge data and parameters, excluding React callbacks, selection, dimensions, and diagnostic styling. `useGraphController` exposes `{snapshot,revision,commitGraph,undo,redo,replaceProjectGraph}` and rehydrates node callbacks at the view boundary. History is capped at 100 transactions and reset on project load/new project.

- [x] Write tests: adding/deleting/connecting/renaming updates the snapshot once; moving a group commits once at drag end; undo/redo preserves IDs and edge conditions/priorities; a new edit clears redo; selection/measurement changes do not enter history; history remains bounded. Test dragging positions separately from structural source fingerprinting.
- [x] Run `node --test frontend/test/graph-state.test.mjs` and confirm failure, then implement immutable snapshots and the controller.
- [x] Route every mutation through the controller: node/edge add/delete, connect, edge double-click/FSM edits, parameter edits, callbacks created by `hydrateNode`, reset/load, custom-block insertion, and current AI mutation paths. Do not use global undo keystrokes inside text controls. Clear derived canonical IR on semantic graph changes, preserving existing custom-block generation behavior.
- [x] Verify graph tests plus existing port-contract tests (`npm run test:backend`) and frontend build; use real canvas interactions for drag grouping, rename, delete, undo/redo, FSM transitions, and custom ports.
- [ ] Commit as `refactor: centralize graph transactions and undo`. (Pending: not committed; Tasks 3–4 are in one uncommitted working tree.)

### Task 4: Stamp artifacts and guard asynchronous results

**Files:** Create `frontend/src/workbench/artifacts.mjs`, `taskIdentity.mjs`, `useArtifactController.jsx`, `frontend/test/artifacts.test.mjs`, `frontend/test/task-identity.test.mjs`. Modify `frontend/src/App.jsx`, `frontend/src/components/AiSidebar.jsx`, `frontend/src/workbench/StatusBar.jsx`, `WorkspaceActions.jsx`, and relevant export controls in `Toolbar.jsx`.

**Interfaces:** `sourceFingerprint(snapshot) -> string` is a stable canonical serialization of emitted semantics, excluding positions/selection/callbacks; no hash-library dependency. `artifactStatus(artifact,{sourceFingerprint,stimulusFingerprint}) -> 'missing'|'current'|'stale'|'source-unverified'`. `createTaskRegistry() -> {begin(projectSession,kind,inputs),isLatest(ticket,currentContext),invalidateProject()}`. Tickets capture a monotonically increasing request ID, project-session identity, graph revision, and relevant input fingerprints. Undo may restore a fingerprint but does not restore a superseded ticket's authority.

- [x] Write tests asserting semantic edits stale RTL/TB/simulation, stimulus-only edits stale TB/simulation but not RTL, view/theme/position changes keep source artifacts current, and stale artifacts remain inspectable. Test request A resolving after request B, project change during generation, and edit→undo while a request is pending; none may publish an obsolete result as current.
- [x] Run both focused test files; confirm failure, then implement the metadata and request registry. Derive readiness from current artifacts; do not maintain independent booleans that can contradict them.
- [x] Integrate RTL, TB, simulation, verification, and existing AI response acceptance with task tickets. Check HTTP status and payload structure before marking success. Retain prior content on failed requests with previous/stale labels; never lose compile-failed draft behavior. Keep graph-only checks and simulation-based checks stamped by their actual inputs.
- [x] Update status/actions/exports to show Missing/Current/Stale accurately. Normal export requires current valid output; historical export must explicitly select and label the captured version. Never emit an empty ZIP. A UI abort is not process cancellation.
- [x] Run frontend tests/build and browser failure-path checks using delayed fixture responses and an unavailable backend. Save/load remains backward compatible with the original payload until Stage 4; label generated results as session-only.
- [ ] Commit as `feat: track artifact freshness and request provenance`. Stage 2 evidence: [verification](../../../output/frontend-redesign/stage-2/verification.md). Paused for review.

## Stage 3 — Canvas and documents

### Task 5: Searchable block library and contract-driven inspector

**Files:** Create `frontend/src/workbench/BlockLibrary.jsx`, `SelectionInspector.jsx`, `inspectorFields.mjs`, `frontend/test/inspector-fields.test.mjs`. Modify `frontend/src/components/ComponentPalette.jsx`, `frontend/src/components/shared/NodeWrapper.jsx`, `frontend/src/components/shared/EditableLabel.jsx`, `frontend/src/components/nodes/index.jsx`, `frontend/src/components/nodes/CustomBlockNode.jsx`, `frontend/src/components/edges/FsmEdge.jsx`, `frontend/src/App.jsx`, and workbench styles. Read `frontend/src/portContract.js` and `componentCategories.js`; keep their domain ownership.

**Interfaces:** `getInspectorFields(selection,snapshot,contract) -> FieldDescriptor[]`; `validateInspectorEdit({selection,fieldId,draft,snapshot,contract}) -> {ok:boolean,value?:unknown,error?:string}`; `SelectionInspector({selection,snapshot,contract,onCommit,onReveal})`. Draft inputs stay local until valid commit; `onCommit(nextSnapshot)` uses Task 3. A field descriptor includes stable key, label, type, draft value, mixed/read-only state, and allowed values where bounded.

- [x] Write tests for comparator 1-bit output versus operand width, multiplication output width, parameterized bus fields, custom ports, invalid numeric/parameter drafts, and mixed-value selection. Assert an edit removing a port does not silently delete its edge: the edge remains and validation identifies the invalid handle.
- [x] Run the focused test and observe failure. Implement fields for all currently rendered node families, including FIFO depth/thresholds, counter/FSM, CORDIC iterations where supported, custom-block metadata and edge condition/priority. Enumerate fields from actual node data/handlers; do not infer them from mockup text. Use the existing contract for resolved port widths.
- [x] Add live block search using the existing categories; click-to-add uses viewport coordinates (ReactFlow conversion), not page pixel coordinates. Keep custom-block create/delete flows accessible.
- [x] Render compact node summaries, green selection, explicit port roles/widths, and a single inspector delete action. Remove inline editors only when equivalent inspector controls work. Preserve FSM state circles/edges where their shape carries meaning.
- [x] Run frontend tests, backend contract tests, and build; visually test ordinary/FSM/custom blocks, long names, dark/light themes, invalid drafts, keyboard rename/delete, and input-focused shortcut suppression.
- [ ] Commit as `feat: add block library and contextual properties`. (Pending.)

### Task 6: Center documents and consolidated evidence

**Files:** Create `frontend/src/workbench/documents.mjs`, `DocumentHost.jsx`, `ProjectTree.jsx`, `GeneratedCodeDocument.jsx`, `ProjectSettingsDocument.jsx`, `EvidenceDock.jsx`, `frontend/test/documents.test.mjs`. Modify `frontend/src/App.jsx`, `frontend/src/components/BottomPanel.jsx`, command registry, and shell styles.

**Interfaces:** `openDocument(state,{id,kind,resourceId?,title}) -> state`; `closeDocument(state,id) -> state`, where kinds are `canvas|rtl|testbench|stimulus|simulation|pd|settings`. `GeneratedCodeDocument({fileName,content,status,provenance,onCopy,onDownload})`; evidence records use `{id,severity,sourceKind,message,objectId?,file?,line?,provenance}`. Reopening an ID focuses its existing tab rather than duplicating state.

- [x] Write document tests: repeated opens do not duplicate, closing active tab chooses a remaining tab/canvas, missing artifacts produce an empty state, project replacement clears previous-project documents, and text-only diagnostics have no invented cross-probe target.
- [x] Run focused tests and observe failure; implement tree/tabs plus read-only code view with line numbers, text search, copy/download, and current/stale markers. Use a text-safe renderer; never inject generated HDL as HTML. Native selection and horizontal scrolling must remain usable. A small highlighter is optional only if its license and compatibility are established; avoid adding an editor platform.
- [x] Move global parameters into Project Settings; retain per-selection summary in Properties. Extract RTL/TB, stimulus, verification sections from `BottomPanel.jsx` into reusable bodies before deleting legacy wrappers. Mount interim stimulus/simulation bodies with working controls until Stage 4 upgrades them.
- [x] Consolidate Problems/Logs/Verification in the evidence dock. Normalize graph DRC copy to Design checks, keep Physical DRC distinct, and attach object identifiers at the diagnostic producer where known. Show check-not-run/running/clean/stale separately. No fake counts or service-wide runs labeled project-specific.
- [x] Run frontend tests/build and browser checks: file tree selection, long source, safe rendering of HDL strings, code read-only, warning reveal, parameter edits, empty states, and restored canvas viewport after tab switching.
- [ ] Commit as `feat: add artifact documents and evidence navigation`. (Pending.); capture Stage 3 evidence; pause.

Stage 3 evidence: [verification](../../../output/frontend-redesign/stage-3/verification.md). Paused for review.

## Stage 4 — Verification and saved project context

### Task 7: Versioned workbench persistence and reliable save transitions

**Files:** Create `frontend/src/workbench/projectPersistence.mjs`, `frontend/test/project-persistence.test.mjs`. Modify `frontend/src/App.jsx`, Project Settings and save/status controls. Read `backend/models.py` and project endpoints in `backend/api.py`; change backend/schema only if actual validation rejects the documented dictionary extension.

**Interfaces:** `serializeProject({graph,stimulus,pdConfig,pdLinks,provenance}) -> canvas`; `deserializeProject(canvas) -> {graph,workbench,readOnly,warning?}`; `saveCapturedProject({capture,transport,currentRevision}) -> {ok,savedRevision,error?}`. `canvas.workbench = {schemaVersion:1,stimulus:{steps,config},pd:{config,links},provenance:{sourceFingerprint}}`. Links are `{runId,sourceFingerprint?}`. Reuse existing exact `tbConfig` keys and validate shapes/defaults. Exclude generated content, traces, chat, proposals, functions, credentials, and transient history. Retain existing graph positions and node/edge serialization.

- [ ] Write tests for old payload load with defaults; v1 round trip; exclusion of credentials/results; invalid recognized fields; future schema version entering read-only/Save Copy flow without overwriting original; malformed extension retaining recoverable graph plus warning. Name/stimulus/PD metadata edits mark dirty; UI preferences do not.
- [ ] Add deferred-response tests: a failed/non-OK save stays dirty; editing during save stays dirty after success; load/project switch cannot clear newer work; a rejected save blocks Save-and-switch. Include empty graph settings save if backend supports it rather than preserving the current frontend's unnecessary nonempty restriction.
- [ ] Run focused tests and observe failure; implement versioned serialization, captured-save handling, and Save/Discard/Cancel transition dialogs. Maintain `local_user` offline behavior, existing auth headers, and online access errors. Never clear dirty based on a toast alone.
- [ ] Exercise save/reopen using an isolated local test database/config, not the user's live project records; validate real API round trip and simulate 403/404/network/save rejection. Reopened outputs are Missing until regenerated, and linked PD runs with absent metadata are Source unverified.
- [ ] Run frontend tests/build and relevant API tests if backend was changed; commit as `feat: persist verification settings and save provenance`.

### Task 8: Full simulation/stimulus document

**Files:** Create `frontend/src/workbench/StimulusDocument.jsx`, `SimulationDocument.jsx`, `simulationView.mjs`, `frontend/test/simulation-view.test.mjs`. Modify `frontend/src/components/WaveformViewer.jsx`, `frontend/src/components/BottomPanel.jsx`, App request integration, and theme CSS.

**Interfaces:** `normalizeSimulation(result,provenance) -> {status,durationNs?,signals,assertions?,logs,provenance}`; `traceState(value,width) -> 'known'|'unknown'|'high-impedance'`; `SimulationDocument({artifact,stimulus,onStimulusChange,onGenerateTestbench,onRun})`. Preserve existing signal order/hide/pin, two cursor markers, and zoom behavior.

- [ ] Write tests for missing/empty trace versus failed compile, bus hex values, X/Z differentiation, signal reorder without loss of hidden signals, and simulation-completed status without asserting unreported expectations passed. Ensure derived duration/time units come from data/config, not screenshot fixtures.
- [ ] Run focused tests and observe failure; extract stimulus controls with reset polarity/type, duration, random seed and expected values. Persist drafts only on valid commit, mark dependent results stale through Task 4, and retain backend key mapping in App/controller.
- [ ] Rehouse waveform canvas as a full center document with scroll-aligned signal/value column and axis, high-DPI resizing, cursor delta and zoom controls. Resolve palette on redraw; hidden-tab resize/theme changes cannot yield a blank or misaligned canvas. Keep previous results visible after a failed newer run with explicit provenance.
- [ ] Run meaningful Icarus-backed simulation if available; otherwise report that limitation and use deterministic response fixtures for UI states. Check success, compile failure, no trace, empty signal selection, bus X/Z, long names, pin/hide/reorder, theme toggle, and two-cursor delta.
- [ ] Run frontend tests/build; commit as `feat: add full simulation and stimulus workspace`; produce Stage 4 evidence; pause.

## Stage 5 — Copilot review

### Task 9: Stage AI proposals before graph mutation

**Files:** Create `frontend/src/workbench/copilotProposal.mjs`, `CopilotPanel.jsx`, `ProposalReview.jsx`, `frontend/test/copilot-proposal.test.mjs`. Modify `frontend/src/components/AiSidebar.jsx`, App/controller adapters, right dock, and command registry. Preserve `backend/api.py` AI contracts unless a demonstrated missing response field requires a separately described change.

**Interfaces:** `normalizeProposal(response,baseSnapshot,ticket) -> {kind:'replace'|'patch'|'clarification'|'failure',nextSnapshot?,summary,issues,compileFailed,canonicalIR?,verilogFiles?,ticket}`; `applyProposal(proposal,currentContext) -> {ok,nextSnapshot?,reason?}`. Ask responses remain text only. Build proposals remain in memory until Apply, compare against ticket/session/revision, then use one Task 3 graph commit. Generated code supplied by AI is stamped only if accepted and compatible; subsequent manual edits invalidate canonical IR as before.

- [ ] Write tests for full initial graph, follow-up add/update/remove patch, removal of incident edges, duplicate/missing IDs, missing handles, compile-failed draft, clarification preserving original prompt, discard leaving graph unchanged, and late response/project switch rejection.
- [ ] Test Apply→Undo as one transaction, stale proposal rejection after a semantic edit, and Ask never mutating the graph. Run focused tests and confirm failure before implementation.
- [ ] Implement the review panel: counts and per-object change details, issues, Apply/Discard, provider/model configuration status, and honest request progress. Disable Apply for invalid proposal shape; allow compile-failed draft application only with its explicit Draft state and export disabled. Do not claim atomic backend rollback or cancellation.
- [ ] Move existing chat and generation error behavior into the panel without changing provider-header semantics or putting keys in logs/project state. Remove immediate mutation paths after all callers use normalization/review.
- [ ] Run frontend tests/build and browser fixtures for clarification, patch, failed generation, discard/apply/undo, pending project switch, and configuration failure. A paid external model call is not needed to validate UI transaction safety; disclose if a real provider path was not exercised.
- [ ] Commit as `feat: review Copilot changes before applying`; produce Stage 5 evidence; pause.

## Stage 6 — Physical design and completion

### Task 10: Embed physical design with stable session ownership

**Files:** Create `frontend/src/workbench/pdRunContext.mjs`, `PDWorkspace.jsx`, `frontend/test/pd-run-context.test.mjs`. Modify `frontend/src/PDPage.jsx`, `frontend/src/pdSession.mjs`, `frontend/src/App.jsx`, `frontend/electron/preload.js` only if an already-authorized lifecycle signal needs bridging, and `scripts/test/pd-session.test.js`.

**Interfaces:** `createPDRunContext({projectSession,sourceArtifact,config,runId}) -> {projectSession,sourceFingerprint,rtlFiles,config,runId}`; `canAttachRun(context,metadata) -> {status:'matched'|'stale'|'source-unverified',reason?}`. `PDWorkspace({active,runContext,onAttachRun,onExitRequest})` keeps the owning flow mounted after explicit PD activation; hidden state must not poll/start services on initial app render. Existing `createDesktopPDSession` remains the runtime adapter. Project/app exit uses explicit active-task disposition; backend stop semantics must be observed before wording an action “cancel.”

- [ ] Write tests for current/historical/missing-provenance run attach, captured source surviving graph edits, and stage process state distinct from check state. Extend PD-session tests for workspace hide/show without stop/start, StrictMode stale startup cleanup, project replacement after start, and no hidden initial startup. Use stubbed runtime APIs for unit tests.
- [ ] Run new/existing session tests and confirm new cases fail. Extract lifecycle ownership from navigation into the explicit session boundary; preserve browser mode with external services and Electron runtime differences.
- [ ] Refactor PDPage presentation incrementally: existing stage/config/fix dialogs become bodies within the shared shell. Keep actual nine-stage order and actual API requests, threshold/config semantics, existing assistance, and artifact responses. Do not rewrite its tool orchestration as a styling task. Persist user-selected config/links through Task 7; tool output updates do not mark graph dirty.
- [ ] Keep run evidence immutable in the UI: configuration changes identify a new run context, and rerunning an earlier stage marks dependent results stale. Inspect actual server run-mutation behavior; if the service only mutates a run in place, allocate a new run and rerun prerequisites using existing endpoints before claiming historical immutability. If that is unsupported, surface the concrete API gap and pause rather than fabricate an immutable history.
- [ ] Run frontend/session/backend tests and build. Browser-check fixture stages, missing Docker, failed startup, logs, check-unset, missing artifact, and source-mismatch cases. If local PD tools are available, use a small disposable run to verify switching Canvas→PD does not interrupt work, inspect metadata and artifact access, and explicitly end the session. Never stop unrelated containers or port owners.
- [ ] Commit as `feat: integrate physical design into the workbench`.

### Task 11: Final access, visual, and regression pass

**Files:** Modify the workbench components/styles touched above as needed, `frontend/src/components/Modals.jsx`, `frontend/src/components/CustomBlockModal.jsx`, `README.md`, and create `docs/frontend-redesign-verification.md` plus per-stage evidence. Remove obsolete legacy styles/components only after confirming no remaining imports/callers.

**Interfaces:** No new domain interfaces. One command registry drives all duplicated action entry points; all project mutations, result publication, and saves use prior task contracts.

- [ ] Run complete `npm test`; fix only change-related failures and document pre-existing or tool-availability limitations accurately. Do not add redundant tests for static copy or color constants.
- [ ] Check all spec acceptance scenarios in the real browser app: blank project, manual blocks, FSM/custom blocks, widths, code generation, stale artifacts, stimulus/save/reopen, simulation, AI review, late responses, and PD source/session transitions. Use isolated local fixtures/data for destructive save/delete scenarios.
- [ ] Check theme/keyboard/contrast in header, inspector, tables, command search, sign-in/BYOK, custom blocks, save guards, PD configuration/fix dialogs, and empty/error views. Verify zoom/text scaling, splitters, focus containment/restoration, reduced motion, and no graph shortcuts while typing. Record manual accessibility coverage and remaining canvas limitations.
- [ ] Verify 1440×900 and 1280×800 in both themes, 200% scaling/narrow viewport, long names, large code, many signals and graph nodes. No essential clipped actions or unsolicited mobile-editing claims. Check locally bundled font use with external network unavailable.
- [ ] Smoke Electron lifecycle and browser mode using canonical root commands. Recheck no secrets in screenshots, logs, prompts, or serialized fixtures. Document external-model, optional simulation, and real-PD coverage separately from stubbed behavior.
- [ ] Update README with navigation/storage/freshness behavior and the verification note with exact commands/results/screenshots. Ensure every temporary legacy control has a working replacement before removal.
- [ ] Commit as `feat: finish workbench accessibility and interaction polish`; deliver Stage 6 for user review and stop. Integration/merge is a later explicit decision.

## Plan self-review

- Spec coverage: shell/themes/start/actions (Stage 1); graph history and freshness/task identity (Stage 2); block/inspector/documents/evidence/settings (Stage 3); persistence/stimulus/simulation (Stage 4); reviewed AI changes (Stage 5); PD/lifecycle/final keyboard/accessibility/failures (Stage 6).
- Contract consistency: one graph snapshot serializer, one command list, one artifact/task registry, one versioned project extension, one owning PD session. Later tasks consume these interfaces rather than introducing competing booleans or save formats.
- Risk tests: all five Review Focus items are assigned explicitly. Real backend/model/tool limitations must be named in review notes; fixture tests do not prove a tool ran.
- Dependencies: tasks are sequential; no parallel implementation is required. Do not spawn agents unless subsequently authorized or a required review skill explicitly directs it.
- Author choices requiring review: six stage boundaries, 100-entry in-memory undo limit, built-in Node state tests plus browser checks, version-1 persistence extension, and temporary legacy controls until each replacement works. These fill implementation details rather than change the approved product scope.
