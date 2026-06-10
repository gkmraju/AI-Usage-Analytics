import http from "node:http";
import { UsageCollector } from "./collector.js";
import { isAllowedOrigin, loadLocalApiAuth, requestToken, tokenMatches } from "./auth.js";

const host = process.env.AI_USAGE_ANALYTICS_HOST ?? "127.0.0.1";
const port = Number(process.env.AI_USAGE_ANALYTICS_PORT ?? 43142);
const scanIntervalMs = Number(process.env.AI_USAGE_ANALYTICS_SCAN_MS ?? 5000);
const codexLogRoots = (process.env.AI_USAGE_ANALYTICS_CODEX_LOG_ROOTS ?? "")
  .split(";")
  .map((value) => value.trim())
  .filter(Boolean);

const collector = new UsageCollector(scanIntervalMs, codexLogRoots);
const auth = await loadLocalApiAuth();

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${host}:${port}`);
  const origin = Array.isArray(request.headers.origin) ? request.headers.origin[0] : request.headers.origin;

  setCorsHeaders(response, origin);

  if (request.method === "OPTIONS") {
    if (!isAllowedOrigin(origin)) {
      sendJson(response, { error: "Origin not allowed" }, 403);
      return;
    }
    response.writeHead(204);
    response.end();
    return;
  }

  try {
    if (!isAllowedOrigin(origin)) {
      sendJson(response, { error: "Origin not allowed" }, 403);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/health") {
      const authenticated = tokenMatches(auth.token, requestToken(request, url));
      sendJson(response, authenticated ? { ok: true, authRequired: true, ...collector.status() } : { ok: true, authRequired: true });
      return;
    }

    if (!tokenMatches(auth.token, requestToken(request, url))) {
      sendJson(response, { error: "Unauthorized", message: "Set Authorization: Bearer <token> or X-AI-Usage-Token." }, 401);
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/summary") {
      sendJson(response, collector.summary());
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/events") {
      sendJson(response, collector.events());
      return;
    }

    if (request.method === "GET" && url.pathname === "/api/export.csv") {
      response.writeHead(200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=\"ai-usage-analytics.csv\""
      });
      response.end(collector.csv());
      return;
    }

    sendJson(response, { error: "Not found" }, 404);
  } catch (error) {
    sendJson(response, { error: error instanceof Error ? error.message : String(error) }, 500);
  }
});

await collector.start();

server.listen(port, host, () => {
  console.log(`AI Usage Analytics local service listening on http://${host}:${port}`);
  if (auth.tokenFile) {
    console.log(`Local API token file: ${auth.tokenFile}`);
    if (auth.created) {
      console.log("Created a new local API token. Paste it into the desktop preview or browser extension options.");
    }
  } else {
    console.log("Local API token loaded from AI_USAGE_ANALYTICS_TOKEN.");
  }
});

function sendJson(response: http.ServerResponse, data: unknown, status = 200): void {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data, null, 2));
}

function setCorsHeaders(response: http.ServerResponse, origin: string | undefined): void {
  if (origin && isAllowedOrigin(origin)) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Vary", "Origin");
  }
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept, Authorization, X-AI-Usage-Token");
  response.setHeader("Cache-Control", "no-store");
}

function shutdown(): void {
  collector.stop();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
