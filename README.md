<div align="center">

# Tracewise

### Understand the error. Find your next step.

Paste a stack trace and get a clear, structured explanation. Start instantly with private, local heuristics—or connect an OpenAI-compatible model when you want AI assistance.

[Quick start](#quick-start) · [Features](#features) · [Configuration](#configuration) · [Security](#security)

![Node.js](https://img.shields.io/badge/Node.js-20.6%2B-43853d?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/runtime%20dependencies-zero-167d68)
![License](https://img.shields.io/badge/license-MIT-5966d9)

</div>

---

## Why Tracewise?

Stack traces are useful to machines and exhausting to everyone else. Tracewise turns familiar runtime errors into a short summary, a likely cause, practical next steps, and the most relevant frames—without pretending a guess is a diagnosis.

- **Useful immediately:** no signup, API key, database, or build step required.
- **Private by default:** local analysis never sends traces to an AI provider.
- **AI when you choose:** configure an OpenAI-compatible endpoint; Tracewise clearly labels when a trace will leave your server.
- **Small and understandable:** plain JavaScript, Node's built-in modules, and zero runtime dependencies.
- **Ready to extend:** tests, CI, Docker support, security headers, request limits, and a documented API.

## Quick start

**Requirements:** Node.js 20.6 or newer.

```bash
git clone https://github.com/RyanAlax07/tracewise.git
cd tracewise
npm start
```

Open [http://localhost:3000](http://localhost:3000). Paste an error or choose a sample from the page. Local mode works immediately.

To enable AI, copy `.env.example` to `.env`, add a key for your chosen provider, and restart:

```bash
cp .env.example .env
# Edit .env, then:
npm start
```

The `.env` file is ignored by Git. **Never commit API keys.**

## Features

- Turns JavaScript, Python, and common network errors into structured summaries.
- Extracts stack frames where recognizable and recommends targeted checks.
- Includes sample errors so the app is useful before you paste anything.
- Copy the analysis or clear it in one click.
- Keeps analysis in memory only; no trace history or database.
- Uses a responsive, keyboard-friendly interface with no third-party scripts.
- Limits trace size, request rate, and AI response time.

## Configuration

All settings are optional. Defaults run locally on port `3000`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `3000` | HTTP port |
| `HOST` | `127.0.0.1` | Listen address; set to `0.0.0.0` in a container |
| `AI_API_KEY` | unset | Enables AI analysis when set |
| `AI_BASE_URL` | `https://api.openai.com/v1/chat/completions` | OpenAI-compatible chat-completions URL |
| `AI_MODEL` | `gpt-4o-mini` | Model name sent to the configured provider |

Tracewise sends a trace to the configured provider **only after the user submits it while AI is enabled**. Configure a compatible local endpoint (for example, one bound to localhost) to keep model requests on your own machine. Provider compatibility varies; use a chat-completions-compatible endpoint.

## API

### `GET /api/health`

Returns whether AI is configured. It never returns the API key or provider URL.

```json
{ "ok": true, "aiEnabled": false }
```

### `POST /api/analyze`

Accepts JSON with one `stackTrace` string, up to 12,000 characters:

```json
{ "stackTrace": "TypeError: Cannot read properties of undefined (reading 'id')\n    at renderUser (app.js:18:22)" }
```

Returns a structured result:

```json
{
  "title": "TypeError: Cannot read properties of undefined (reading 'id')",
  "summary": "A value was undefined when the code tried to read a property from it.",
  "likelyCause": "The value passed to renderUser is missing or was not loaded yet.",
  "nextSteps": ["Check where the value is created and passed in.", "Handle the empty or loading state before reading its properties."],
  "frames": [{ "function": "renderUser", "file": "app.js", "line": 18, "column": 22 }],
  "mode": "local"
}
```

Invalid requests return `400`; oversized requests return `413`; rate-limited clients receive `429`. Provider failures are surfaced as `502`, not silently presented as a successful local analysis.

## Scripts

```bash
npm start       # Start the server
npm run dev     # Restart on server changes
npm test        # Run unit and HTTP integration tests
npm run check   # Syntax-check the project and run tests
```

## Docker

```bash
docker build -t tracewise .
docker run --rm -p 3000:3000 -e HOST=0.0.0.0 tracewise
```

To pass an AI key, provide it at runtime with your platform's secret manager; do not bake it into the image.

## Project layout

```text
.
├── .github/workflows/ci.yml   # Node test matrix
├── docs/                      # Architecture and operations notes
├── lib/analyzer.mjs           # Local heuristics and provider adapter
├── public/                    # Static interface (no build tool)
├── scripts/check.mjs          # Syntax checks and test runner
├── test/                      # Unit and HTTP integration tests
└── server.mjs                 # HTTP server and API
```

## Security and privacy

Read [SECURITY.md](SECURITY.md) before deploying. Tracewise has no authentication; its in-memory rate limit is a modest safeguard, not a substitute for access control. Do not expose an AI-enabled instance to the public internet without adding authentication, monitoring, and provider-cost controls. Stack traces can contain secrets and personal data—review or redact them before submitting.

## Contributing

Bug reports, docs fixes, test cases, and focused features are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) and open an issue before large changes.

## License

MIT. See [LICENSE](LICENSE).
