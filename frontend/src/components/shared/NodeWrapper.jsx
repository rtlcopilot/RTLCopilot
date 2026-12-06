import { X } from "lucide-react";
import React, { useLayoutEffect, useRef } from "react";
import { GRID } from "../../workbench/placement.mjs";
import { T, nodeBox, deleteBtnStyle } from "../../constants";

const NodeWrapper = ({
  children,
  data,
  id,
  showWidth = true,
  customStyle = nodeBox,
}) => {
  const needsIterations = [
    "sine_cos",
    "arctan",
    "sinh_cosh",
    "tanh",
    "exp",
    "ln",
    "sqrt",
  ].includes(data.op);

  // Round the block's outer size up to whole grid cells so blocks tile the grid.
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    // Pin rows: 20px tall with their centres on grid rows, so pins line up across blocks.
    const alignPinRows = () => {
      const rows = [];
      el.querySelectorAll(".react-flow__handle").forEach((h) => {
        const row = h.parentElement;
        if (row === el || h.style.top || row.closest(".rtl-state-symbol") || rows.includes(row)) return;
        rows.push(row);
      });
      rows.forEach((row) => {
        row.style.marginTop = "";
        row.style.minHeight = `${GRID}px`;
        const parent = row.parentElement;
        if (!parent) return;
        parent.style.gap = "0px";
        // Side-by-side pin rows must not stretch to each other's height, or their centres drift.
        if (getComputedStyle(parent).flexDirection === "row") parent.style.alignItems = "flex-start";
      });
      const bt = el.clientTop;
      rows.forEach((row) => {
        const er = el.getBoundingClientRect();
        const rr = row.getBoundingClientRect();
        const z = er.width / el.offsetWidth || 1;
        const centre = (rr.top + rr.height / 2 - er.top) / z - bt;
        const gap = (GRID - (centre % GRID)) % GRID;
        if (gap > 0.5 && gap < GRID - 0.5) row.style.marginTop = `${gap}px`;
      });
    };
    const fit = () => {
      alignPinRows();
      el.style.minHeight = "";
      el.style.minWidth = customStyle.minWidth || "";
      const cs = getComputedStyle(el);
      const extraW = el.offsetWidth - parseFloat(cs.width);
      const extraH = el.offsetHeight - parseFloat(cs.height);
      const cap = parseFloat(cs.maxWidth); // NaN when "none"
      const outer = Math.ceil(el.offsetWidth / GRID) * GRID;
      const w = (Number.isFinite(cap) ? Math.min(outer, Math.floor((cap + extraW) / GRID) * GRID) : outer) - extraW;
      const h = Math.ceil(el.offsetHeight / GRID) * GRID - extraH;
      el.style.minWidth = `${w}px`;
      el.style.minHeight = `${h}px`;
    };
    fit();
    let last = `${el.offsetWidth}x${el.offsetHeight}`;
    const ro = new ResizeObserver(() => {
      const now = `${el.offsetWidth}x${el.offsetHeight}`;
      if (now === last) return;
      fit();
      last = `${el.offsetWidth}x${el.offsetHeight}`;
    });
    ro.observe(el);
    return () => ro.disconnect();
    // Re-fit when content that changes block size changes; ResizeObserver covers the rest.
  }, [data, customStyle.minWidth]);

  return (
    <div ref={ref} className="rtl-component" style={{ ...customStyle, position: "relative" }}>
      <button aria-label="Delete block"
        style={deleteBtnStyle}
        onClick={(e) => {
          e.stopPropagation();
          if (data.onDelete) data.onDelete(id);
        }}
      >
        <X size={12} strokeWidth={2.5} aria-hidden="true" />
      </button>
      {children}

      {showWidth && (
        <div
          style={{
            marginTop: "8px",
            borderTop: `1px solid ${T.border1}`,
            paddingTop: "5px",
            fontSize: "10px",
            color: T.textSecondary,
          }}
        >
          Width:{" "}
          <input
            type="text"
            value={data.width ?? ""}
            onChange={(e) => data.setWidth?.(e.target.value)}
            style={{
              width: "45px",
              textAlign: "center",
              background: T.bg2,
              border: `1px solid ${T.border2}`,
              color: T.blue,
              borderRadius: T.r4,
            }}
          />
          {needsIterations && (
            <div style={{ marginTop: "4px" }}>
              Iter:{" "}
              <input
                type="text"
                value={data.iterations}
                onChange={(e) => data.setIterations?.(e.target.value)}
                style={{
                  width: "30px",
                  textAlign: "center",
                  background: T.bg2,
                  border: `1px solid ${T.border2}`,
                  color: T.blue,
                  borderRadius: T.r4,
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NodeWrapper;
