import React, { useMemo, useRef, useState } from "react";
import { Copy, Download, Search, ChevronDown } from "lucide-react";
import { saveAs } from "file-saver";

const STATUS_TEXT = {
  current: "Current",
  stale: "Out of date — regenerate to refresh",
  "source-unverified": "Source not verified",
};

// Splits a line into text/match segments. Rendered as React text nodes only:
// generated HDL is never injected as HTML.
function segments(line, needle) {
  if (!needle) return [{ text: line, hit: false }];
  const out = [];
  const lower = line.toLowerCase();
  let from = 0;
  for (let i = lower.indexOf(needle); i !== -1; i = lower.indexOf(needle, from)) {
    if (i > from) out.push({ text: line.slice(from, i), hit: false });
    out.push({ text: line.slice(i, i + needle.length), hit: true });
    from = i + needle.length;
  }
  if (from < line.length) out.push({ text: line.slice(from), hit: false });
  return out.length ? out : [{ text: line, hit: false }];
}

export default function GeneratedCodeDocument({ fileName, content, status, provenance }) {
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const [note, setNote] = useState("");
  const rows = useRef([]);
  const needle = query.trim().toLowerCase();
  const lines = useMemo(() => content.split("\n"), [content]);
  const hits = useMemo(
    () => (needle ? lines.flatMap((l, i) => (l.toLowerCase().includes(needle) ? [i] : [])) : []),
    [lines, needle],
  );
  const go = (step) => {
    if (!hits.length) return;
    const next = (cursor + step + hits.length) % hits.length;
    setCursor(next);
    rows.current[hits[next]]?.scrollIntoView({ block: "center" });
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setNote("Copied");
    } catch {
      setNote("Copy blocked — select the text and copy manually");
    }
    setTimeout(() => setNote(""), 2500);
  };
  const download = () => saveAs(new Blob([content], { type: "text/plain;charset=utf-8" }), fileName);
  const activeLine = hits[cursor];

  return (
    <div className="wb-code-doc">
      <div className="wb-code-bar">
        <strong className="wb-code-name">{fileName}</strong>
        <span className="wb-code-meta">{lines.length} lines</span>
        {status && status !== "missing" && (
          <span className="wb-chip" data-status={status}>{STATUS_TEXT[status] ?? status}</span>
        )}
        {provenance && <span className="wb-code-meta">{provenance}</span>}
        <span className="wb-code-spacer" />
        <label className="wb-code-search">
          <Search size={13} aria-hidden="true" />
          <input
            type="search"
            aria-label="Search in file"
            placeholder="Search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setCursor(0); }}
            onKeyDown={(e) => { if (e.key === "Enter") go(e.shiftKey ? -1 : 1); e.stopPropagation(); }}
          />
          {needle && <span className="wb-code-meta">{hits.length ? `${cursor + 1}/${hits.length}` : "0"}</span>}
        </label>
        <button className="wb-button wb-icon" aria-label="Next match" disabled={!hits.length} onClick={() => go(1)}><ChevronDown size={14} /></button>
        <button className="wb-button" onClick={copy}><Copy size={14} /> Copy</button>
        <button className="wb-button" onClick={download}><Download size={14} /> Download</button>
        {note && <span className="wb-code-meta" role="status">{note}</span>}
      </div>
      <div className="wb-code" role="region" aria-label={`${fileName} source (read-only)`} tabIndex={0}>
        <ol>
          {lines.map((line, i) => (
            <li key={i} ref={(el) => { rows.current[i] = el; }} data-active={i === activeLine || undefined}>
              <span className="ln" aria-hidden="true">{i + 1}</span>
              <code>
                {segments(line, needle).map((s, j) => (s.hit ? <mark key={j}>{s.text}</mark> : <React.Fragment key={j}>{s.text}</React.Fragment>))}
                {line === "" && "​"}
              </code>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
