import test from "node:test";
import assert from "node:assert/strict";
import { createCommands, executeCommand } from "../src/workbench/commands.mjs";
test("disabled simulation explains the prerequisite and never invokes the handler", async () => {
  let called = 0;
  const commands = createCommands({
    handlers: { simulate: () => called++ },
    capabilities: { tbReady: false },
  });
  const r = await executeCommand(commands, "simulate");
  assert.equal(r.executed, false);
  assert.match(r.reason, /testbench/i);
  assert.equal(called, 0);
});
test("unknown commands are explained", async () => {
  assert.deepEqual(await executeCommand([], "missing"), {
    executed: false,
    reason: "Command unavailable.",
  });
});
test("save and RTL invoke the existing handlers exactly once", async () => {
  let saved = 0,
    generated = 0;
  const commands = createCommands({
    handlers: { save: async () => saved++, rtl: async () => generated++ },
    capabilities: { hasNodes: true, canSave: true },
  });
  assert.equal((await executeCommand(commands, "save")).executed, true);
  assert.equal((await executeCommand(commands, "rtl")).executed, true);
  assert.equal(saved, 1);
  assert.equal(generated, 1);
});
test("saving and active tasks cannot be duplicated through search", async () => {
  const commands = createCommands({
    handlers: { save: () => {} },
    capabilities: { canSave: true, isSaving: true },
  });
  assert.equal((await executeCommand(commands, "save")).executed, false);
});

test("search accepts command IDs as well as displayed labels", async () => {
  const { filterCommands } = await import("../src/workbench/commands.mjs");
  const commands = createCommands({
    handlers: { simulate: () => {} },
    capabilities: {},
  });
  assert.equal(filterCommands(commands, "simulate")[0].id, "simulate");
  assert.equal(filterCommands(commands, "RUN SIMULATION")[0].id, "simulate");
});

test("global shortcuts never fire behind an open modal", async () => {
  const { shouldHandleShortcut } =
    await import("../src/workbench/commands.mjs");
  for (const key of ["k", "s"]) {
    assert.equal(shouldHandleShortcut({ key, ctrlKey: true }, true), false);
    assert.equal(shouldHandleShortcut({ key, ctrlKey: true }, false), true);
  }
  assert.equal(shouldHandleShortcut({ key: "s" }, false), false);
});
test("export needs current output; undo/redo follow history capability", async () => {
  let exported = 0;
  const base = { handlers: { export: () => exported++, undo() {}, redo() {} } };
  let cmds = createCommands({ ...base, capabilities: { exportReady: false, exportReason: "RTL is out of date." } });
  const r = await executeCommand(cmds, "export");
  assert.equal(r.executed, false);
  assert.match(r.reason, /out of date/);
  assert.equal(exported, 0);
  cmds = createCommands({ ...base, capabilities: { exportReady: true, canUndo: true } });
  assert.equal((await executeCommand(cmds, "export")).executed, true);
  assert.equal((await executeCommand(cmds, "undo")).executed, true);
  assert.equal((await executeCommand(cmds, "redo")).executed, false);
});
