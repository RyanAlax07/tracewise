import { createServer as createHttpServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { localAnalyze, providerAnalyze } from "./lib/analyzer.mjs";

const ROOT = fileURLToPath(new URL(".", import.meta.url));
const PUBLIC_DIR = resolve(ROOT, "public");
const MAX_BODY_BYTES = 24_000;
const MAX_TRACE_LENGTH = 12_000;
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 20;

const CONTENT_TYPES = new Map([
  [".css", "text/css; charset=utf-8"],
  [".html", "text/html; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".svg", "image/svg+xml"],
]);

function json(res, status, body) {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(payload);
}

async function readJson(req) {
  const chunks = [];
  let size = 0;

  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request body is too large.");
      error.status = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.status = 400;
    throw error;
  }
}

function createRateLimiter() {
  const clients = new Map();

  return (address) => {
    const now = Date.now();
    const key = address || "unknown";
    let entry = clients.get(key);

    if (!entry || now - entry.startedAt >= WINDOW_MS) {
      entry = { startedAt: now, count: 0 };
      clients.set(key, entry);
    }

    entry.count += 1;
    if (clients.size > 1_000) {
      for (const [client, state] of clients) {
        if (now - state.startedAt >= WINDOW_MS) clients.delete(client);
      }
    }
    return entry.count <= MAX_REQUESTS_PER_WINDOW;
  };
}

function securityHeaders(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
  );
}

async function serveStatic(pathname, res) {
  let decoded;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  if (decoded.includes("\0") || decoded.split("/").some((part) => part.startsWith("."))) {
    return false;
  }

  const relative = decoded === "/" ? "index.html" : decoded.slice(1);
  const filePath = resolve(join(PUBLIC_DIR, relative));
  if (!filePath.startsWith(`${PUBLIC_DIR}${sep}`)) return false;

  let contents;
  try {
    contents = await readFile(filePath);
  } catch {
    return false;
  }

  res.writeHead(200, {
    "Content-Type": CONTENT_TYPES.get(extname(filePath)) ?? "application/octet-stream",
    "Cache-Control": "no-cache",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(contents);
  return true;
}

export function createServer({ aiApiKey = process.env.AI_API_KEY ?? "", aiBaseUrl = process.env.AI_BASE_URL, aiModel = process.env.AI_MODEL } = {}) {
  const rateLimit = createRateLimiter();

  return createHttpServer(async (req, res) => {
    securityHeaders(res);

    let pathname;
    try {
      pathname = new URL(req.url, "http://localhost").pathname;
    } catch {
      return json(res, 400, { error: "Invalid request URL." });
    }

    if (req.method === "GET" && pathname === "/api/health") {
      return json(res, 200, { ok: true, aiEnabled: Boolean(aiApiKey) });
    }

    if (req.method === "POST" && pathname === "/api/analyze") {
      if (!rateLimit(req.socket.remoteAddress)) {
        return json(res, 429, { error: "Too many requests. Wait a minute and try again." });
      }

      try {
        const body = await readJson(req);
        if (!body || typeof body.stackTrace !== "string" || !body.stackTrace.trim()) {
          return json(res, 400, { error: "Add a stack trace before analyzing." });
        }
        if (body.stackTrace.length > MAX_TRACE_LENGTH) {
          return json(res, 413, { error: `Stack traces are limited to ${MAX_TRACE_LENGTH.toLocaleString()} characters.` });
        }

        const result = aiApiKey
          ? await providerAnalyze(body.stackTrace, { apiKey: aiApiKey, baseUrl: aiBaseUrl, model: aiModel })
          : localAnalyze(body.stackTrace);
        return json(res, 200, result);
      } catch (error) {
        if (error.status) return json(res, error.status, { error: error.message });
        console.error(`Analysis failed: ${error.message}`);
        return json(res, 502, { error: "Analysis failed. Check the provider configuration and try again." });
      }
    }

    if (req.method === "GET" || req.method === "HEAD") {
      const served = await serveStatic(pathname, res);
      if (served) return;
    }

    return json(res, 404, { error: "Not found." });
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number.parseInt(process.env.PORT ?? "3000", 10);
  const host = process.env.HOST ?? "127.0.0.1";
  if (!Number.isInteger(port) || port < 0 || port > 65_535) {
    console.error("PORT must be an integer between 0 and 65535.");
    process.exitCode = 1;
  } else {
    const server = createServer();
    server.listen(port, host, () => {
      const address = server.address();
      console.log(`Tracewise is ready at http://${host}:${address.port}`);
      console.log(`Analysis mode: ${process.env.AI_API_KEY ? "AI-assisted" : "local"}`);
    });
    server.on("error", (error) => {
      console.error(`Could not start Tracewise: ${error.message}`);
      process.exitCode = 1;
    });
  }
}
