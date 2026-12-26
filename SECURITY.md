# Security and privacy

## Data handling

- Tracewise does not store stack traces, analysis results, or user accounts.
- Local mode uses deterministic rules and does not make external model requests.
- If `AI_API_KEY` is configured, submitted traces are sent to the configured `AI_BASE_URL`. Review and redact them before submitting.
- The API key stays on the server and is never returned by `/api/health` or sent to the browser.
- Do not commit `.env` files or credentials.

## Deployment

Tracewise is designed for local use and does not include authentication. Before making an instance reachable by untrusted users, put it behind authentication and a trusted reverse proxy, add persistent rate limiting and monitoring, and configure provider spending limits. The included in-memory limit is per process and is not an access-control mechanism.

Keep the AI endpoint under operator control. `AI_BASE_URL` is read from the server environment, never from a request, to prevent client-directed server-side requests. Use HTTPS for remote providers.

## Reporting a vulnerability

Please do not report exploitable vulnerabilities in public issues. Contact the repository owner privately through GitHub's security advisory feature. Include a clear description, reproduction steps, impact, and any suggested mitigation. Reports will be acknowledged as soon as practical.
