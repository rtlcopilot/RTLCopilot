// Structured view of simulator console text: severity, optional time, counts.

const RESULTS = /===\s*RESULTS:\s*(\d+)\s*PASS\s+(\d+)\s*FAIL\s*===/i;
const TIME = /(?:^|\s)t\s*=\s*(\d+)\s*(?:ns)?\b/i;

function classify(text) {
  const m = RESULTS.exec(text);
  if (m) return Number(m[2]) > 0 ? "error" : "pass";
  if (/\[FAIL\]|\bFAIL(?:ED|URES?)?\b|\berror\b/i.test(text)) return "error";
  if (/\[PASS\]|ALL TESTS PASSED/i.test(text)) return "pass";
  if (/\bwarn(?:ing)?\b/i.test(text)) return "warn";
  if (/^\s*(===|--)/.test(text)) return "section";
  return "info";
}

export function parseConsole(text) {
  if (!text) return [];
  return String(text)
    .split("\n")
    .filter((l) => l.trim() !== "")
    .map((raw, i) => {
      const t = TIME.exec(raw);
      const line = { id: i, severity: classify(raw), text: raw };
      if (t) line.time = Number(t[1]);
      return line;
    });
}

export function summarize(lines) {
  const s = { error: 0, warn: 0, pass: 0, info: 0, section: 0, total: lines.length, results: null };
  for (const l of lines) {
    s[l.severity] += 1;
    const m = RESULTS.exec(l.text);
    if (m) s.results = { pass: Number(m[1]), fail: Number(m[2]) };
  }
  return s;
}

export function filterLines(lines, severity, query) {
  const q = (query || "").trim().toLowerCase();
  return lines.filter((l) => (severity === "all" || l.severity === severity) && (!q || l.text.toLowerCase().includes(q)));
}
