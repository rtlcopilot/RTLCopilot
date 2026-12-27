import test from "node:test";
import assert from "node:assert/strict";
import {
  readPreferences,
  writePreferences,
} from "../src/workbench/preferences.mjs";
const storage = (value) => ({ getItem: () => value, setItem: () => {} });
test("fresh installs use Light and the design dock dimensions", () => {
  assert.deepEqual(readPreferences(storage(null)), {
    theme: "light",
    leftWidth: 248,
    rightWidth: 304,
    bottomHeight: 192,
    leftCollapsed: false,
    rightCollapsed: false, snapToGrid: true, showGrid: false,
  });
});
test("invalid or unavailable preferences recover without blocking the app", () => {
  assert.equal(readPreferences(storage("{")).theme, "light");
  assert.equal(readPreferences(storage('{"theme":"neon"}')).theme, "light");
  assert.equal(
    readPreferences({
      getItem() {
        throw Error("denied");
      },
    }).theme,
    "light",
  );
});
test("dock preferences are bounded and field types are checked", () => {
  const p = readPreferences(
    storage(
      JSON.stringify({
        theme: "dark",
        leftWidth: 9999,
        rightWidth: -2,
        bottomHeight: 0,
        leftCollapsed: "false",
      }),
    ),
  );
  assert.equal(p.theme, "dark");
  assert.equal(p.leftWidth, 360);
  assert.equal(p.rightWidth, 280);
  assert.equal(p.bottomHeight, 120);
  assert.equal(p.leftCollapsed, false);
});
test("writes round trip and denied writes report failure", () => {
  let saved;
  const s = {
    getItem: () => saved,
    setItem: (_, v) => {
      saved = v;
    },
  };
  assert.deepEqual(writePreferences(s, { theme: "dark" }), { ok: true });
  assert.equal(readPreferences(s).theme, "dark");
  assert.deepEqual(
    writePreferences(
      {
        setItem() {
          throw Error("quota");
        },
      },
      {},
    ),
    { ok: false },
  );
});
