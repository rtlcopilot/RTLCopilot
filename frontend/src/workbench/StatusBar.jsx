import React from "react";
import { Folder, Check, Activity } from "lucide-react";
export default function StatusBar({
  offline,
  isDirty,
  isSaving,
  nodeCount,
  edgeCount,
  rtlReady,
  tbReady,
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
      <span className="wb-status-end">
        {rtlReady ? (
          <>
            <Check />
            RTL generated
          </>
        ) : (
          "RTL not generated"
        )}
      </span>
      <span className="wb-status-optional">
        {tbReady ? "Testbench generated" : "Testbench not generated"}
      </span>
    </footer>
  );
}
