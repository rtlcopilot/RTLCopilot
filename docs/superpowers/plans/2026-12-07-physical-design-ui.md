# Physical Design UI repair plan

Date: 2026-12-07. Status: Stages 1–3 implemented (uncommitted). Overlaps the original plan's Task 10 (embed PD into the workbench); this plan restores a usable page first and keeps Task 10 as the later integration step.

## Review findings

Opening Physical Design from the workbench renders an essentially unstyled page: icons expand to hundreds of pixels, the stage list and sidebar collapse into a vertical stack of unlabeled circles, and there is no layout at all (see the screenshot taken 2026-12-07).

**Root cause.** `frontend/src/PDPage.jsx` (3,257 lines) is written entirely with Tailwind utility classes (~420 `className` usages, ~220 distinct classes, ~290 arbitrary-value classes such as `bg-[#0a0a0f]`, plus `hover:`, `disabled:`, `animate-spin`, `animate-bounce`). Tailwind is not installed or configured anywhere: no dependency in `frontend/package.json`, no `tailwind.config`, no PostCSS config, no `@tailwind` directives, no CDN script in `index.html`, and it was never present in git history (the initial release shipped the same gap). So every class is inert. This is not caused by the recent refinements.

Secondary problems seen while reviewing:

1. **Ignores the workbench theme.** Colours are hard-coded dark values (`#0a0a0f`, `#8b5cf6` purple accent, `#1e1e2e`); the light theme and `theme.css` tokens do not apply, and the accent differs from the workbench.
2. **Replaces the whole shell.** `App.jsx` swaps the entire app for `<PDPage>` with its own `h-screen` sidebar; the application bar, command palette, status bar and shortcuts disappear. Navigation back relies on a "Back to Canvas" button.
3. **Typography and icons.** Inline SVG icon set and emoji (🕐) rather than the shared lucide icons; font is inherited from `body` only by accident.
4. **Fixed service URLs.** `PD_API = http://localhost:7070` and `MAIN_API = http://localhost:8080` are hard-coded (outside this plan; noted for Task 10).
5. **Size.** One 3,257-line file with ~20 nested components, which makes a restyle risky.

Not yet reviewed: behaviour of the PD service itself (Docker/pdtools on port 7070), since the page cannot be read until styles exist.

## Options

| Option | What | Effort | Risk |
| --- | --- | --- | --- |
| A. Add Tailwind (scoped) | Install Tailwind 3 + PostCSS + autoprefixer, content = `src/PDPage.jsx`, `preflight: false` (the app has its own reset), `important: ".pd-root"` so it cannot override workbench CSS. | Small | Low; page returns to its intended dark look |
| B. Rewrite styles into `theme.css` | Replace every utility class with workbench CSS classes/tokens. | Large | High; 420 usages in a 3k-line file |
| C. A then themed | Do A, then map the hard-coded colours to workbench tokens through the Tailwind theme (`colors` → `var(--…)`), so light/dark and the accent follow the workbench. | Small + medium | Low |

**Recommendation: C.** It restores the page quickly, avoids a large rewrite, and keeps Task 10 (embedding and session ownership) as a separate step.

## Plan

### Stage 1 — Restore the page (Option A)

1. Add dev dependencies `tailwindcss@3`, `postcss`, `autoprefixer` to `frontend/`; add `tailwind.config.cjs` (content `./src/PDPage.jsx`, `corePlugins.preflight = false`, `important: ".pd-root"`) and `postcss.config.cjs`.
2. Add a small `frontend/src/pd.css` with the three Tailwind layers, imported only by `PDPage.jsx` (so Tailwind's CSS is code-split with the lazy PD chunk). Add the `pd-root` class to the PDPage root and to its modal portals/overlays (DockerPrompt, RunHistory, LayoutViewer, ExplainFixDialog, AIDialog).
3. Confirm `npm run build` and Electron packaging still resolve the config (Vite picks up PostCSS automatically); check the Vite CJS warning does not get worse.
4. Browser check of every PD surface that can render without Docker: stage list, config panel for each of the 9 stages, run history, Docker prompt, empty and error states, at 1440×900 and 1280×800.

### Stage 2 — Follow the workbench theme (Option C)

1. Extend the Tailwind theme with the palette actually used (background, panel, border, text, muted, accent) as CSS variables defined in `theme.css` for light and dark; replace the arbitrary `[#hex]` classes with named colours via a mechanical, reviewable codemod (script kept out of the repo, diff reviewed).
2. Switch the accent from purple to the workbench accent; use the shared Ioskeley Mono / Inter fonts.
3. Replace emoji and the hand-rolled SVGs with lucide icons where the swap is mechanical.
4. Verify light and dark themes, focus rings, contrast on log/terminal panes, and that `h-screen` still fits under the existing app chrome.

### Stage 3 — Integrate (original Task 10, separate approval)

Render PD inside the workbench shell (application bar and status bar stay), keep the PD session owned across tab switches, and use the shared command list. Unchanged from the existing plan.

## Verification

- `npm test` (frontend tests and build) after each stage.
- Browser screenshots of each PD state under `output/frontend-redesign/pd-ui/`, saved alongside a verification note.
- Real flows (starting the container, running stages) are only checked if Docker and the PD tools are available; otherwise reported as not verified.

## Open questions

1. Is Option C (restore then re-theme) acceptable, or do you want Tailwind avoided entirely (Option B)?
2. Should Stage 3 (embedding in the shell) follow immediately, or wait for the Stage 4–6 sequence?
3. Is Docker and the PD service available on this machine for end-to-end checks?
