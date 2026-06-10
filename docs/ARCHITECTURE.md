# AI Usage Analytics Architecture

AI Usage Analytics is local-first. Provider adapters discover local log files, parse only append-only additions, normalize events, store aggregates in SQLite, and broadcast compact summaries to the desktop panel, VS Code extension, and browser extension.

```mermaid
flowchart LR
  Logs["Local provider logs"] --> Providers["Provider adapters"]
  Providers --> Core["Normalizer, pricing, quota, privacy"]
  Core --> DB["SQLite database"]
  DB --> Desktop["Tauri floating desktop panel"]
  DB --> VSCode["VS Code status bar and webview"]
  Core --> Export["CSV / JSON export"]
```

## Packages

- `packages/core`: normalized event types, pricing, privacy redaction, metrics, project detection, watcher orchestration.
- `packages/providers`: Claude Code, GitHub Copilot Chat, and configurable Codex adapters.
- `packages/db`: SQLite persistence and export helpers.
- `packages/ui`: shared React dashboard and compact panel components.

## Apps

- `apps/desktop-tauri`: transparent always-on-top desktop bubble and compact dashboard.
- `apps/vscode-extension`: status bar, sidebar webview, commands, and local CSV export.

## Privacy

The app reads local log files and writes a local SQLite cache. It has no telemetry client and no server sync. Prompt and code previews are not stored in the normalized schema. Provider-specific raw fields stay out of SQLite by default.
