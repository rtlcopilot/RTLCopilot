// Which RTL a Physical Design run was built from, and whether it still matches.

// Stable content fingerprint (FNV-1a over sorted file names and contents).
export function fingerprintRtl(files) {
  const entries = Object.entries(files || {}).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  if (!entries.length) return "";
  let h = 0x811c9dc5;
  const feed = (str) => {
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    h ^= 0xff;
    h = Math.imul(h, 0x01000193) >>> 0;
  };
  for (const [name, text] of entries) {
    feed(name);
    feed(String(text ?? ""));
  }
  return h.toString(16).padStart(8, "0");
}

// Captured when synthesis starts, so later graph edits cannot rewrite history.
export function createPDRunContext({ projectSession = null, rtlFiles, config = null, runId = null }) {
  const files = { ...(rtlFiles || {}) };
  return {
    projectSession,
    sourceFingerprint: fingerprintRtl(files),
    rtlFiles: files,
    config,
    runId,
  };
}

// matched: run came from the RTL on screen; stale: RTL changed since;
// source-unverified: we never recorded what the run was built from.
export function canAttachRun(context, currentRtlFiles) {
  if (!context || !context.sourceFingerprint) {
    return { status: "source-unverified", reason: "This run has no record of the RTL it was built from." };
  }
  const now = fingerprintRtl(currentRtlFiles);
  if (!now) return { status: "stale", reason: "There is no generated RTL to compare with this run." };
  if (now !== context.sourceFingerprint) {
    return { status: "stale", reason: "The RTL changed after this run started." };
  }
  return { status: "matched" };
}
