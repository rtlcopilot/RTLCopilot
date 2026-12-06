# RTLCopilot Repository Guide and Architecture Review

> Repository snapshot reviewed: `3e43be6` (`main`), 18 November 2026  
> Scope: application purpose, code structure, runtime architecture, data flow,
> contracts, operational model, extensibility, risks, and verification status.

## 1. Executive summary

RTLCopilot is a desktop-oriented, visual RTL design environment. A user can draw
a digital circuit as connected blocks or describe a circuit in natural language,
generate deterministic Verilog from the resulting graph, simulate it with Icarus
Verilog, and optionally take the design through a Sky130 physical-design flow to
GDS.

The product is best understood as **three cooperating applications**:

1. **Design client** — React + ReactFlow, normally hosted in Electron. It owns the
   canvas, local interaction state, design-rule feedback, generated-code views,
   waveform UI, and the physical-design control surface.
2. **RTL service** — a local FastAPI process on port 8080. It owns AI orchestration,
   project/custom-block persistence, canonical structural checks, deterministic
   Verilog/testbench generation, simulation, and AI-assisted verification.
3. **Physical-design service** — a separate FastAPI process inside a large Docker
   image on port 7070. It runs Yosys, OpenROAD, OpenSTA and KLayout against a pinned
   Sky130 PDK and stores every run in a dedicated work directory.

The strongest architectural decision is that **LLMs do not directly emit the
final production Verilog in the main hierarchical path**. AI proposes a constrained
decomposition, wiring, connectivity description, and FSM semantics; Python then
maps those results into a controlled intermediate representation (IR), checks it,
and passes it to deterministic emitters. Known circuits skip AI decomposition
entirely.

The biggest architectural weaknesses are operational rather than conceptual:
the privileged PD service has unsafe path handling and no authentication; the
desktop launcher contains Windows-only paths despite advertising multi-platform
builds; generation state and several output files are process-global; and the two
largest UI modules and both service entry points have become very large.

## 2. What problem the system solves

Traditional ASIC/FPGA workflows require users to move between HDL editors,
simulators, waveform tools, synthesis tools, physical-design scripts, logs, and
layout viewers. RTLCopilot tries to provide one understandable progression:

```mermaid
flowchart LR
    A[Describe or draw a circuit] --> B[Validate the graph]
    B --> C[Generate Verilog]
    C --> D[Generate a testbench]
    D --> E[Compile and simulate]
    E --> F[Inspect waveforms and verification]
    F --> G[Synthesize]
    G --> H[Floorplan, place, CTS, route]
    H --> I[Timing, DRC, LVS, GDS]
```

The intended users are learners, RTL designers, and contributors who want a
graphical front end over open-source EDA tooling. It is not currently a sign-off
system: RTL Brain is explicitly experimental, known limitations remain, and the
physical-design flow is pinned to one PDK family.

## 3. System context

```mermaid
flowchart TB
    User([Designer])

    subgraph Desktop[Desktop application]
        Renderer[React / ReactFlow renderer]
        Main[Electron main process]
    end

    subgraph Host[Host-side services]
        RTL[FastAPI RTL service<br/>localhost:8080]
        LocalDB[(local_db.json<br/>offline mode)]
        Supabase[(Supabase Auth + Postgres<br/>online mode)]
        LLM[OpenAI-compatible provider<br/>BYOK]
        IV[Icarus Verilog<br/>iverilog + vvp]
    end

    subgraph Container[PD Docker container]
        PD[FastAPI PD service<br/>port 7070]
        EDA[Yosys + OpenROAD + OpenSTA + KLayout]
        PDK[Sky130 PDK]
        Work[(pdtools/work/run_id)]
    end

    User --> Renderer
    Renderer <-->|HTTP JSON| RTL
    Renderer <-->|HTTP + streamed text| PD
    Renderer <-->|restricted IPC| Main
    Main -->|starts/stops| RTL
    Main -->|Docker CLI| PD
    RTL --> LocalDB
    RTL --> Supabase
    RTL --> LLM
    RTL --> IV
    PD --> EDA
    EDA --> PDK
    PD --> Work
```

### Trust boundaries

- The renderer is untrusted relative to Electron's main process. Context
  isolation and disabled Node integration are correctly enabled.
- The RTL service accepts browser-originated requests and user-supplied Verilog,
  prompts, canvas IR, API keys, and auth tokens.
- The PD service is much more privileged than a normal web API: it creates files,
  launches EDA subprocesses, and exposes generated artifacts from a bind mount.
- External LLM providers receive prompts and, for some assistance modes, excerpts
  of Verilog and logs. The user's provider key is supplied in request headers.
- Supabase's service-role key remains backend-only. The browser gets only the anon
  key and sends user access tokens to the RTL service.

## 4. Repository map

```text
rtlcopilot/
├── frontend/                 React renderer and Electron shell
│   ├── src/App.jsx           Main canvas/application state and RTL workflow
│   ├── src/PDPage.jsx        Entire physical-design UI and run orchestration
│   ├── src/portContract.js   Browser copy of backend width-resolution semantics
│   ├── src/components/       Toolbar, palette, panels, modals and node renderers
│   └── electron/             Backend/Docker lifecycle and safe renderer bridge
├── backend/                  Main localhost FastAPI service
│   ├── api.py                HTTP routes and application-level orchestration
│   ├── rtl_brain.py          Unknown-circuit AI decomposition pipeline
│   ├── hierarchical_v2.py    Hierarchy-to-canvas/Verilog assembly pipeline
│   ├── known_circuits.py     Curated deterministic circuit descriptions
│   ├── block_mapper.py       Closed vocabulary to primitive mapping
│   ├── port_contract.py      Canonical handle and bit-width rules
│   ├── ir_checks.py          Structural/semantic canvas IR checks
│   ├── net_ir.py             Net-level representation and validation
│   ├── semantic_library.py   Deterministic verification stimuli and models
│   ├── cosim.py              Structural/reference co-simulation
│   ├── rtl_codegen/          Deterministic Verilog and testbench emitters
│   └── tests/                Contract and CORDIC tests
├── pdtools/                  Containerized RTL-to-GDS service
│   ├── api.py                Stage endpoints and EDA script construction
│   ├── pd_verification.py    Metrics, checks and deterministic fixes
│   ├── verification_policy.json
│   ├── export_preview.py     DEF/GDS layout rasterization through KLayout
│   ├── Dockerfile
│   └── docker-compose.yml
├── schema.sql                Supabase tables and row-level security policies
├── README.md                 Product/setup documentation
├── CONTRIBUTING.md           Contributor entry points
└── KNOWN_ISSUES.md           Explicit RTL Brain limitations
```

The repository contains roughly 36,000 lines including the npm lockfile. The
largest authored modules are `PDPage.jsx` (~3,253 lines), `backend/api.py`
(~2,606), `pdtools/api.py` (~1,998), `rtl_brain.py` (~1,867),
`known_circuits.py` (~1,818), and `hierarchical_v2.py` (~1,315). These sizes are
important because they show where ownership and test seams are weakest.

## 5. Runtime topology and lifecycle

### Development mode

The `frontend` package's `npm run dev` starts Vite and Electron. Electron then:

1. searches for a Python executable;
2. starts Uvicorn for `backend/api.py` on `127.0.0.1:8080`;
3. waits for the backend;
4. opens the Vite renderer at `localhost:5173`;
5. starts the PD Docker container only when the PD page requests it; and
6. stops the backend/container when the app exits or the PD page unmounts.

The browser-only frontend can also be used, but it assumes independently running
services at ports 8080 and 7070.

### Packaged mode

Electron Builder packages the compiled renderer, Electron files, and the Python
backend source. It does **not** package a complete Python runtime/dependency
environment in the current manifest, although `main.js` looks for a bundled
`python/python.exe` before falling back to system Python. This means a packaged
app still depends on a usable Python installation unless another release step
adds that runtime.

The PD image is pulled as `rtlcopilot/pd-tools` and contains OpenROAD Flow
Scripts plus the pinned Sky130 PDK. The image is intentionally large.

## 6. Frontend architecture

### 6.1 Application shell and state ownership

`frontend/src/App.jsx` is the central coordinator. It owns:

- ReactFlow nodes and edges;
- selected palette item and node editing callbacks;
- canonical IR and generated Verilog files;
- testbench configuration and simulation results;
- DRC and AI-verification state;
- authentication, BYOK settings and projects;
- custom blocks, onboarding and feedback; and
- navigation between the canvas and PD page.

The component hierarchy is conceptually:

```mermaid
flowchart TB
    App[App.jsx<br/>state + orchestration]
    App --> Toolbar
    App --> Palette[ComponentPalette]
    App --> Canvas[ReactFlow canvas]
    App --> AI[AiSidebar]
    App --> Bottom[BottomPanel]
    App --> Wave[WaveformViewer]
    App --> Modals[Auth / BYOK / feedback / custom block modals]
    App --> PD[PDPage]
    Canvas --> Nodes[Node renderers]
    Canvas --> FSMEdge[Editable FSM edge]
```

`hydrateNode()` reattaches non-serializable React callbacks after a project or
AI-generated graph is loaded. `stripNodeForSave()` performs the reverse operation
before persistence.

### 6.2 Canvas model

A canvas design is primarily:

- `nodes[]`: ReactFlow nodes with `id`, `type`, `position`, and block-specific
  values under `data`;
- `edges[]`: source/target node IDs plus source/target handle names; and
- `params[]`: top-level parameters such as `DATA_WIDTH`.

FSM transitions are normal ReactFlow edges with `type: "fsm"` and a condition in
`edge.data.condition`. Primitive blocks use explicit handles such as `in0`, `q`,
`wr_en`, `tc`, or `result`.

### 6.3 Client-side DRC

The browser loads `GET /handle_contract` once, then uses the downloaded symbolic
contract to check:

- multiple drivers on one input handle;
- unknown handles;
- source/destination width mismatches;
- required but unconnected inputs;
- illegal splitter ranges; and
- combinational loops.

This is a fast feedback layer, not the only validation layer. The backend repeats
important checks before emission.

### 6.4 Canvas-to-IR compilation

`compileIR()` converts UI objects into a transport representation:

```mermaid
flowchart LR
    N[ReactFlow nodes] --> C[compileIR]
    E[ReactFlow edges] --> C
    P[parameters] --> C
    C --> IR[Canonical request IR<br/>nodes + edges + ports + parameters]
    IR --> API[/generate_verilog]
    API --> Files[top.v + submodules]
```

When AI generation returns a canonical IR, the client can reuse it. Any canvas
edit clears that cached IR so subsequent generation compiles from live state and
cannot silently emit stale RTL.

### 6.5 Lightweight canvas evaluation

The renderer has a simple JavaScript evaluator for immediate block values and a
manual clock-tick model for several sequential primitives. It is useful as UI
feedback but is not the authoritative simulator. It uses JavaScript bitwise
operators, so its practical arithmetic domain is 32-bit signed integer behavior;
authoritative results come from `iverilog`/`vvp`.

### 6.6 Physical-design UI

`PDPage.jsx` is effectively a second application inside the renderer. It owns:

- the nine-stage flow configuration and status;
- stage log streaming and artifact downloads;
- Docker readiness through Electron IPC;
- persistent run session state in `localStorage`;
- verification checks and editable deterministic fixes;
- AI explanations/chat over PD logs;
- timing-corner analysis; and
- layout preview, zoom and pan.

It calls the PD service directly, while AI explanations go through the main RTL
service. This separation keeps EDA execution deterministic and lets AI remain an
explanation layer.

## 7. RTL backend architecture

### 7.1 HTTP surface

`backend/api.py` exposes these functional groups:

| Group | Routes | Responsibility |
|---|---|---|
| Generation | `/ai_assist`, `/ai_assist_followup`, `/generate_verilog` | Prompt routing, graph generation and deterministic RTL emission |
| Test and simulation | `/generate_testbench`, `/simulate` | Deterministic testbench generation and Icarus execution |
| Verification | `/ai_verify`, `/ai_auto_verify` | Test-plan generation, simulation analysis and constrained repairs |
| General AI | `/ai_chat` | Explanatory canvas assistant |
| PD AI | `/pd_assist`, `/pd_timing_fix`, `/pd_chat` | Explain logs/checks and propose constrained PD guidance |
| Projects | `/projects`, `/projects/{id}`, `/projects/{id}/load` | Online/offline project CRUD |
| Custom blocks | `/generate_custom_block`, `/custom_blocks...` | Generate and persist reusable blocks |
| Contract | `/handle_contract` | Publish canonical port/width semantics to the renderer |
| Feedback | `/feedback` | Store product feedback |

Middleware limits request bodies to 2 MB, configures CORS for local development
and configured origins, adds basic security headers, and rate-limits AI and CRUD
routes selectively.

### 7.2 Prompt routing

Every `/ai_assist` request is classified into one of three routes:

```mermaid
flowchart TD
    P[User prompt] --> K{Matches curated<br/>known circuit?}
    K -- yes --> Known[Load fixed hierarchy]
    K -- no --> X{Complex keywords<br/>or more than 10 words?}
    X -- no --> Simple[Single-call constrained<br/>node/edge JSON generation]
    X -- yes --> Brain[RTL Brain multi-stage pipeline]
    Known --> V2[V2 deterministic assembler]
    Brain --> V2
    Simple --> Canvas[Sanitize and validate<br/>canvas graph]
    V2 --> Canvas
```

Known-circuit matching is keyword-based and currently covers 15 curated
hierarchies, including UART TX/RX, SPI master, PWM, debounce, clock divider, CRC,
MAC, AXI-Lite slave, round-robin arbiter, CORDIC, DMA controller, and ALU-related
designs.

### 7.3 RTL Brain for unknown complex circuits

```mermaid
sequenceDiagram
    participant U as User prompt
    participant S0 as Stage 0 LLM
    participant M as Python mapper
    participant S1 as Stage 1 LLM
    participant A as Python assembler
    participant S2 as Stage 2 LLM
    participant S3 as Stage 3 LLM
    participant V as V2 emitter
    participant I as iverilog / co-sim

    U->>S0: Decompose using closed vocabulary
    S0-->>M: Generic concepts and FSM outline
    M->>M: Map concepts to supported primitives and handles
    M->>S1: Allowed blocks, ports, widths and original intent
    S1-->>A: Wiring, parameters and top-level I/O
    A->>A: Normalize, autowire and structurally validate
    A->>S2: Assembled hierarchy
    S2-->>A: signal_list and output_logic
    A->>S3: Each FSM + locked signal/control names
    S3-->>A: Transition and Moore-output tables
    A->>V: Complete hierarchy
    V->>V: Build nodes/edges, check IR, emit Verilog
    V->>I: Compile and optionally compare behavior
    I-->>U: Ready design, draft with diagnostics, or explicit failure
```

Important invariants:

- Stage 0 may choose only concepts in the generic vocabulary.
- `block_mapper.py` maps concepts onto supported primitive patterns.
- The port contract, not the LLM, owns handle spelling and bit widths.
- Validation failures are fed back to the stage that owns the mistake.
- Non-compiling output is returned only as a clearly labelled draft with RTL
  export disabled.
- Stage V can generate a behavioral reference and co-simulate it against the
  structural design. A mismatch withholds the ready signal for human review.

### 7.4 Known circuits and V2 assembly

`known_circuits.py` stores curated hierarchy dictionaries and FSM tables. The V2
pipeline performs these logical passes:

1. create top-level input/output nodes;
2. create one canvas node per non-FSM sub-circuit;
3. expand each FSM into state nodes and transition edges;
4. materialize derived/combination signals;
5. create state-dependent output logic;
6. connect imports/exports across hierarchy boundaries;
7. annotate and validate the IR; and
8. emit and compile deterministic Verilog.

The same assembler is reused for AI-generated hierarchies, which is the key seam
between probabilistic intent interpretation and deterministic implementation.

### 7.5 The port contract

`backend/port_contract.py` is the canonical specification for each
`(pattern, handle, direction)` tuple. It models symbolic widths:

| Symbol | Meaning |
|---|---|
| `ONE` | one control bit |
| `DATA` | block data width |
| `ADDR` | address width |
| `ACC` | accumulator width |
| `CLOG2_DATA` | `ceil(log2(DATA))` |
| `TWICE_DATA` | twice the data width, e.g. multiply output |
| `SERIAL` | one serial bit |
| `FREE` | intentionally unconstrained |

It also owns aliases (`enable` → `en`, `load_value` → `load_val`), predicate
output narrowing, multiply widening, unary input rules, mux input expansion,
shift-register mode rules, and the list of required inputs.

```mermaid
flowchart TB
    PC[backend/port_contract.py]
    PC --> Mapper[block mapper constraints]
    PC --> Assembler[hierarchy assembly]
    PC --> Checks[IR checks]
    PC --> Emit[Verilog emission assumptions]
    PC --> JSON[GET /handle_contract]
    JSON --> Browser[frontend/portContract.js]
    Browser --> DRC[canvas DRC + connection feedback]
```

This shared contract prevents the most dangerous class of visual-HDL bug: a
canvas that appears valid while the emitter silently truncates or widens a net.

### 7.6 Deterministic code generation

`rtl_codegen/emit_verilog.py` consumes the IR and returns a dictionary of file
names to Verilog source. Primitive-specific emitters produce reusable modules for
counters, FIFO, configurable counters, shift registers, FSMs, RAM, edge detection,
synchronizers, MAC, CORDIC, muxes, and encoders.

`emit_testbench.py` builds self-checking testbenches from explicit steps plus
optional corner/random stimuli. CORDIC inputs receive fixed-point conversions.

### 7.7 Verification layers

The repository uses several different kinds of verification; they should not be
confused:

| Layer | Purpose |
|---|---|
| Canvas DRC | Immediate usability feedback while drawing |
| IR checks | Structural consistency, widths, drivers, FSM reachability/completeness |
| `iverilog` compile | Verilog syntax/elaboration gate |
| Generated testbench | User-visible functional simulation and VCD waveform |
| Semantic library | Deterministic block/circuit expectations for common primitives |
| AI verify | Interprets design intent and results; may suggest constrained edits |
| Co-simulation | Compares structural RTL with an independently generated behavioral reference |

## 8. Persistence and identity

```mermaid
flowchart TD
    UI[React client] --> Mode{VITE_OFFLINE_MODE?}
    Mode -- yes --> LocalUser[Fixed local_user identity]
    LocalUser --> LocalJSON[backend/local_db.json]
    Mode -- no --> OAuth[Supabase Google OAuth]
    OAuth --> Token[JWT access token]
    Token --> API[RTL service verifies token]
    API --> Service[Supabase service-role client]
    Service --> Tables[(projects / custom_blocks / feedback)]
```

### Online mode

The browser authenticates with Supabase. The RTL service verifies the bearer token
and filters project/custom-block operations by the resulting user ID. `schema.sql`
defines projects, custom blocks and feedback, with row-level security policies.

### Offline mode

Authentication is bypassed and every request uses `local_user`. Projects and
custom blocks are read and rewritten in `backend/local_db.json`. This is convenient
for contributors but designed for a single local user/process, not multi-user or
high-concurrency operation.

### BYOK

The provider key, provider name, and optional model are stored in browser
`localStorage` and sent to the main API as `X-User-*` headers. Supported provider
configuration uses an OpenAI-compatible client. Keys are therefore accessible to
any script executing in the renderer origin; a production threat model must treat
renderer XSS and externally loaded scripts seriously.

## 9. Physical-design architecture

### 9.1 Stage pipeline

```mermaid
flowchart LR
    RTL[RTL files] --> SYN[Synthesis<br/>Yosys]
    SYN -->|netlist.v| FP[Floorplan<br/>OpenROAD]
    FP -->|floorplan.def| PDN[PDN<br/>OpenROAD]
    PDN -->|pdn.def| PL[Placement<br/>OpenROAD]
    PL -->|placement.def| CTS[Clock tree<br/>OpenROAD]
    CTS -->|cts.def| RT[Routing<br/>OpenROAD]
    RT -->|routed.def| RC[RC extraction<br/>OpenROAD]
    RC -->|SPEF| STA[Timing<br/>OpenSTA/OpenROAD]
    RT --> DRC[DRC + stream-out<br/>KLayout]
    DRC --> GDS[output.gds]
    GDS --> LVS[LVS endpoint<br/>KLayout/OpenROAD]
```

The UI exposes nine main stages; the service additionally has an LVS endpoint.
Each stage receives Pydantic-validated configuration, writes an EDA script into
the run directory, starts a subprocess, streams combined stdout/stderr, and updates
`run_meta.json` on completion.

### 9.2 Run workspace

`POST /new_run` creates an eight-character UUID prefix and a directory under
`/work`. The host bind-mount normally maps that to `pdtools/work`. A run contains
input RTL, scripts, logs, intermediate DEF/netlist/SPEF files, final reports/GDS,
preview PNGs, and `run_meta.json`.

The stage output is considered successful only if the process exits successfully
and the expected artifact was freshly produced. A same-filesystem marker avoids
false stale-file results caused by host/container clock drift.

### 9.3 Verification and fixes

`pd_verification.py` is intentionally deterministic. It:

1. parses stage logs and artifacts into normalized metrics;
2. applies user thresholds and `verification_policy.json`;
3. emits checks with `ok`, `warning`, `error`, or `unset` states; and
4. computes concrete configuration changes with reasons and context.

The LLM explains these results but is not the source of numeric fix values. This
is an appropriate safety boundary for EDA configuration.

### 9.4 Layout preview

`export_preview.py` runs inside KLayout's Python environment and rasterizes DEF or
GDS geometry to PNG. The API caches previews and regenerates them when the source
artifact changes. The renderer provides zoom, pan, reset and PNG download.

## 10. Primary end-to-end flows

### 10.1 Manual design to waveform

```mermaid
sequenceDiagram
    actor D as Designer
    participant UI as Canvas
    participant API as RTL API
    participant Emit as Emitters
    participant Sim as iverilog/vvp

    D->>UI: Place blocks and connect handles
    UI->>UI: Run port-contract DRC
    D->>UI: Generate RTL
    UI->>API: POST /generate_verilog with compiled IR
    API->>Emit: Emit top.v and submodules
    Emit-->>UI: Verilog file map
    D->>UI: Generate/run testbench
    UI->>API: POST /generate_testbench
    API-->>UI: testbench source
    UI->>API: POST /simulate with RTL + testbench
    API->>Sim: Compile and execute in temp directory
    Sim-->>API: console output + VCD
    API-->>UI: Parsed waveform and raw VCD
```

### 10.2 Natural language to verified draft

The AI path either loads a curated hierarchy or runs RTL Brain, returns nodes and
edges for the canvas, and includes Verilog only when compile/equivalence gates
permit it. This makes the canvas both the generated result and the human review
surface.

### 10.3 RTL to GDS

The PD page receives the current Verilog file map. It creates a run, executes
stages sequentially, persists client configuration/status in `localStorage`, and
stores authoritative artifacts/metadata in the bind-mounted run directory.

## 11. API and data-contract notes

### Main IR shape

The emitted IR is dictionary-based rather than a versioned formal schema. Its
important fields are:

```text
nodes[]        id, type, name/data, width, operation and block-specific config
edges[]        src, dst, src_port, dst_port, optional FSM condition/priority
ports[]        id/name, direction and width
parameters{}   top-level parameter values
signal_list[]  cross-hierarchy signal metadata
output_logic[] state-dependent top-level output rules
```

The frontend's ReactFlow edge shape uses `source`, `target`, `sourceHandle`, and
`targetHandle`; backend emission normalizes those to `src`, `dst`, `src_port`, and
`dst_port`. This translation boundary deserves explicit schema tests.

### Project canvas shape

Projects persist UI-level nodes, UI-level edges, and parameters—not generated RTL,
testbenches, verification results, or PD runs. Reloading a project therefore
invalidates generated artifacts and requires regeneration, which is the safer
behavior.

### PD run metadata

`run_meta.json` is the source of truth for stage status, durations and extracted
metrics. The UI's `localStorage` session is only a convenience cache.

## 12. Detailed review findings

Priorities below reflect both impact and realistic exposure. No fixes were made as
part of this documentation review.

### Critical / high priority

#### R1 — PD work paths are not confined to `/work`

`pdtools/api.py:get_run_dir()` directly joins attacker-controlled `run_id` and
creates the result. Stage bodies also write user-controlled Verilog filenames
below that path. Values such as `../../app/...` or absolute paths can escape the
intended run directory. The service is published on host port 7070, listens on
`0.0.0.0`, and has no authentication.

**Impact:** a local-network or malicious local-web client may read/overwrite files
visible in the container, interfere with other runs, or influence scripts executed
by privileged EDA tools.

**Recommendation:** bind host port 7070 to `127.0.0.1`; validate run IDs against a
strict generated-ID pattern; resolve every path and enforce
`resolved.is_relative_to(WORK_BASE)`; accept only basename Verilog filenames with
an allowlist extension; reject absolute paths, separators and `..`; add a per-app
capability token to all PD calls.

#### R2 — Electron's PD launcher is Windows-only

`frontend/electron/main.js` hard-codes `D:\\RTLCopilot` for the work directory and
every live-mounted PD source file. The package manifest advertises Windows, macOS
and Linux targets.

**Impact:** automatic PD startup cannot work correctly on macOS/Linux and also
assumes a particular checkout location on Windows.

**Recommendation:** use `app.getPath("userData")` for persistent work, derive
development source mounts from `projectRoot`, omit source-code mounts in packaged
mode, and use `path.resolve()`/Docker-safe host paths per platform.

#### R3 — Concurrent RTL Brain requests share mutable FSM state

`state._FSM_TRANSITION_TABLES` is cleared at the start of each generation and
populated later. Uvicorn can interleave async requests, so one request can clear or
overwrite another request's FSM tables. Runtime caches are also unbounded
process-global dictionaries.

**Impact:** cross-request design corruption, intermittent wrong FSM generation,
and memory growth.

**Recommendation:** make transition tables an explicit per-request value passed
into V2 assembly; use a bounded cache keyed by a stable prompt/config digest if
caching is still required.

#### R4 — PD service has no request authentication or ownership boundary

All run-list, run-meta, preview, download, stage-execution and fix endpoints are
open to any client that can reach port 7070. Runs have no owner. Browser CORS is
not a sufficient control for non-browser clients and is not configured here
anyway.

**Impact:** disclosure or modification of design RTL, logs, netlists and GDS;
unauthorized resource-intensive EDA jobs.

**Recommendation:** generate a random capability secret in Electron, pass it into
the container, require it on every route, and scope run access to that capability.
Also add stage concurrency/resource limits.

### Medium priority

#### R5 — Electron waits for a backend health endpoint that does not exist

The Electron main process polls `http://127.0.0.1:8080/health`, but the main RTL
FastAPI app defines no `/health` route. The wait loop times out and opens the
window anyway, adding startup delay and hiding real startup failures.

**Recommendation:** add a minimal dependency-aware health/readiness endpoint and
make timeout failure visible to the renderer.

#### R6 — Packaged backend uses development reload mode

Electron always starts Uvicorn with `--reload`. In a packaged app this introduces a
watcher/child-process topology, unnecessary file scanning, and less reliable
shutdown. The packaging manifest also does not prove that Python dependencies are
bundled.

**Recommendation:** use reload only in development, package a pinned Python
runtime/environment or a standalone backend executable, and perform a release
smoke test on every target OS.

#### R7 — Shared generated files create request races

Generation returns files in the response but also writes `rtl_codegen/top.v` and
submodule names into a shared directory. Concurrent requests can overwrite each
other. Failure dumps use second-resolution timestamps and prompt-derived names,
which can also collide.

**Recommendation:** keep request outputs in unique temporary/run directories and
remove shared output files from the request path. Use UUIDs for diagnostic dumps.

#### R8 — Offline JSON persistence is non-atomic

Every offline CRUD operation reads a whole JSON document and rewrites it without a
lock, atomic rename, backup, or corruption recovery.

**Impact:** concurrent saves or process interruption can lose projects or leave an
unreadable database.

**Recommendation:** use SQLite for offline mode, or at minimum a process lock plus
write-to-temp, `fsync`, atomic replace, and backup/recovery behavior.

#### R9 — External URLs are opened without scheme validation

The renderer can invoke Electron's `open-external` handler with an arbitrary URL,
and the main process passes it directly to `shell.openExternal`.

**Recommendation:** parse in the main process and permit only `https:` (and
explicitly required schemes/hosts). This limits impact if renderer content is ever
compromised.

#### R10 — Main modules have too many responsibilities

`App.jsx`, `PDPage.jsx`, `backend/api.py`, and `pdtools/api.py` combine state,
transport, domain logic, rendering/script construction, and error handling.

**Impact:** difficult review, broad regression surface, weak unit-test seams, and
high merge-conflict risk.

**Recommendation:** split by workflow rather than arbitrary technical layers:
canvas/project/verification hooks in the client; generation/project/simulation/PD
routers in the RTL service; and one module per PD stage plus shared run-store and
process-runner abstractions.

### Correctness and maintainability observations

- The README says the main API contains 24 routes, but the reviewed app exposes 20
  decorated paths. Documentation and route inventory have drifted.
- The project uses broad `from ... import *` re-exports to preserve a previously
  monolithic namespace. This obscures ownership and makes static analysis harder.
- Several configuration/data shapes are plain dictionaries passed through many
  stages. Formal versioned Pydantic/dataclass schemas would catch drift earlier.
- The simple prompt route has a different generation/validation path from RTL
  Brain and V2, increasing the number of semantic paths that must remain aligned.
- Known-circuit contract lint currently reports six undriven-required-input
  warnings. They are not failures, but each should be classified as intentional or
  fixed so new warnings remain meaningful.
- `PDPage.jsx` loads Tailwind from a CDN at runtime. That is a reliability and
  renderer supply-chain dependency, especially for a desktop application expected
  to work locally/offline.
- BYOK secrets in `localStorage` are convenient but not ideal for desktop. Electron
  should use OS credential storage and inject keys into trusted main/backend calls.

## 13. Testing and verification status

Checks performed on this snapshot:

| Check | Result |
|---|---|
| `python3 -m compileall -q backend pdtools` | Passed |
| `python3 backend/tests/test_port_contract.py` | Passed: 15 hierarchies, 6 warnings |
| CORDIC test module | Not run: `pytest` is not installed in the current environment |
| Frontend production build | Not run: `vite` is absent from the current `node_modules` |
| Full known-circuit compile suite | Not run here; depends on `iverilog` availability |
| PD integration flow | Not run; requires Docker image, PDK and substantial resources |

### Existing automated coverage

- `tests/test_port_contract.py` lints aliases, required handles and known-circuit
  hierarchies.
- `tests/test_cordic.py` checks contract semantics, generated module shape, numeric
  rotation behavior, gain removal, and testbench fixed-point conversion.
- `test_known_circuits.py` is a repository-level diagnostic suite covering emitted
  RTL invariants and optional Icarus compilation for all curated circuits.

### High-value missing tests

1. Concurrent RTL Brain requests with distinct FSMs.
2. PD path traversal and filename rejection tests.
3. API contract tests for every main and PD endpoint.
4. Round-trip tests: ReactFlow graph → request IR → Verilog → reload/regenerate.
5. Electron smoke tests on Windows, macOS and Linux.
6. Offline DB interruption/concurrent-save tests.
7. One small end-to-end PD golden design through every stage.
8. Frontend tests for DRC parity with the backend contract.

## 14. How to extend the system safely

### Add a primitive block

Treat this as a cross-layer contract change:

1. add the generic vocabulary/mapping in `block_mapper.py` if AI may select it;
2. define canonical input/output handles and widths in `port_contract.py`;
3. add or reuse a deterministic emitter under `rtl_codegen/`;
4. add instantiation logic in `emit_verilog.py`;
5. add the ReactFlow node renderer and register it in `nodeTypes.js`;
6. add it to `componentCategories.js`;
7. update `compileIR()` and hydration if it has unique configuration;
8. add contract, emitter, compile, semantic and UI-DRC tests.

```mermaid
flowchart LR
    V[Vocabulary] --> C[Port contract]
    C --> E[Emitter]
    C --> UI[Canvas node]
    E --> I[IR integration]
    UI --> I
    I --> T[Contract + compile + behavior tests]
```

### Add a known circuit

Prefer this when the topology is well understood and repeatability matters:

1. add a hierarchy and keywords in `known_circuits.py`;
2. add an FSM table if required;
3. ensure every import/export uses canonical handles;
4. run the port-contract lint and known-circuit suite; and
5. inspect both canvas topology and generated RTL behavior.

### Add a PD stage

1. define a typed config model and endpoint;
2. declare its required predecessor artifact;
3. create a per-run script and use the shared streaming runner;
4. define the expected fresh output artifact;
5. persist status/metrics in `run_meta.json`;
6. add it to `PDPage` stage metadata/config/body generation;
7. add verification parsing/checks if applicable; and
8. add artifact download/preview handling with a strict allowlist.

### Change a handle or width rule

Do not patch individual callers. Change the backend port contract, ensure the
published JSON contains the new rule, update any emitter semantics, and add a
contract test that proves browser/backend parity.

## 15. Recommended architectural roadmap

### First: secure and stabilize execution boundaries

1. Confine/authenticate the PD API and bind it to loopback.
2. Remove hard-coded launcher paths and add a real main-backend health check.
3. eliminate process-global per-request FSM/output state.
4. make offline persistence atomic or move it to SQLite.

### Second: create explicit schemas and workflow seams

1. version the canvas IR, hierarchy IR, port contract and PD run metadata;
2. introduce Pydantic models at backend boundaries;
3. split API route groups and PD stages into focused modules; and
4. move frontend workflows into hooks/services with tests.

### Third: strengthen correctness evidence

1. make all existing tests/install requirements reproducible in CI;
2. add concurrency, traversal and API-contract tests;
3. run the known-circuit compile/behavior suite in CI; and
4. maintain one small containerized PD golden-flow test.

### Fourth: improve release engineering

1. pin Docker base images and Python/npm dependencies;
2. package the backend runtime explicitly;
3. stop depending on runtime CDN assets;
4. smoke-test signed desktop artifacts on each declared target; and
5. publish the actual PD image size/resource expectations and compatibility.

## 16. Operational notes

### Minimal contributor mode

- Set backend `OFFLINE_MODE=true`.
- Set frontend `VITE_OFFLINE_MODE=true` and `VITE_API_URL` to port 8080.
- Install backend requirements and frontend packages.
- Install Icarus Verilog for simulation/compile gates.
- Docker is needed only for the physical-design flow.

### Important generated/local data

- `backend/local_db.json`: offline project/custom-block storage.
- `backend/failed_generations/`: diagnostic dumps for non-compiling generated RTL.
- `backend/rtl_codegen/top.v` and emitted submodules: shared generated outputs in
  the current architecture.
- `pdtools/work/{run_id}/`: all PD run artifacts and metadata.
- browser `localStorage`: BYOK settings, feedback flags and PD session cache.

Do not commit secrets, local databases, generated runs, or user HDL.

## 17. Glossary

| Term | Meaning in this repository |
|---|---|
| RTL | Register-transfer-level hardware description, emitted as Verilog |
| IR | Intermediate representation between the canvas/hierarchy and emitters |
| Handle | Named connection point on a canvas block, equivalent to a port/pin |
| DRC | Either canvas design-rule checking or physical layout rule checking, depending on context |
| FSM | Finite-state machine represented by state nodes, conditional edges and Moore outputs |
| PDK | Process design kit; this flow pins a Sky130 release |
| CTS | Clock-tree synthesis |
| SPEF | Parasitic resistance/capacitance exchange format |
| STA | Static timing analysis |
| GDS | Final layout stream file |
| BYOK | Bring your own LLM provider API key |
| WNS | Worst negative slack, a timing-closure metric |

## 18. Bottom line

RTLCopilot has a sensible core architecture: visual editing and fast DRC in the
client, intent interpretation in a constrained AI pipeline, deterministic IR and
Verilog generation in Python, authoritative simulation with standard tools, and a
separate container for heavyweight physical design. The shared port contract and
the separation between deterministic fixes and AI explanations are especially
good foundations.

The next maturity step is to make the execution boundaries as disciplined as the
generation boundary already is. Securing and confining the PD service, removing
process-global request state, making the desktop launcher genuinely portable, and
introducing versioned schemas/tests would substantially improve reliability
without changing the product's user-facing concept.
