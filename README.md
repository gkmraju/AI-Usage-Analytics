# AI Usage Analytics

**Local-first analytics for AI coding assistants.** Track estimated token usage, cost, quota, context pressure, and project-level activity from Codex, Claude Code, and GitHub Copilot without sending logs anywhere.

![License](https://img.shields.io/badge/license-MIT-0ea5e9)
![Local first](https://img.shields.io/badge/privacy-local--first-22c55e)
![No telemetry](https://img.shields.io/badge/telemetry-none-111827)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)

> Cost and quota are estimates based on local logs and configured rates. Official billing may differ.

## Why This Exists

AI coding tools are becoming part of the developer workstation, but usage is scattered across sessions, logs, providers, and projects. AI Usage Analytics turns those local traces into one private dashboard you can actually understand.

No cloud account. No hosted backend. No prompt/code previews by default.

## Screenshots

![Desktop dashboard placeholder](docs/screenshots/desktop-bubble-placeholder.svg)

![VS Code dashboard placeholder](docs/screenshots/vscode-dashboard-placeholder.svg)

## What You Get

- Floating Tauri desktop panel with compact and expanded dashboard states.
- VS Code status bar: `AI: 124k tok | $2.40 | 38% quota`.
- VS Code sidebar dashboard and CSV export.
- Chromium browser extension popup for Chrome, Edge, Brave, Comet, and compatible browsers.
- Claude Code, GitHub Copilot Chat, and configurable Codex provider adapters.
- SQLite local cache.
- Daily trend, project leaderboard, provider/model breakdowns, session history, context usage, and quota estimates.
- Mock logs and parser unit tests.

## Architecture

```text
Local assistant logs
  -> provider adapters
  -> normalized usage events
  -> pricing and quota estimates
  -> local SQLite
  -> desktop app, VS Code extension, browser extension
```

```text
ai-usage-analytics/
  apps/
    browser-extension/
    desktop-tauri/
    local-service/
    vscode-extension/
  packages/
    core/
    providers/
    db/
    ui/
  config/
    pricing.json
  docs/
  mock-logs/
```

## Quick Start

```bash
corepack enable
pnpm install
pnpm typecheck
pnpm test
```

If pnpm is not globally available yet, use `corepack pnpm <command>`.

## Run The Browser Preview

Start the local collector in one terminal:

```bash
pnpm dev:service
```

Start the UI preview in another terminal:

```bash
cd apps/desktop-tauri
pnpm dev
```

Open:

```text
http://127.0.0.1:1420/
```

This runs in any local browser on the same machine. When the collector is online, the preview reads live summaries from `http://127.0.0.1:43142/api/summary`; otherwise it falls back to mock preview data.

Local API endpoints:

- `http://127.0.0.1:43142/api/health`
- `http://127.0.0.1:43142/api/summary`
- `http://127.0.0.1:43142/api/events`
- `http://127.0.0.1:43142/api/export.csv`

## Run The Desktop App

```bash
pnpm dev:desktop
```

Tauri requires Rust/Cargo and platform WebView prerequisites. On Windows, install Rust first:

```powershell
winget install Rustlang.Rustup
```

## Build The Browser Extension

```bash
pnpm build:browser
```

Load `apps/browser-extension/dist` as an unpacked extension:

1. Open `chrome://extensions`, `edge://extensions`, `brave://extensions`, or the equivalent page in Comet.
2. Enable developer mode.
3. Choose **Load unpacked**.
4. Select `apps/browser-extension/dist`.

The browser extension is a companion UI. Browser extensions cannot safely read arbitrary local log files, so it reads from a local endpoint when the local service is running and falls back to mock preview data otherwise.

## Build The VS Code Extension

```bash
pnpm compile:vscode
pnpm package:vscode
```

Commands:

- `AI Usage: Open Dashboard`
- `AI Usage: Reset Local Cache`
- `AI Usage: Export CSV`
- `AI Usage: Privacy Mode`

## Provider Log Discovery

- Claude Code: searches `.claude` under the current user home and common `projects` / `sessions` folders.
- GitHub Copilot Chat: searches VS Code logs under platform-specific application data folders for files such as `GitHub.copilot-chat/main.jsonl`.
- Codex: adapter-based and configurable. Defaults search `.codex/logs` and `.codex/sessions` under the current user home.

No user path is hardcoded. Discovery is built from environment and home-directory APIs.

## Pricing

Edit [config/pricing.json](config/pricing.json) to change rates, quotas, and budgets:

- `inputPerMillion`
- `outputPerMillion`
- `cachedPerMillion`
- `monthlyQuotaTokens`
- `dailyBudget`

## Privacy Promise

- Local logs stay local.
- No telemetry.
- No hosted backend.
- Prompt and code previews are disabled by default.
- Local SQLite files are ignored by Git.
- Browser extension permissions are limited to local endpoints and extension storage.

## License

MIT
