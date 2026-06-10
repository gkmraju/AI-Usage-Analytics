import { EventEmitter } from "node:events";
import fs from "node:fs/promises";
import chokidar, { type FSWatcher } from "chokidar";
import type { ProviderAdapter, RawUsageEvent } from "./types.js";

export interface LogWatcherOptions {
  debounceMs?: number;
}

export class LogWatcher extends EventEmitter<{
  event: [RawUsageEvent];
  error: [Error];
}> {
  private readonly offsets = new Map<string, number>();
  private watcher: FSWatcher | null = null;
  private timers = new Map<string, NodeJS.Timeout>();

  constructor(
    private readonly adapter: ProviderAdapter,
    private readonly options: LogWatcherOptions = {}
  ) {
    super();
  }

  async start(): Promise<void> {
    const paths = await this.adapter.discoverLogPaths();
    this.watcher = chokidar.watch(paths, {
      awaitWriteFinish: { stabilityThreshold: this.options.debounceMs ?? 300, pollInterval: 100 },
      ignoreInitial: false,
      persistent: true
    });

    this.watcher.on("add", (filePath) => this.scheduleRead(filePath));
    this.watcher.on("change", (filePath) => this.scheduleRead(filePath));
    this.watcher.on("error", (error) => this.emit("error", error instanceof Error ? error : new Error(String(error))));
  }

  async stop(): Promise<void> {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    await this.watcher?.close();
    this.watcher = null;
  }

  private scheduleRead(filePath: string): void {
    const existing = this.timers.get(filePath);
    if (existing) {
      clearTimeout(existing);
    }

    const timer = setTimeout(() => {
      this.timers.delete(filePath);
      void this.readNewLines(filePath).catch((error: unknown) => {
        this.emit("error", error instanceof Error ? error : new Error(String(error)));
      });
    }, this.options.debounceMs ?? 300);

    this.timers.set(filePath, timer);
  }

  private async readNewLines(filePath: string): Promise<void> {
    const handle = await fs.open(filePath, "r");
    try {
      const stat = await handle.stat();
      const previous = this.offsets.get(filePath) ?? 0;
      const start = stat.size < previous ? 0 : previous;
      const length = stat.size - start;
      if (length <= 0) {
        return;
      }

      const buffer = Buffer.alloc(length);
      await handle.read(buffer, 0, length, start);
      this.offsets.set(filePath, stat.size);

      for (const line of buffer.toString("utf8").split(/\r?\n/)) {
        const event = this.adapter.parseLine(line, filePath);
        if (event) {
          this.emit("event", event);
        }
      }
    } finally {
      await handle.close();
    }
  }
}
