/** Tailwind is used only by the Physical Design page. It is scoped under `.pd-root`
 *  and ships without preflight so it cannot restyle the rest of the workbench.
 *  Colours resolve to channel variables defined in src/pd.css from the workbench
 *  theme, so the page follows light/dark and supports opacity modifiers. */
const c = (name) => `rgb(var(--pd-${name}) / <alpha-value>)`;

module.exports = {
  content: ["./src/PDPage.jsx"],
  important: ".pd-root",
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        pd: Object.fromEntries(
          ["app", "panel", "raised", "sunken", "line", "strong", "ink", "muted", "quiet", "accent", "accent-ink", "wash", "ok", "warn", "err"].map((n) => [n, c(n)]),
        ),
      },
    },
  },
  plugins: [],
};
