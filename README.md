# AI Usage Analytics

**Local-first usage analytics for AI coding assistants.**

Track estimated tokens, cost, quota balance, context usage, sessions, and project-level AI activity from Codex, Claude Code, and GitHub Copilot without sending your logs to any server.

[![MIT License](https://img.shields.io/badge/license-MIT-0ea5e9)](LICENSE)
![Local First](https://img.shields.io/badge/privacy-local--first-22c55e)
![No Telemetry](https://img.shields.io/badge/telemetry-none-111827)
![TypeScript Strict](https://img.shields.io/badge/TypeScript-strict-3178c6)
![Desktop + IDE + Browser](https://img.shields.io/badge/surfaces-desktop%20%7C%20VS%20Code%20%7C%20browser-8b5cf6)

> Cost, token, context, and quota values are estimates derived from local logs and configured rates unless a provider exposes official local usage metadata. Official billing may differ.

## Why It Matters

AI coding assistants are now part of the workstation, but usage is scattered across local sessions, debug logs, provider UIs, and projects. AI Usage Analytics gives developers a private, real-time control panel for understanding where their AI time, tokens, and budgets are going.

No hosted backend. No telemetry. No prompt or code preview collection by default.

## What It Shows

| Metric | Description |
| --- | --- |
| Tokens today, week, month | Aggregated from local assistant logs |
| Estimated cost | Based on editable pricing in `config/pricing.json` |
| Codex balance left | Reads local Codex `5h` and `Weekly` remaining windows when available |
| Context window usage | Shows current context pressure from local usage metadata |
| Project leaderboard | See which workspaces consume the most AI usage |
| Provider and model breakdown | Compare Codex, Claude Code, Copilot, and model families |
| Session history | Track usage across local assistant sessions |
| Daily trend chart | Chronological chart with current dates included |
| CSV / JSON export | Export local usage data for your own analysis |

## Screenshots

![Desktop dashboard placeholder](docs/screenshots/desktop-bubble-placeholder.svg)

![VS Code dashboard placeholder](docs/screenshots/vscode-dashboard-placeholder.svg)

## Surfaces

| Surface | Status | Purpose |
| --- | --- | --- |
| Local collector service | Working MVP | Reads local logs and exposes `127.0.0.1` API |
| Browser preview | Working MVP | Opens dashboard in Chrome, Edge, Brave, Comet, Firefox, etc. |
| Tauri desktop app | MVP shell | Floating desktop panel, requires Rust/Tauri prerequisites |
| VS Code extension | Working MVP | Status bar, sidebar dashboard, reset/export/privacy commands |
| Chromium browser extension | Working MVP | Toolbar popup that connects to the local service |

## Architecture

```text
Local assistant logs
  -> provider adapters
  -> normalized usage events
  -> local collector service
  -> SQLite or in-memory fallback
  -> desktop UI, VS Code, browser preview, browser extension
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
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
```

If `pnpm` is not globally available, use `corepack pnpm <command>`.

## Validation

Run the same project gates used by pull-request CI:

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm compile:vscode
```

The workspace build covers the local service, shared packages, browser
extension, and Tauri web frontend. `compile:vscode` validates the VS Code
extension separately; building the native Tauri installer still requires the
platform-specific Rust and WebView prerequisites described below.

## Run Realtime Dashboard In Any Browser

Terminal 1:

```bash
pnpm dev:service
```

Terminal 2:

```bash
cd apps/desktop-tauri
pnpm dev
```

Open:

```text
http://127.0.0.1:1420/?token=PASTE_LOCAL_TOKEN
```

The UI reads live local summaries from:

```text
http://127.0.0.1:43142/api/summary
```

The local service writes an API token to:

```text
~/.ai-usage-analytics/token
```

Paste that token into the dashboard URL once. The browser preview stores it in local storage and removes it from the address bar.

Useful local endpoints:

- `http://127.0.0.1:43142/api/health`
- `http://127.0.0.1:43142/api/summary` with `Authorization: Bearer <token>` or `X-AI-Usage-Token`
- `http://127.0.0.1:43142/api/events` with `Authorization: Bearer <token>` or `X-AI-Usage-Token`
- `http://127.0.0.1:43142/api/export.csv` with `Authorization: Bearer <token>` or `X-AI-Usage-Token`

## Run The Desktop App

```bash
pnpm dev:desktop
```

Tauri requires Rust/Cargo and platform WebView prerequisites. On Windows:

```powershell
winget install Rustlang.Rustup
```

## Browser Extension

Build:

```bash
pnpm build:browser
```

Load `apps/browser-extension/dist` as an unpacked extension:

1. Open `chrome://extensions`, `edge://extensions`, `brave://extensions`, or the equivalent page in Comet.
2. Enable developer mode.
3. Choose **Load unpacked**.
4. Select `apps/browser-extension/dist`.

The browser extension is a companion UI. Browsers cannot safely read arbitrary local assistant logs, so the extension talks only to the local service at `127.0.0.1`.

Open the extension options and paste the same token from `~/.ai-usage-analytics/token`. The token is stored in browser extension storage and sent only to the configured local endpoint.

## VS Code Extension

Build:

```bash
pnpm compile:vscode
pnpm package:vscode
```

Commands:

- `AI Usage: Open Dashboard`
- `AI Usage: Reset Local Cache`
- `AI Usage: Export CSV`
- `AI Usage: Privacy Mode`

## Provider Support

| Provider | MVP support |
| --- | --- |
| Codex / Codex Desktop | Parses local session JSONL token events and quota windows |
| Claude Code | Discovers `.claude` JSONL/session logs and normalizes usage events |
| GitHub Copilot Chat | Parses VS Code Copilot Chat debug JSONL/text logs where available |

Known local paths are discovered from the current user profile and platform application data folders. No personal path is hardcoded.

## Pricing

Edit [config/pricing.json](config/pricing.json):

- `inputPerMillion`
- `outputPerMillion`
- `cachedPerMillion`
- `monthlyQuotaTokens`
- `dailyBudget`

Unknown models fall back to the provider's configured default rate so cost remains visible as an estimate.

## Privacy Promise

- Local logs stay local.
- No telemetry client.
- No hosted backend.
- No prompt/code preview storage by default.
- Browser extension only uses local endpoint permissions.
- Local HTTP API binds to `127.0.0.1`, rejects non-local web origins, and requires a local token for usage data.
- Local SQLite/cache files are ignored by Git.

## Current Caveats

- `better-sqlite3` needs native install scripts enabled. If native bindings are unavailable, the collector falls back to in-memory storage.
- Provider log formats can change. Adapters are intentionally modular so new formats can be added quickly.
- Cost and quota calculations are estimates unless the provider exposes official local usage metadata.

## Contributing

Pull requests are welcome. Good first areas:

- Add provider fixtures for more Codex, Claude Code, and Copilot log variants.
- Improve pricing presets.
- Add packaged desktop installers.
- Add richer chart filters and date range controls.

## License

MIT
