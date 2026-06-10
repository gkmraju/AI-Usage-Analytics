import fs from "node:fs";
import path from "node:path";
import Database from "better-sqlite3";
import type { Database as DatabaseType } from "better-sqlite3";
import type { UsageEvent } from "@ai-usage-bubble/core";

export class UsageStore {
  private readonly db: DatabaseType;

  constructor(dbPath: string) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    this.db.pragma("synchronous = NORMAL");
    this.migrate();
  }

  insertEvents(events: UsageEvent[]): void {
    if (events.length === 0) {
      return;
    }

    const insert = this.db.prepare(`
      INSERT OR IGNORE INTO usage_events (
        event_hash, provider, project_path, session_id, model, timestamp,
        input_tokens, output_tokens, cached_tokens, total_tokens, estimated_cost,
        context_window_used_percent, quota_windows, raw_source_file
      ) VALUES (
        @eventHash, @provider, @projectPath, @sessionId, @model, @timestamp,
        @inputTokens, @outputTokens, @cachedTokens, @totalTokens, @estimatedCost,
        @contextWindowUsedPercent, @quotaWindowsJson, @rawSourceFile
      )
    `);

    const transaction = this.db.transaction((items: UsageEvent[]) => {
      for (const event of items) {
        insert.run({ ...event, eventHash: eventHash(event), quotaWindowsJson: JSON.stringify(event.quotaWindows ?? []) });
      }
    });

    transaction(events);
  }

  allEvents(): UsageEvent[] {
    return this.db
      .prepare("SELECT * FROM usage_events ORDER BY timestamp ASC")
      .all()
      .map(rowToEvent);
  }

  reset(): void {
    this.db.prepare("DELETE FROM usage_events").run();
  }

  close(): void {
    this.db.close();
  }

  exportCsv(): string {
    const header = [
      "provider",
      "projectPath",
      "sessionId",
      "model",
      "timestamp",
      "inputTokens",
      "outputTokens",
      "cachedTokens",
      "totalTokens",
      "estimatedCost",
      "contextWindowUsedPercent",
      "quotaWindows",
      "rawSourceFile"
    ];
    const rows = this.allEvents().map((event) => header.map((key) => csvCell(event[key as keyof UsageEvent])).join(","));
    return [header.join(","), ...rows].join("\n");
  }

  exportJson(): string {
    return JSON.stringify(this.allEvents(), null, 2);
  }

  private migrate(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS usage_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        event_hash TEXT NOT NULL UNIQUE,
        provider TEXT NOT NULL,
        project_path TEXT,
        session_id TEXT,
        model TEXT,
        timestamp TEXT NOT NULL,
        input_tokens INTEGER NOT NULL,
        output_tokens INTEGER NOT NULL,
        cached_tokens INTEGER NOT NULL,
        total_tokens INTEGER NOT NULL,
        estimated_cost REAL NOT NULL,
        context_window_used_percent REAL,
        quota_windows TEXT,
        raw_source_file TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_usage_events_timestamp ON usage_events(timestamp);
      CREATE INDEX IF NOT EXISTS idx_usage_events_provider ON usage_events(provider);
      CREATE INDEX IF NOT EXISTS idx_usage_events_project ON usage_events(project_path);
      CREATE INDEX IF NOT EXISTS idx_usage_events_session ON usage_events(session_id);
    `);

    const columns = this.db.prepare("PRAGMA table_info(usage_events)").all() as { name: string }[];
    if (!columns.some((column) => column.name === "quota_windows")) {
      this.db.exec("ALTER TABLE usage_events ADD COLUMN quota_windows TEXT");
    }
  }
}

function rowToEvent(row: unknown): UsageEvent {
  const item = row as Record<string, unknown>;
  return {
    provider: String(item.provider),
    projectPath: nullableString(item.project_path),
    sessionId: nullableString(item.session_id),
    model: nullableString(item.model),
    timestamp: String(item.timestamp),
    inputTokens: Number(item.input_tokens),
    outputTokens: Number(item.output_tokens),
    cachedTokens: Number(item.cached_tokens),
    totalTokens: Number(item.total_tokens),
    estimatedCost: Number(item.estimated_cost),
    contextWindowUsedPercent: item.context_window_used_percent === null ? null : Number(item.context_window_used_percent),
    quotaWindows: parseQuotaWindows(item.quota_windows),
    rawSourceFile: String(item.raw_source_file)
  };
}

function nullableString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return "";
  }

  const text = typeof value === "object" ? JSON.stringify(value) : String(value);
  if (!/[",\n\r]/.test(text)) {
    return text;
  }
  return `"${text.replaceAll('"', '""')}"`;
}

function parseQuotaWindows(value: unknown): UsageEvent["quotaWindows"] {
  if (typeof value !== "string" || !value) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as UsageEvent["quotaWindows"]) : [];
  } catch {
    return [];
  }
}

function eventHash(event: UsageEvent): string {
  return [
    event.provider,
    event.rawSourceFile,
    event.timestamp,
    event.sessionId ?? "",
    event.model ?? "",
    event.inputTokens,
    event.outputTokens,
    event.cachedTokens,
    event.totalTokens
  ].join("|");
}
