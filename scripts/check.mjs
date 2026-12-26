import { spawnSync } from "node:child_process";

const files = [
  "server.mjs",
  "lib/analyzer.mjs",
  "public/app.js",
  "test/analyzer.test.mjs",
  "test/server.test.mjs",
];

for (const file of files) {
  const result = spawnSync(process.execPath, ["--check", file], { stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const tests = spawnSync(process.execPath, ["--test"], { stdio: "inherit" });
process.exit(tests.status ?? 1);
