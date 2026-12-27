#!/usr/bin/env node

// Lists the test files explicitly: `node --test frontend/test/*.test.mjs` relies
// on the shell expanding the glob, which Windows shells do not do on Node 20.
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const root = path.resolve(__dirname, "..");
const testDir = path.join(root, "frontend", "test");
const files = fs.readdirSync(testDir)
  .filter((name) => name.endsWith(".test.mjs"))
  .sort()
  .map((name) => path.join(testDir, name));

if (!files.length) {
  console.error(`No frontend tests found in ${testDir}`);
  process.exit(1);
}

const result = spawnSync(process.execPath, ["--test", ...files], {
  cwd: root,
  stdio: "inherit",
  shell: false,
});
process.exitCode = result.status ?? 1;
