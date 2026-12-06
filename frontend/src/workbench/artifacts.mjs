// Artifact provenance. Status is derived from stamps, never stored as a boolean.

const USES_STIMULUS = new Set(["testbench", "simulation"]);

export function stampArtifact(kind, content, { sourceFingerprint = null, stimulusFingerprint = null } = {}) {
  return { kind, content, sourceFingerprint, stimulusFingerprint, createdAt: Date.now() };
}

export function artifactStatus(artifact, { sourceFingerprint, stimulusFingerprint } = {}) {
  if (!artifact) return "missing";
  if (artifact.sourceFingerprint == null) return "source-unverified";
  if (artifact.sourceFingerprint !== sourceFingerprint) return "stale";
  if (USES_STIMULUS.has(artifact.kind) && artifact.stimulusFingerprint !== stimulusFingerprint) return "stale";
  return "current";
}
