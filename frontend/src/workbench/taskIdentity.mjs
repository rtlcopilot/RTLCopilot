// Request ordering: a result may be published only if its ticket is still the
// latest of its kind, the project session is unchanged, and every captured input
// (graph revision, fingerprints) still matches. Undo changes the revision, so it
// never restores a superseded ticket's authority.

export function createTaskRegistry() {
  let nextId = 0;
  const latest = new Map();
  return {
    begin(projectSession, kind, inputs = {}) {
      const ticket = { id: ++nextId, kind, projectSession, inputs: { ...inputs } };
      latest.set(kind, ticket.id);
      return ticket;
    },
    isLatest(ticket, { projectSession, inputs = {} } = {}) {
      if (!ticket || latest.get(ticket.kind) !== ticket.id) return false;
      if (ticket.projectSession !== projectSession) return false;
      return Object.keys(ticket.inputs).every((k) => ticket.inputs[k] === inputs[k]);
    },
    invalidateProject() {
      latest.clear();
    },
  };
}
