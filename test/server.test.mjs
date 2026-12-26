import test from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../server.mjs";

async function withServer(run) {
  const server = createServer({ aiApiKey: "" });
  await new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("serves the app with security headers and reports local mode", async () => {
  await withServer(async (base) => {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-security-policy"), /default-src 'self'/);
    assert.match(await page.text(), /The error is loud/);

    const health = await fetch(`${base}/api/health`);
    assert.deepEqual(await health.json(), { ok: true, aiEnabled: false });
  });
});

test("analyzes valid JSON locally and rejects malformed requests", async () => {
  await withServer(async (base) => {
    const good = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stackTrace: "ReferenceError: missingName is not defined" }),
    });
    assert.equal(good.status, 200);
    assert.equal((await good.json()).mode, "local");

    const bad = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{",
    });
    assert.equal(bad.status, 400);
  });
});

test("rejects empty traces and refuses hidden files", async () => {
  await withServer(async (base) => {
    const empty = await fetch(`${base}/api/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ stackTrace: "  " }),
    });
    assert.equal(empty.status, 400);

    const hidden = await fetch(`${base}/.env`);
    assert.equal(hidden.status, 404);
  });
});
