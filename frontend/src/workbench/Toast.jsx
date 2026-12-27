import { createPortal } from "react-dom";
import { CircleAlert, CircleCheck, Info } from "lucide-react";

// Every transient message ("Project saved", "Action failed", ...) renders here:
// one stack fixed to the bottom-right corner, just above the status bar, so
// messages never land in different places or cover each other.
const ICONS = { success: CircleCheck, error: CircleAlert, info: Info };

function stackRoot() {
  let root = document.getElementById("wb-toasts");
  if (!root) {
    root = document.createElement("div");
    root.id = "wb-toasts";
    root.className = "wb-toasts";
    document.body.appendChild(root);
  }
  return root;
}

export default function Toast({ type = "info", children }) {
  if (typeof document === "undefined") return null;
  const Icon = ICONS[type] || Info;
  return createPortal(
    <div className="wb-toast" data-type={type} role={type === "error" ? "alert" : "status"}>
      <Icon size={16} aria-hidden="true" />
      <span>{children}</span>
    </div>,
    stackRoot(),
  );
}
