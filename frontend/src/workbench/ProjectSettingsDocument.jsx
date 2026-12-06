import React from "react";

export default function ProjectSettingsDocument({ projectName, onRename, params, onParamsChange, onClear, hasNodes }) {
  const set = (i, patch) => onParamsChange(params.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <div className="wb-settings-doc">
      <h2>Project settings</h2>
      <section className="wb-section">
        <div className="wb-section-label">Project</div>
        <div className="wb-field">
          <label htmlFor="proj-name">Name</label>
          <input id="proj-name" value={projectName} onChange={(e) => onRename(e.target.value)} />
        </div>
      </section>
      <section className="wb-section">
        <div className="wb-section-label">Global parameters</div>
        <p>Named values available to blocks, emitted as module parameters.</p>
        {params.map((p, i) => (
          <div className="wb-param-row" key={i}>
            <input aria-label={`Parameter ${i + 1} name`} value={p.name} onChange={(e) => set(i, { name: e.target.value })} />
            <span>=</span>
            <input aria-label={`Parameter ${p.name} value`} value={p.value} onChange={(e) => set(i, { value: e.target.value })} />
            <button
              className="wb-button wb-quiet"
              disabled={params.length <= 1}
              title={params.length <= 1 ? "At least one parameter is kept." : "Remove parameter"}
              onClick={() => onParamsChange(params.filter((_, j) => j !== i))}
            >Remove</button>
          </div>
        ))}
        <button className="wb-button" onClick={() => onParamsChange([...params, { name: "PARAM", value: "0" }])}>+ Add parameter</button>
      </section>
      <section className="wb-section">
        <div className="wb-section-label">Danger zone</div>
        <button className="wb-button wb-danger" disabled={!hasNodes} onClick={onClear}>Clear canvas</button>
      </section>
    </div>
  );
}
