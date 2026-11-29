import React from "react";
export default function WorkbenchShell({
  applicationBar,
  actions,
  left,
  document: content,
  right,
  evidence,
  status,
}) {
  return (
    <div className="wb-shell">
      {applicationBar}
      {actions}
      <main className="wb-body">
        {left}
        <section className="wb-center" aria-label="Design workspace">
          {content}
          {evidence}
        </section>
        {right}
      </main>
      {status}
    </div>
  );
}
