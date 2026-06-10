import os from "node:os";
import path from "node:path";
import {
  csvCell,
  normalizeWithPricing,
  summarizeUsage,
  usageEventHash,
  type ProviderAdapter,
  type UsageEvent,
  type UsageSummary
} from "@ai-usage-bubble/core";
import { UsageStore } from "@ai-usage-bubble/db";
import { ClaudeProvider, CodexProvider, CopilotProvider } from "@ai-usage-bubble/providers";
import { defaultPricing } from "./pricing.js";

export interface CollectorStatus {
  startedAt: string;
  lastScanAt: string | null;
  scans: number;
  events: number;
  dbEnabled: boolean;
  providers: string[];
  errors: string[];
}

export class UsageCollector {
  private readonly startedAt = new Date().toISOString();
  private readonly adapters: ProviderAdapter[];
  private readonly memoryEvents = new Map<string, UsageEvent>();
  private readonly errors: string[] = [];
  private store: UsageStore | null = null;
  private timer: NodeJS.Timeout | null = null;
  private lastScanAt: string | null = null;
  private scans = 0;
  private readonly maxMemoryEvents = Number(process.env.AI_USAGE_ANALYTICS_MAX_MEMORY_EVENTS ?? 50000);
  private readonly retentionDays = Number(process.env.AI_USAGE_ANALYTICS_RETENTION_DAYS ?? 30);

  constructor(
    private readonly scanIntervalMs = 5000,
    codexLogRoots: string[] = []
  ) {
    this.adapters = [
      new ClaudeProvider(),
      new CopilotProvider(),
      new CodexProvider({ logRoots: codexLogRoots })
    ];

    try {
      this.store = new UsageStore(defaultDbPath());
    } catch (error) {
      this.errors.push(`SQLite disabled: ${stringError(error)}`);
      this.store = null;
    }
  }

  async start(): Promise<void> {
    await this.scan();
    this.timer = setInterval(() => void this.scan(), this.scanIntervalMs);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    this.store?.close();
  }

  async scan(): Promise<void> {
    const normalized: UsageEvent[] = [];

    for (const adapter of this.adapters) {
      try {
        const files = await adapter.discoverLogPaths();
        for (const file of files) {
          const rawEvents = await adapter.parseFile(file);
          normalized.push(...rawEvents.map((event) => normalizeWithPricing(event, defaultPricing)));
        }
      } catch (error) {
        this.errors.push(`${adapter.displayName}: ${stringError(error)}`);
        trimErrors(this.errors);
      }
    }

    if (this.store) {
      this.store.insertEvents(normalized);
    }

    for (const event of normalized) {
      this.memoryEvents.set(usageEventHash(event), event);
    }
    this.evictMemoryEvents();

    this.scans += 1;
    this.lastScanAt = new Date().toISOString();
  }

  events(): UsageEvent[] {
    if (this.store) {
      return this.store.allEvents();
    }
    return [...this.memoryEvents.values()].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  summary(): UsageSummary {
    return summarizeUsage(this.events(), defaultPricing);
  }

  csv(): string {
    if (this.store) {
      return this.store.exportCsv();
    }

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
    const rows = this.events().map((event) => header.map((key) => csvCell(event[key as keyof UsageEvent])).join(","));
    return [header.join(","), ...rows].join("\n");
  }

  status(): CollectorStatus {
    return {
      startedAt: this.startedAt,
      lastScanAt: this.lastScanAt,
      scans: this.scans,
      events: this.events().length,
      dbEnabled: this.store !== null,
      providers: this.adapters.map((adapter) => adapter.displayName),
      errors: [...this.errors]
    };
  }

  private evictMemoryEvents(): void {
    if (this.memoryEvents.size === 0) {
      return;
    }

    const cutoff = Date.now() - this.retentionDays * 24 * 60 * 60 * 1000;
    for (const [key, event] of this.memoryEvents) {
      if (new Date(event.timestamp).getTime() < cutoff) {
        this.memoryEvents.delete(key);
      }
    }

    const overflow = this.memoryEvents.size - this.maxMemoryEvents;
    if (overflow <= 0) {
      return;
    }

    const oldestKeys = [...this.memoryEvents.entries()]
      .sort((a, b) => a[1].timestamp.localeCompare(b[1].timestamp))
      .slice(0, overflow)
      .map(([key]) => key);

    for (const key of oldestKeys) {
      this.memoryEvents.delete(key);
    }
  }
}

function defaultDbPath(): string {
  return path.join(os.homedir(), ".ai-usage-analytics", "usage.sqlite");
}

function stringError(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function trimErrors(errors: string[]): void {
  if (errors.length > 20) {
    errors.splice(0, errors.length - 20);
  }
}
