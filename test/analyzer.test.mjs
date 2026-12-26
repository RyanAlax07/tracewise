import test from "node:test";
import assert from "node:assert/strict";
import { localAnalyze } from "../lib/analyzer.mjs";

test("classifies a TypeError and extracts JavaScript stack frames", () => {
  const result = localAnalyze(`TypeError: Cannot read properties of undefined (reading 'id')
    at renderUser (/app/src/user.js:18:22)`);

  assert.equal(result.mode, "local");
  assert.match(result.summary, /property from a value/);
  assert.equal(result.frames[0].function, "renderUser");
  assert.equal(result.frames[0].file, "/app/src/user.js");
  assert.equal(result.frames[0].line, 18);
  assert.equal(result.frames[0].column, 22);
});

test("recognizes Python frames and module lookup failures", () => {
  const result = localAnalyze(`ModuleNotFoundError: No module named 'requests'
  File "/app/main.py", line 12, in run`);

  assert.match(result.summary, /could not locate a module/);
  assert.equal(result.frames[0].function, "run");
  assert.equal(result.frames[0].line, 12);
});

test("uses cautious guidance for an unrecognized trace", () => {
  const result = localAnalyze("Something unusual happened");

  assert.match(result.summary, /could not confidently classify/);
  assert.ok(result.nextSteps.length > 0);
  assert.equal(result.frames.length, 0);
});
