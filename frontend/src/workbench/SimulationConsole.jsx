import React, { useMemo, useRef, useState } from "react";
import { Copy, ChevronDown, ChevronUp, WrapText } from "lucide-react";
import { parseConsole, summarize, filterLines } from "./consoleLog.mjs";

const FILTERS = [
  ["all", "All"],
  ["error", "Errors"],
  ["warn", "Warnings"],
  ["pass", "Pass"],
];

// Structured simulator console: counts, severity filter, search, copy, wrap,
// and a draggable top edge. Replaces the old fixed 60 px text strip.
export default function SimulationConsole({ text }) {
  const lines = useMemo(() => parseConsole(text), [text]);
  const counts = useMemo(() => summarize(lines), [lines]);
  const [severity, setSeverity] = useState("all");
  const [query, setQuery] = useState("");
  const [wrap, setWrap] = useState(false);
  const [open, setOpen] = useState(true);
  const [height, setHeight] = useState(168);
  const [note, setNote] = useState("");
  const drag = useRef(null);
  const shown = filterLines(lines, severity, query);

  const startDrag = (e) => {
    drag.current = { y: e.clientY, h: height };
    const move = (ev) => setHeight(Math.max(96, Math.min(480, drag.current.h + (drag.current.y - ev.clientY))));
    const up = () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(shown.map((l) => l.text).join("\n")); setNote("Copied"); }
    catch { setNote("Copy blocked"); }
    setTimeout(() => setNote(""), 2000);
  };
  const verdict = counts.results
    ? counts.results.fail > 0 ? `${counts.results.fail} failed` : `${counts.results.pass} passed`
    : null;

  return (
    <section className="wb-console" aria-label="Simulation console" style={{ height: open ? height : "auto" }}>
      {open && <div className="wb-console-grip" role="separator" aria-orientation="horizontal" aria-label="Resize console" onPointerDown={startDrag} />}
      <header className="wb-console-bar">
        <strong>Console</strong>
        {verdict && <span className="wb-chip" data-status={counts.results.fail > 0 ? "stale" : "current"}>{verdict}</span>}
        <span className="wb-console-counts">
          {counts.error > 0 && <span data-sev="error">{counts.error} error{counts.error > 1 ? "s" : ""}</span>}
          {counts.warn > 0 && <span data-sev="warn">{counts.warn} warning{counts.warn > 1 ? "s" : ""}</span>}
          <span>{counts.total} lines</span>
        </span>
        <span className="wb-console-spacer" />
        {open && (
          <>
            <div className="wb-console-filters" role="group" aria-label="Filter by severity">
              {FILTERS.map(([id, label]) => (
                <button key={id} aria-pressed={severity === id} onClick={() => setSeverity(id)}>{label}</button>
              ))}
            </div>
            <input type="search" aria-label="Search console" placeholder="Search" value={query}
              onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.stopPropagation()} />
            <button className="wb-button wb-icon" aria-label="Wrap long lines" aria-pressed={wrap} title="Wrap long lines" onClick={() => setWrap(!wrap)}><WrapText size={14} /></button>
            <button className="wb-button" onClick={copy}><Copy size={14} /> Copy</button>
            {note && <span className="wb-console-note" role="status">{note}</span>}
          </>
        )}
        <button className="wb-button wb-icon" aria-label={open ? "Collapse console" : "Expand console"} onClick={() => setOpen(!open)}>
          {open ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
      </header>
      {open && (
        <div className="wb-console-body" data-wrap={wrap || undefined} tabIndex={0}>
          {shown.length === 0 ? (
            <p className="wb-console-empty">{lines.length ? "No lines match the current filter." : "No console output."}</p>
          ) : shown.map((l) => (
            <div key={l.id} className="wb-console-line" data-sev={l.severity}>
              <span className="wb-console-time">{l.time !== undefined ? `${l.time} ns` : ""}</span>
              <span className="wb-console-text">{l.text}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
