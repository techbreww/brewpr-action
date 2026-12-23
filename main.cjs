"use strict";
const { createHash } = require("node:crypto");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const { join, dirname } = require("node:path");

const url = "https://github.com/techbreww/brewpr-action/releases/download/v0.1.0/brewpr-linux-x64";
const expected = "bfcdbed066e3d1439cb6e451c33317570f364ffa3e45e3cfc9d2b5a8712ca926";

async function run(post = false) {
  if (process.platform !== "linux" || process.arch !== "x64") {
    throw new Error("BrewPR requires a Linux x64 runner");
  }
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error("BrewPR download failed (HTTP " + response.status + ")");
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== expected) {
    throw new Error("BrewPR runner checksum mismatch");
  }
  const dir = mkdtempSync(join(tmpdir(), "brewpr-"));
  try {
    const path = join(dir, "runner");
    writeFileSync(path, bytes, { mode: 0o700, flag: "wx" });
    const result = spawnSync(path, post ? ["--post"] : [], {
      cwd: dir,
      stdio: "inherit",
      env: {
        ...process.env,
        PATH: dirname(process.execPath) + ":" + process.env.PATH,
        PULLFROG_NODE: process.execPath,
      },
    });
    if (result.error || result.status !== 0) throw new Error("BrewPR runner failed");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

module.exports = run;
if (require.main === module) {
  run().catch((error) => {
    console.error("::error::" + error.message);
    process.exitCode = 1;
  });
}
