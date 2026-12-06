import React, { useEffect, useState } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import { getInspectorFields, validateInspectorEdit } from "./inspectorFields.mjs";

// Draft values stay local until they validate; invalid drafts never reach the graph.
function FieldRow({ field, onCommit, selectionKey }) {
  const [draft, setDraft] = useState(field.value);
  const [error, setError] = useState("");
  useEffect(() => { setDraft(field.value); setError(""); }, [field.value, selectionKey]);
  const id = `insp-${field.key}`;
  const commit = (value) => {
    if (value === field.value && !field.mixed) { setError(""); return; }
    const r = onCommit(field.key, value);
    setError(r.ok ? "" : r.error);
  };
  return (
    <div className="wb-field">
      <label htmlFor={id}>{field.label}</label>
      {field.type === "readonly" ? (
        <output id={id} className="wb-field-readonly">{field.value}</output>
      ) : field.type === "select" ? (
        <select id={id} value={field.mixed ? "" : draft} onChange={(e) => { setDraft(e.target.value); commit(e.target.value); }}>
          {field.mixed && <option value="" disabled>Mixed</option>}
          {field.options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
        </select>
      ) : (
        <input
          id={id}
          value={draft}
          placeholder={field.mixed ? "Mixed" : undefined}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-err` : undefined}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => commit(draft)}
          onKeyDown={(e) => {
            if (e.key === "Enter") commit(draft);
            if (e.key === "Escape") { setDraft(field.value); setError(""); }
            e.stopPropagation();
          }}
        />
      )}
      {error && <div id={`${id}-err`} className="wb-field-error" role="alert">{error}</div>}
    </div>
  );
}

export default function SelectionInspector({ selection, snapshot, contract, invalid = [], onApply, onDelete, onReveal }) {
  const [notes, setNotes] = useState([]);
  const selectionKey = [...(selection.nodeIds || []), ...(selection.edgeIds || [])].join(",");
  useEffect(() => setNotes([]), [selectionKey]);
  const fields = getInspectorFields(selection, snapshot, contract);
  const count = (selection.nodeIds || []).length || (selection.edgeIds || []).length;

  const commit = (fieldId, draft) => {
    const r = validateInspectorEdit({ selection, fieldId, draft, snapshot, contract });
    if (r.ok) {
      onApply(selection, fieldId, r.value);
      setNotes(r.warnings || []);
    }
    return r;
  };

  return (
    <div className="wb-inspector">
      {count === 0 ? (
        <section className="wb-section">
          <div className="wb-section-label">Properties</div>
          <p>Select a block or transition to edit its properties.</p>
        </section>
      ) : (
        <section className="wb-section">
          <div className="wb-section-label">
            {count === 1 ? ((selection.nodeIds || []).length ? "Block" : "Transition") : `${count} blocks selected`}
          </div>
          {fields.map((f) => <FieldRow key={`${selectionKey}:${f.key}`} field={f} selectionKey={selectionKey} onCommit={commit} />)}
          {(selection.nodeIds || []).length > 0 && (
            <button className="wb-button wb-danger" onClick={() => onDelete(selection)}>
              <Trash2 size={14} /> Delete {count === 1 ? "block" : `${count} blocks`}
            </button>
          )}
        </section>
      )}
      {(notes.length > 0 || invalid.length > 0) && (
        <section className="wb-section">
          <div className="wb-section-label">Invalid connections</div>
          {[...notes, ...invalid.filter((w) => !notes.some((n) => n.edgeId === w.edgeId))].map((w) => (
            <div className="wb-warning" key={`${w.edgeId}:${w.handle}`}>
              <TriangleAlert size={14} />
              <span>{w.message}</span>
              <button className="wb-button wb-quiet" onClick={() => onReveal(w.edgeId)}>Show</button>
            </div>
          ))}
          <p>These connections were kept. Reconnect or delete them to fix the design.</p>
        </section>
      )}
    </div>
  );
}
