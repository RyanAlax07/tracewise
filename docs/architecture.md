# Architecture

Tracewise is a small same-origin web application with no build system or runtime package dependencies.

```text
Browser
  ├── public/index.html + styles.css + app.js
  ├── GET /api/health
  └── POST /api/analyze
        ├── lib/analyzer.mjs local rule engine (default)
        └── configured OpenAI-compatible endpoint (optional)
```

## Request flow

1. The browser submits the trace only after the user activates **Explain this error**.
2. `server.mjs` checks request size, trace length, and an in-memory per-address request limit.
3. With no server-side key, `localAnalyze` returns rule-based guidance and parsed frames.
4. With a key, `providerAnalyze` sends the trace to the operator-configured endpoint with a 15-second timeout.
5. The response is rendered as text using DOM APIs. Nothing is persisted.

## Extension points

- Add deterministic patterns and frame parsers in `lib/analyzer.mjs`.
- Keep provider-specific settings on the server; never accept a provider URL from the browser.
- Add behavior tests under `test/`, including privacy and failure cases.
- Keep generated explanations explicitly uncertain and easy to verify.

## Deliberate trade-offs

- The local analyzer is deliberately heuristic and explains only common cases.
- The in-memory rate limit resets on restart and is not shared between processes.
- There is no authentication, durable storage, or production multi-tenant support.
- The provider adapter targets chat-completions-compatible APIs rather than every AI API.
