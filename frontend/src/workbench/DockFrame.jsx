import React, { useRef, useEffect } from "react";
import {
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
} from "lucide-react";
export default function DockFrame({
  title,
  tabs = [],
  activeTab,
  onTabChange,
  collapsed,
  onToggle,
  children,
  width,
  onResize,
  side = "left",
}) {
  const cleanup = useRef(null);
  useEffect(() => () => cleanup.current?.(), []);
  const range = side === "left" ? [200, 360] : [280, 420];
  const resize = (value) =>
    onResize?.(Math.min(range[1], Math.max(range[0], value)));
  const start = (e) => {
    e.preventDefault();
    cleanup.current?.();
    const x = e.clientX,
      w = width;
    const move = (ev) =>
      resize(w + (ev.clientX - x) * (side === "left" ? 1 : -1));
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      cleanup.current = null;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    cleanup.current = end;
  };
  const Icon =
    side === "left"
      ? collapsed
        ? PanelLeftOpen
        : PanelLeftClose
      : collapsed
        ? PanelRightOpen
        : PanelRightClose;
  const splitter = !collapsed && (
    <div
      className="wb-splitter"
      role="separator"
      aria-label={`Resize ${title} panel`}
      aria-orientation="vertical"
      aria-valuemin={range[0]}
      aria-valuemax={range[1]}
      aria-valuenow={Math.round(width)}
      tabIndex={0}
      onPointerDown={start}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          resize(
            width +
              (e.key === "ArrowRight" ? 16 : -16) * (side === "left" ? 1 : -1),
          );
        }
      }}
    />
  );
  const panel = (
    <aside
      className={`wb-dock ${collapsed ? `wb-rail ${side === "right" ? "wb-right-rail" : ""}` : ""}`}
      aria-label={`${title} panel`}
      style={collapsed ? undefined : { width }}
    >
      {collapsed ? (
        <>
          <button
            className="wb-button wb-icon"
            aria-label={`Expand ${title} panel`}
            onClick={onToggle}
          >
            <Icon size={16} />
          </button>
          <span className="wb-rail-label">{title}</span>
        </>
      ) : (
        <>
          <header className="wb-dock-header">
            {tabs.length ? (
              <div role="tablist" aria-label={`${title} views`}>
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    role="tab"
                    aria-selected={activeTab === t.id}
                    onClick={() => onTabChange(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="wb-dock-title">{title}</span>
            )}
            <button
              className="wb-button wb-icon"
              style={{ marginLeft: "auto" }}
              aria-label={`Collapse ${title} panel`}
              onClick={onToggle}
            >
              <Icon size={15} />
            </button>
          </header>
          <div className="wb-dock-content">{children}</div>
        </>
      )}
    </aside>
  );
  return side === "left" ? (
    <>
      {panel}
      {splitter}
    </>
  ) : (
    <>
      {splitter}
      {panel}
    </>
  );
}
