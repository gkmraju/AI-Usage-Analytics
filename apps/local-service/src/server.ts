import http from "node:http";
import { UsageCollector } from "./collector.js";

const host = process.env.AI_USAGE_ANALYTICS_HOST ?? "127.0.0.1";
const port = Number(process.env.AI_USAGE_ANALYTICS_PORT ?? 43142);
const scanIntervalMs = Number(process.env.AI_USAGE_ANALYTICS_SCAN_MS ?? 5000);
const codexLogRoots = (process.env.AI_USAGE_ANALYTICS_CODEX_LOG_ROOTS ?? "")
  .split(";")
  .map((value) => value.trim())
  .filter(Boolean);

const collector = new UsageCollector(scanIntervalMs, codexLogRoots);

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://${host}:${port}`);

  setCorsHeaders(response);

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  try {
    if (request.method === "GET" && url.pathname === "/api/health") {
      sendJson(response, { ok: true, ...collector.status() });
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
});

function sendJson(response: http.ServerResponse, data: unknown, status = 200): void {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(data, null, 2));
}

function setCorsHeaders(response: http.ServerResponse): void {
  response.setHeader("Access-Control-Allow-Origin", "*");
  response.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type, Accept");
  response.setHeader("Cache-Control", "no-store");
}

function shutdown(): void {
  collector.stop();
  server.close(() => process.exit(0));
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
