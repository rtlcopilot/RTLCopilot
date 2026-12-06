import { useMemo, useRef, useState, useCallback } from "react";
import { artifactStatus, stampArtifact } from "./artifacts.mjs";
import { createTaskRegistry } from "./taskIdentity.mjs";

// Holds generated artifacts (RTL, testbench, simulation) with provenance stamps
// and the request registry. Readiness is derived from stamps, never a boolean.
export default function useArtifactController({ sourceFp, stimulusFp, revision }) {
  const [rtl, setRtl] = useState(null);
  const [testbench, setTestbench] = useState(null);
  const [simulation, setSimulation] = useState(null);
  const registry = useRef(createTaskRegistry()).current;
  const sessionRef = useRef(1);
  const [projectSession, setProjectSession] = useState(1);

  const live = useRef({});
  live.current = { sourceFp, stimulusFp, revision };

  const ctx = { sourceFingerprint: sourceFp, stimulusFingerprint: stimulusFp };
  const status = useMemo(() => ({
    rtl: artifactStatus(rtl, ctx),
    testbench: artifactStatus(testbench, ctx),
    simulation: artifactStatus(simulation, ctx),
  }), [rtl, testbench, simulation, sourceFp, stimulusFp]); // eslint-disable-line

  // Ticket capturing project session and graph revision at request start.
  const begin = useCallback((kind) =>
    registry.begin(sessionRef.current, kind, { revision: live.current.revision }), [registry]);
  const isLatest = useCallback((ticket) =>
    registry.isLatest(ticket, { projectSession: sessionRef.current, inputs: { revision: live.current.revision } }), [registry]);
  // AI requests are scoped to the project only: ordinary canvas edits made
  // while the model is thinking must not discard its answer.
  const beginProjectScoped = useCallback((kind) => registry.begin(sessionRef.current, kind, {}), [registry]);
  const isProjectLatest = useCallback((ticket) =>
    registry.isLatest(ticket, { projectSession: sessionRef.current, inputs: {} }), [registry]);
  // Stamp values as they are right now (call at request start, before awaiting).
  const snapshotStamp = useCallback(() => ({
    sourceFingerprint: live.current.sourceFp, stimulusFingerprint: live.current.stimulusFp,
  }), []);

  const newProjectSession = useCallback(() => {
    sessionRef.current += 1;
    setProjectSession(sessionRef.current);
    registry.invalidateProject();
    setRtl(null); setTestbench(null); setSimulation(null);
  }, [registry]);

  return {
    rtl, testbench, simulation, status, projectSession,
    setRtl: (content, stamp) => setRtl(stampArtifact("rtl", content, stamp)),
    setTestbench: (content, stamp) => setTestbench(stampArtifact("testbench", content, stamp)),
    setSimulation: (content, stamp) => setSimulation(stampArtifact("simulation", content, stamp)),
    clearRtl: () => setRtl(null), clearTestbench: () => setTestbench(null), clearSimulation: () => setSimulation(null),
    begin, isLatest, beginProjectScoped, isProjectLatest, snapshotStamp, newProjectSession, live,
  };
}
