import React, { Suspense, lazy, useEffect, useState } from "react";

// The Physical Design flow is loaded on first use and then stays mounted, so
// switching workspaces never restarts the tool session or discards run state.
const PDPage = lazy(() => import("../PDPage"));

export default function PDWorkspace({ active, verilogFiles, onExit }) {
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (active) setOpened(true);
  }, [active]);
  if (!opened) return null;
  return (
    <section className="wb-pd pd-root" aria-label="Physical design workspace" hidden={!active}>
      <Suspense fallback={<div className="wb-pd-loading">Opening physical design…</div>}>
        <PDPage verilogFiles={verilogFiles} onBack={onExit} embedded />
      </Suspense>
    </section>
  );
}
