# Contributing to Tracewise

Thanks for helping make Tracewise clearer, safer, and more useful. Issues and pull requests for bugs, docs, accessibility, tests, and focused features are welcome.

## Before you start

- Search existing issues and pull requests for related work.
- For a significant feature, open an issue first to agree on scope.
- Keep stack traces and provider credentials out of public reports.

## Development

Requirements: Node.js 20.6+.

```bash
npm run dev
npm run check
```

There are no runtime dependencies or build step. Tests use Node's built-in test runner.

## Pull request checklist

- Explain the user problem and the behavior change.
- Add or update focused tests for behavior changes.
- Run `npm run check`.
- Keep the browser interface keyboard-accessible and usable on narrow screens.
- Avoid collecting or storing traces; do not add third-party scripts without a clear privacy review.
- Never include real credentials, personal data, or proprietary stack traces.

By submitting a contribution, you agree it may be distributed under the repository's MIT license.
