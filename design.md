# Graphite — Frontend Design Reference

Prepared: 29 November 2026  
Reference product: Signex, by Alp Lab AB  
Repository snapshot: `alplabai/signex`, `trunk` at `f96b05a42da1f2e72204bf9f16635b5f8b3ec469`  
Document status: researched reference specification; no frontend implementation included.

## 1. Purpose and scope

Describe the Graphite application interface shown on [signex.dev](https://signex.dev/#screenshots), with concrete design tokens and component rules verified against its [GitHub repository](https://github.com/alplabai/signex). Graphite is the visual system of the Signex EDA application, rather than a separate product. This document covers the editor frontend, not the public marketing website.

The intended experience is a focused engineering workspace: restrained warm-neutral surfaces, compact readable controls, a copper accent, and a large drawing area surrounded by contextual tools. Users should be able to navigate project documents, edit objects, inspect properties, and resolve diagnostics without repeatedly leaving the editor.

This file is stored in the RTLCopilot workspace as a reference at the user's request. It does not prescribe an RTLCopilot redesign or replace its existing development specifications.

### Evidence labels

- **Verified:** values or behavior present in the inspected repository source.
- **Preview:** layouts and workflows described or pictured on the website, which explicitly labels its Graphite gallery as design previews.
- **Recommendation:** proposed implementation or acceptance guidance where the inspected sources do not establish an exact contract.

Repository tokens below come from the pinned `trunk` snapshot, which can contain changes newer than a released binary. The website advertises 26.11.1; the repository README and roadmap retain some 26.11.0 release wording. Treat release labels and source availability as separate evidence. No local Signex binary was run.

## 2. Design direction

Use the existing Graphite workbench as the reference approach. The request is to document that interface; a new visual direction is unnecessary.

| Approach considered | Benefit | Tradeoff / disposition |
| --- | --- | --- |
| Copy the website previews literally | Closest to the gallery compositions | Includes Pro concepts and can disagree with current tokens; useful for layout reference |
| Document the workbench using source tokens and preview layouts | Concrete values, reusable components, explicit feature boundaries | Requires labeling source/preview differences; chosen for this document |
| Adapt Graphite into a new browser or RTLCopilot interface | Could fit a different product | Requires separate workflow and platform decisions; outside this request |

The selected documentation approach is the author's interpretation of the request, not a separately approved implementation plan.

### Visual principles

1. Give the design canvas the most space. Tool chrome supports precision work.
2. Keep the shell stable across schematic, PCB, library, symbol, and footprint contexts.
3. Use thin dividers and small surface changes to establish structure. Reserve shadows for floating surfaces.
4. Use copper selectively for focus, active marks, and changed-document indicators.
5. Keep domain colors distinct from UI colors: canvas selection is green; copper layers have their own palette.
6. Expose technical detail through context: the selected object determines the inspector content.
7. Make file state, editing mode, and validation results visible.

Avoid large promotional headings inside editors, decorative gradients, excessive card nesting, and broad accent-colored backgrounds.

## 3. Application shell

The reference schematic has a project dock on the left, document canvas in the middle, Properties on the right, a diagnostics dock beneath the canvas, and a status strip along the bottom. The Active Bar floats near the top of the canvas. The following is a structural diagram; panel widths are not measured source constants.

```text
┌────────────────────────────────────────────────────────────────────┐
│ Menus                  Command search          Theme / OS controls │
├────────────────────────────────────────────────────────────────────┤
│ Document tabs: PRJ | SCH Power | SCH MCU | PCB Board | LIB …         │
├────────────────┬───────────────────────────────────┬───────────────┤
│ Projects       │          Floating Active Bar      │ Properties    │
│ / Components   │                                   │               │
│ / Navigator    │          Document canvas          │ Selection     │
│                │                                   │ fields        │
│                ├───────────────────────────────────┤               │
│                │ Messages / ERC / History          │               │
├────────────────┴───────────────────────────────────┴───────────────┤
│ Coordinates · Grid · Snap · Units · Tool             Selection     │
└────────────────────────────────────────────────────────────────────┘
```

### Verified shell metrics

These are logical UI pixels at the repository's default 12 px base, before interface/OS scaling. Sources: [shared metrics and scale][widgets], [dock chrome][dock], [document tabs][tabs].

| Element | Size |
| --- | --- |
| Menu/title strip | 38 px high |
| Document tab strip | 34 px high |
| Dock title / dock tab strip | 28 px high each |
| Status strip | 26 px high |
| Collapsed dock rail | 28 px wide |
| Standard button | 30 px high |
| Text field | 26 px high |
| Standard list/tree/table row | 24 px high |
| Scrollbar thumb | 4 px, with 3 px clear gutter on each side |
| Divider | 1 px |
| Document close button | 18 × 18 px |

**Recommendation:** begin a 1440 × 900 desktop composition with a 260 px left dock, 320 px right dock, and 180 px diagnostics region. Allow resizing and collapsing; these starting dimensions are author choices, not measured Signex defaults.

### Window and search behavior

Verified [window chrome][chrome] centers the command field when space allows, clamps it clear of menus and window controls, and limits its width to 400 px. At insufficient width it becomes a search icon button. Its keyboard hint comes from the active keymap, including a preference for the `Ctrl+K` alias in the inspected code. The website mentions `Ctrl+Shift+P`; display the active binding rather than embedding either chord into a static label.

Use OS-appropriate window controls and shortcut glyphs. Keep the theme toggle accessible beside the command area. Do not reproduce the preview's AI entry point as an operational Community feature.

## 4. Color system

The following values are verified in the central [theme tables][theme]. Graphite Light is the default. Share semantic tokens across components; do not maintain independent palettes for individual screens.

### Shell palette

| Semantic token | Graphite Light | Graphite Dark |
| --- | --- | --- |
| Application background `bg` | `#F6F5F1` | `#111214` |
| Drawing paper `paper` | `#FDFCFA` | `#141518` |
| Panel `panel_bg` | `#FFFFFF` | `#17181B` |
| Toolbar / status strip | `#FBFAF7` | `#17181B` |
| Raised surface / field | `#FFFFFF` | `#1D1F23` |
| Sunken surface | `#F1EFEA` | `#222429` |
| Standard border | `#E4E2DC` | `#2A2C31` |
| Soft divider | `#EFEDE8` | `#232529` |
| Strong divider | `#DCD9D1` | `#34363C` |
| Primary text | `#15171A` | `#ECEAE5` |
| Secondary text / `ink3` | `#5B5E66` | `#A3A5AB` |
| Quiet / disabled text `ink4` | `#6B6E75` | `#8B8D93` |
| Copper accent | `#C2552D` | `#C2552D` |
| Accent text | `#A8452A` | `#E0865C` |
| Accent soft fill | `#F3E6DF` | `#3A2418` |
| Text on accent soft fill | `#7E321D` | `#F0B08E` |
| Primary action fill | `#15171A` | `#ECEAE5` |
| Text on primary action | `#FFFFFF` | `#111214` |
| Hover | `#F1EFEA` | `#222429` |
| Selected row/chip `extended.selected` | `#E9E6DF` | `#3D4047` |
| Text on selected row/chip | `#15171A` | `#FFFFFF` |
| Selected segmented option | `#FFFFFF` | `#3D4047` |
| Neutral badge fill | `#F1EFEA` | `#222429` |

The base `selection` token also exists (`#EFECE6` / `#2A2C32`); current row/chip helpers consume the resolved `extended.selected` token. Preserve this distinction. The Neutral/Accent selection preference may override selected-state colors. Status/count pills remain neutral or use their status tone, rather than inheriting the copper selection wash. See [token resolution][tokens] and [shared widget helpers][widgets].

### Status palette

| Meaning | Light ink / soft fill | Dark ink / soft fill |
| --- | --- | --- |
| Success | `#24613A` / `#EAF3EC` | `#7FD1A0` / `#15291D` |
| Warning | `#8A5A10` / `#FDF7EA` | `#E8C97A` / `#2A2210` |
| Error | `#A8301F` / `#FBEDEA` | `#F2A093` / `#3A1D19` |
| Information | `#1F45AE` / `#EAF0FD` | `#A9C2FF` / `#16223F` |

Use a label or icon with each status. On selected rows, resolve status ink against the selected fill rather than assuming the normal status color remains readable.

### Canvas palette and rules

| Canvas role | Light | Dark |
| --- | --- | --- |
| Wire / body outline / pin | `#2B2D33` | `#C9CBD1` |
| Symbol body fill | `#FFFFFF` | `#1B1D21` |
| Symbol body tint | `#FDF8ED` | `#261F12` |
| Net / global label | `#2D5BD7` | `#6E9BFF` |
| Hierarchical label | `#7B4BB8` | `#A78BDB` |
| Power | `#C0392B` | `#E06C5C` |
| Canvas selection | `#1F9D55` | `#4ADE80` |
| Schematic grid | `#E2DFD8` | `#26282D` |
| Ratsnest | `#9EA3AE` | `#9EA3AE` |

Verified board views use the dark canvas palette in both application themes. Board area is `#000000`, outer workspace `#5C5E63`, board grid `#2C2F36`, major grid `#454952`, board edge `#E000E0`, and keepout `#FF80E0`. Top copper is `#D04040`; bottom copper is `#386CD0`. Switching shell themes must not blindly invert these domain colors. The schematic background and paper share a color, forming a continuous drawing surface. [Source][theme]

## 5. Typography, spacing, and shape

Verified font roles: Inter for UI text, JetBrains Mono for chrome readouts and shortcuts, and Iosevka as the default canvas font. UI font preferences may override the family. [Font source][fonts]

The shared scale uses a 12 px body base, with ratios authored against an earlier 11 px base. Values below are rounded for documentation; implementations should use the scale functions. Default relative line height is 1.375. [Scale source][widgets]

| Role | Default logical px |
| --- | --- |
| Badge | 8.5 |
| Caption | 10.91 |
| Uppercase section label | 11 |
| Body / dense readout | 12 |
| Emphasized label | 13.09 |
| Title | 14.18 |
| Dialog heading | 15.27 |
| Display | 21.82 |

Use medium weight for dock titles; keep section labels restrained. Do not force every title to the same size: the inspected dock chrome has a specific 13 px title treatment.

Spacing steps at the default base are approximately 2.18, 4.36, 8.73, 13.09, and 17.45 px (`xs`, `s`, `m`, `l`, `xl`). These are verified scale values, not an assumed 8 px grid.

| Shape | Radius |
| --- | --- |
| Keyboard keycap | 4 px |
| Small row / compact control | 6 px |
| Field / icon control | 7 px |
| Button | 8 px |
| Card / floating panel | 10 px |
| Dialog | 12 px |
| Pill | Fully rounded (`999` token) |

Floating surface shadow: offset `(0, 6)`, blur 20 px, with light-theme `#15171A` at 26/255 alpha or dark-theme black at 115/255 alpha. Modal scrim: light `#15171A` at 128/255 alpha; dark black at 140/255 alpha. Standard cards have a border and no shadow. [Surface styles][surfaces]

## 6. Shared component contracts

### Document tabs

Verified tabs are square, with a monospace kind code such as `SCH`, `PCB`, `LIB`, `CMP`, `SYM`, or `FPT`, document title, optional copper dirty dot, optional read-only pill, and close control. Active tabs use the panel fill and a top accent mark; inactive tabs allow the strip background through. Pinned tabs replace the close glyph with a pin. Support long titles and overflow without shrinking text. [Tab source][tabs]

### Docks and project navigation

Verified dock chrome includes title controls, a tab strip, collapsed rails, and floating cards. Active rail tabs have a 2 px accent mark facing the canvas. Bottom-dock tab badges use actual diagnostic/history counts. [Dock source][dock]

The website preview organizes project files into grouped trees with type badges, file-state indicators, counts, and a filter. Treat sample branch names, project names, and counts as fixture content. Recommendation: retain expansion, scroll, and selection state when switching documents; never substitute a decorative tree for functional navigation.

### Active Bar

Place a compact floating tool row over the canvas, using grouped icons and dropdown chevrons. Verified base geometry is 30 px square buttons, 16 px icons, 3 px container padding, 1 px slot gaps, 1 px separators, and 18 px separator height. Total base height is 36 px. The Active Bar size preference scales its metrics. [Metrics source][activebar]

Context determines available tool groups. Preview examples include selection, move, placement, wiring, labels, power, and drawing tools. Recommendation: tooltips show action names and live shortcuts; selected tools remain visibly active until exited. Keep the bar clear of selection handles and document content where practical.

### Properties inspector

The preview groups fields under a selection summary and section labels. Schematic examples include designator, comment, description, location/rotation, parameters, footprint preview, and pin information. PCB examples include width, layer, and applied rules. Selection, rather than navigation to a separate settings screen, drives the inspector.

Recommendation: show document properties when nothing is selected; show a count and mixed-value states for multi-selection. Use explicit units in numeric fields, inline validation, and one undoable command per committed edit. Preserve invalid drafts until corrected or cancelled; a validation error must not partially alter geometry. These edit-commit details are proposed contracts, not verified field-by-field behavior.

### Fields, buttons, badges, and tables

- Fields use the field fill, 1 px border, 7 px radius, and an accent border when focused.
- Resolve neutral primary-action colors from `primary` / `primary_ink`; do not make every primary button copper. Accent-specific helpers also exist.
- Use text-tinted overlays where the shared helper calls for them: 4% resting, 6% hover, and 10% pressed. Do not replace explicit per-component theme fills indiscriminately.
- Tables use compact rows, subtle dividers, aligned numeric values, and persistent column labels.
- Status pills use semantic ink on a soft fill; neutral counts use neutral fill. Text remains necessary alongside color.
- Keep keyboard hints in small monospace keycaps with a sunken fill and hairline border.

These appearance rules are verified in [token helpers][tokens], [surface styles][surfaces], and [shared widget styles][widgets].

## 7. Screen specifications

These are reference compositions from the website gallery. Feature completeness must be checked against the target release before implementation.

| Screen | Main composition | Primary interaction |
| --- | --- | --- |
| Start | Pinned/recent projects, open/new actions, sample access | Open or resume a project; Generator is a Pro preview |
| Schematic | Project tree, sheet canvas, Active Bar, Properties, Messages | Select/edit components and navigate ERC findings |
| PCB | Nets/classes, board canvas, routing tools, layer tabs, Properties, Messages | Inspect a net or route, adjust track properties, navigate DRC |
| Library Browser | Mounted-library tree, filters, component table, selected-part details | Browse parts with symbol/footprint/parameter context in a document tab |
| Component editor | Symbol and footprint previews with pin-to-pad map | Resolve unmatched bindings before part release |
| Footprint editor | Sketch/canvas, constraints and status, pad inspector | Edit geometry and inspect constraint state; bake into footprint layers |
| Symbol editor | Symbol canvas, unit context, pin table below, Properties | Select a pin from canvas or table and edit its attributes |
| Preferences | Searchable category navigation and settings body | Preview appearance and apply settings |
| Dialogs | Focused cards over a scrim | Command search, validation, annotation review, BOM/export, recovery |

See [Graphite preview gallery](https://signex.dev/#screenshots) and [released-app screenshots](https://signex.dev/#in-the-app). The schematic light preview was visually inspected; other screen descriptions above are based on the site's captions and repository references, not a full pixel audit of every screen.

### Interaction flow: inspect and resolve a schematic warning

1. Open a schematic from Projects; its document tab becomes active.
2. Select a component; Properties shows its editable attributes.
3. Commit a valid property change through the shared command/undo model.
4. Run ERC; findings appear with severity, document, source, and message.
5. Activate a finding to locate the relevant object or pin.
6. Correct the design, rerun validation, and save the changed document.

This sequence combines the website's selection/diagnostic navigation model with the repository's command architecture. Recommendation: preserve canvas zoom when navigating nearby findings, and expose stale validation results until the next run completes.

### Required state coverage for a frontend implementation

The following are recommended acceptance contracts:

| State | Visible result / recovery |
| --- | --- |
| No project | Open, New, and sample actions; a useful empty state |
| No selection | Document inspector rather than an unexplained blank panel |
| Missing library or resource | Identify the missing item and provide a resolution action |
| Loading / background validation | Local progress indication; preserve document interaction when safe |
| Invalid property | Inline reason and retained draft; no partial commit |
| Modified document | Dirty indicator; close flow offers Save, Discard, Cancel |
| Read-only document | Explicit badge and disabled editing; offer an appropriate copy/save-as path |
| Save/export failure | Explain the failed operation; preserve unsaved work and permit retry |
| No diagnostic results | Distinguish not run, running, and completed with no findings |
| Recovery available | Identify recoverable documents and let the user choose what to restore |

## 8. Layout adaptation and accessibility

**Verified:** Signex is a native Rust/Iced application, with dockable panels and multi-window documents. It is not a React/web application. Interface scale supports 80–200% in the published accessibility guidance. The repository also explicitly reports missing screen-reader support and incomplete keyboard-only canvas operation. Do not claim full accessibility conformance. [Accessibility statement][accessibility]

**Recommendations for a later frontend adaptation:**

- Prioritize desktop engineering workflows. At reduced width, collapse docks to rails and retain command access; preserve readable field sizes.
- Treat phone editing as a separate product decision. An optional phone view could provide read-only inspection, file navigation, and diagnostics.
- Recompute the canvas viewport after dock resizing; overlays and hit regions must use the same geometry.
- For web implementations, provide semantic controls, accessible names, visible focus, keyboard traversal, modal focus containment, and focus restoration.
- Aim for 4.5:1 text contrast and 3:1 meaningful non-text contrast; shared source helpers use these thresholds, but their existence does not prove every screen passes.
- Add text or shape cues to color-coded state. Honor reduced-motion preferences and avoid ornamental canvas motion.
- Verify at 1440 × 900 and 1280 × 800, with both themes and enlarged interface scale. These viewport choices are proposed review targets.

## 9. Frontend architecture reference

Verified source organization separates domain types/engines, reusable widgets, application views, and GPU rendering. The repository describes an MVU flow: state produces views, user input produces messages, and updates handle state changes with asynchronous work returned as tasks. Menus, keys, and the palette share a command catalog. [Repository architecture](https://github.com/alplabai/signex#architecture)

Preserve those boundaries in any implementation:

| Concern | Reference ownership |
| --- | --- |
| Base UI and canvas colors | `signex-types/src/theme.rs` |
| Shared scales, radii, metrics, contrast | `signex-widgets/src/theme_ext.rs` |
| Resolved app tokens and surface styles | `signex-app/src/styles/` |
| Window/menu chrome | `signex-app/src/app/view/chrome/` |
| Document tabs and dock system | `signex-app/src/tab_bar/`, `dock/` |
| Editor and panel views | `signex-app` canvas, panels, and library/editor modules |
| Reusable tool geometry | `signex-widgets/src/active_bar/` |
| UI iteration surface | `chrome-catalog` |

Recommendation: a browser adaptation may translate tokens to CSS variables and compose an application shell, tab strip, dock host, canvas host, inspector, diagnostics table, and command palette. Select a web framework only when that adaptation is requested. Keep undo history, document content, selection, viewport, transient form drafts, and asynchronous task state distinct. Avoid embedding domain validation or geometry mutation inside visual controls.

## 10. Feature and roadmap boundaries

Use the [website roadmap](https://signex.dev/#roadmap) and the repository's [roadmap][roadmap] for stage names. Do not turn planned stages into promised delivery dates.

- The website identifies schematic and PCB editing as the supported core, with library/symbol/footprint tooling at an earlier stage.
- Its Graphite gallery is explicitly a preview collection; the released-app gallery is separate.
- Generator, assistant/agent workflows, collaboration, and PLM belong to the separate Pro preview and must not be represented as working Community capabilities.
- Schematic Refinement includes Design Notebook and Block Diagram on the public roadmap. Source files on `trunk` alone do not establish that those features have shipped.
- Later stages include broader 3D/high-speed/MCAD capabilities, plugins, and simulation. Existing board 3D support does not imply completion of the entire 3D milestone.

The current website and some repository release prose are not fully synchronized. Verify the target tag and its release notes before treating this reference as a feature checklist for a particular build.

## 11. Review criteria

For a future implementation, accept the frontend only when:

- Light and dark modes use the semantic palettes above; board colors remain stable across theme changes.
- Shell dimensions, type roles, radii, and Active Bar geometry match the chosen reference scale.
- Selecting an object updates the inspector and reveals the same object in relevant tables.
- Dirty, pinned, and read-only document states are distinct.
- Docks resize/collapse without losing canvas interaction or obscuring controls.
- Command search survives narrow windows and shows the active key binding.
- Diagnostics navigate to design context and distinguish stale/running/clean states.
- Empty, invalid, failed-save, loading, and recovery states are deliberately designed.
- Preview-only features are labeled or omitted according to the target product scope.
- Keyboard and contrast checks are performed without claiming unsupported accessibility features.

The upstream [UI workflow][workflow] recommends iterating widget variants in `chrome-catalog`, then checking their integration in the full application. Compare screenshots in both themes and inspect hover, focus, selected, disabled, dirty, and error states. No application test run is required to consume this document; implementation needs its own validation.

## 12. Sources and provenance

Public website reviewed on 29 November 2026. Repository file links below are pinned to the inspected commit so later upstream edits do not silently change this reference.

- [Signex website and Graphite gallery](https://signex.dev/#screenshots)
- [Released application screenshots](https://signex.dev/#in-the-app)
- [Public roadmap](https://signex.dev/#roadmap)
- [Repository snapshot](https://github.com/alplabai/signex/tree/f96b05a42da1f2e72204bf9f16635b5f8b3ec469)
- [Central theme and canvas tokens][theme]
- [Shared widget scales, metrics, and contrast helpers][widgets]
- [Application token resolution][tokens]
- [Surface styles][surfaces]
- [Font roles][fonts]
- [Window chrome][chrome]
- [Document tabs][tabs]
- [Dock chrome][dock]
- [Active Bar metrics][activebar]
- [UI iteration workflow][workflow]
- [Accessibility statement][accessibility]
- [Repository roadmap][roadmap]

This is an independently prepared reference document, not an official Signex specification. It paraphrases public documentation and records technical token values. Any reuse of upstream code or assets should preserve applicable attribution and license terms; the site describes Signex as source-available under FSL-1.1-ALv2.

[theme]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-types/src/theme.rs
[widgets]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-widgets/src/theme_ext.rs
[tokens]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/styles/tokens.rs
[surfaces]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/styles/graphite.rs
[fonts]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/fonts/mod.rs
[chrome]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/app/view/chrome/graphite.rs
[tabs]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/tab_bar/graphite.rs
[dock]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-app/src/dock/graphite.rs
[activebar]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/crates/signex-widgets/src/active_bar/metrics.rs
[workflow]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/docs/UI_WORKFLOW.md
[accessibility]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/ACCESSIBILITY.md
[roadmap]: https://github.com/alplabai/signex/blob/f96b05a42da1f2e72204bf9f16635b5f8b3ec469/docs/ROADMAP.md
