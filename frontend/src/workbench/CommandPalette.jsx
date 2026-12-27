import { filterCommands } from "./commands.mjs";
import React, { useState, useRef, useEffect } from "react";
export default function CommandPalette({ commands, onSelect, onClose }) {
  const [query, setQuery] = useState(""),
    [index, setIndex] = useState(0);
  const input = useRef(null),
    host = useRef(null);
  const filtered = filterCommands(commands, query);
  useEffect(() => {
    const previous = document.activeElement;
    input.current?.focus();
    return () => previous?.focus?.();
  }, []);
  return (
    <div
      className="wb-scrim"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section
        ref={host}
        className="wb-palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search commands"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            onClose();
          }
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            setIndex((i) =>
              filtered.length
                ? (i + (e.key === "ArrowDown" ? 1 : -1) + filtered.length) %
                  filtered.length
                : 0,
            );
          }
          if (e.key === "Enter" && filtered[index]?.enabled) {
            e.preventDefault();
            onSelect(filtered[index].id);
          }
          if (e.key === "Tab") {
            const controls = [
              ...host.current.querySelectorAll("input,button:not(:disabled)"),
            ];
            const current = controls.indexOf(document.activeElement);
            if (e.shiftKey && current <= 0) {
              e.preventDefault();
              controls.at(-1)?.focus();
            } else if (!e.shiftKey && current === controls.length - 1) {
              e.preventDefault();
              controls[0]?.focus();
            }
          }
        }}
      >
        <input
          ref={input}
          aria-label="Find a command"
          placeholder="Type a command…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          aria-controls="wb-command-results"
          aria-activedescendant={
            filtered[index] ? `command-${filtered[index].id}` : undefined
          }
        />
        <div
          id="wb-command-results"
          role="listbox"
          aria-label="Commands"
          className="wb-palette-results"
        >
          {filtered.map((c, i) => (
            <button
              key={c.id}
              id={`command-${c.id}`}
              role="option"
              aria-selected={i === index}
              disabled={!c.enabled}
              onMouseEnter={() => setIndex(i)}
              onClick={() => onSelect(c.id)}
            >
              <span>{c.label}</span>
              {!c.enabled && <small>{c.disabledReason}</small>}
              {c.shortcut && <kbd className="wb-kbd">{c.shortcut}</kbd>}
            </button>
          ))}
          {!filtered.length && (
            <p style={{ padding: 12 }}>No matching commands</p>
          )}
        </div>
        <div className="wb-palette-footer">
          ↑ ↓ Navigate · Enter Run · Esc Close
        </div>
      </section>
    </div>
  );
}
