# Browser Extension

The browser extension is for users who want AI Usage Analytics inside their existing browser toolbar.

It is a companion UI, not the log reader. Browser extensions cannot safely read arbitrary local files like Claude, Copilot, or Codex logs. The extension keeps permissions narrow and talks only to a local endpoint on this computer.

## Build

```bash
corepack pnpm build:browser
```

## Load In Chrome, Edge, Brave, Or Comet

1. Open the browser extensions page:
   - Chrome: `chrome://extensions`
   - Edge: `edge://extensions`
   - Brave: `brave://extensions`
   - Comet: use its Chromium extensions page if supported
2. Enable developer mode.
3. Select **Load unpacked**.
4. Choose `apps/browser-extension/dist`.

## Local API

The popup reads:

```text
http://127.0.0.1:43142/api/summary
```

If that endpoint is unavailable, the popup shows mock preview data and marks itself as offline. The endpoint can be changed from the extension options page.

## Privacy

- No telemetry.
- No cloud sync.
- No prompt or code previews.
- Only `storage`, `http://127.0.0.1/*`, and `http://localhost/*` permissions.
