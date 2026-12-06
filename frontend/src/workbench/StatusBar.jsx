import React from "react";
import { Folder, Check, Activity } from "lucide-react";
const STATUS_TEXT = {
  missing: "not generated",
  current: "current",
  stale: "out of date",
  "source-unverified": "source unverified",
};
const label = (name, status) => `${name} ${STATUS_TEXT[status] ?? status}`;
export default function StatusBar({
  offline,
  isDirty,
  isSaving,
  nodeCount,
  edgeCount,
  rtlStatus = "missing",
  tbStatus = "missing",
  simStatus = "missing",
}) {
  return (
    <footer className="wb-status">
      <span>
        <Folder />
        {offline ? "Local project" : "Signed-in workspace"}
      </span>
      <span>
        {isSaving ? "Saving…" : isDirty ? "Unsaved changes" : "Project open"}
      </span>
      <span className="wb-status-optional">
        {nodeCount} blocks · {edgeCount} connections
      </span>
      <span className="wb-status-end" data-status={rtlStatus}>
        {rtlStatus === "current" && <Check />}
        {label("RTL", rtlStatus)}
      </span>
      <span className="wb-status-optional" data-status={tbStatus}>
        {label("Testbench", tbStatus)}
      </span>
      <span className="wb-status-optional" data-status={simStatus}>
        {label("Simulation", simStatus)}
      </span>
    </footer>
  );
}
