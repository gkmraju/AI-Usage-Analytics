import fs from "node:fs/promises";
import path from "node:path";
import type { ProviderAdapter, QuotaWindow, RawUsageEvent } from "@ai-usage-bubble/core";
import { appDataRoots, contextPercent, discoverByPatterns, homeDir, isRecord, nestedRecord, numberValue, projectFromFields, safeJson, stringValue, timestampValue } from "./utils.js";

export interface CodexProviderOptions {
  logRoots?: string[];
}

export class CodexProvider implements ProviderAdapter {
  id = "codex";
  displayName = "OpenAI Codex";

  constructor(private readonly options: CodexProviderOptions = {}) {}

  async discoverLogPaths(): Promise<string[]> {
    const roots = this.options.logRoots?.length ? this.options.logRoots : [
      path.join(homeDir(), ".codex", "logs"),
      path.join(homeDir(), ".codex", "sessions"),
      ...appDataRoots().map((root) => path.join(root, "Codex", "Logs"))
    ];
    return discoverByPatterns(
      roots.flatMap((root) => [
        path.join(root, "**", "*.jsonl").replaceAll("\\", "/"),
        path.join(root, "**", "*.log").replaceAll("\\", "/")
      ])
    );
  }

  async parseFile(filePath: string): Promise<RawUsageEvent[]> {
    const text = await fs.readFile(filePath, "utf8");
    let projectPath: string | null = null;
    let sessionId: string | null = null;
    let model: string | null = null;
    const events: RawUsageEvent[] = [];

    for (const line of text.split(/\r?\n/)) {
      const row = safeJson(line);
      const payload = row ? nestedRecord(row, "payload") : null;

      if (payload) {
        projectPath = stringValue(payload.cwd, projectPath);
        sessionId = stringValue(payload.id, payload.turn_id, sessionId);
        model = stringValue(payload.model, model);
      }

      const event = this.parseLine(line, filePath);
      if (event) {
        events.push({
          ...event,
          projectPath: event.projectPath ?? projectPath,
          sessionId: event.sessionId ?? sessionId,
          model: event.model ?? model
        });
      }
    }

    return events;
  }

  parseLine(line: string, filePath: string): RawUsageEvent | null {
    const row = safeJson(line);
    if (!row) {
      return null;
    }

    const payload = nestedRecord(row, "payload");
    const tokenInfo = payload && stringValue(payload.type) === "token_count" ? nestedRecord(payload, "info") : null;
    const codexUsage = tokenInfo ? nestedRecord(tokenInfo, "last_token_usage") ?? nestedRecord(tokenInfo, "total_token_usage") : null;
    const usage = nestedRecord(row, "usage") ?? nestedRecord(row, "tokenUsage") ?? codexUsage;
    const inputTokens = numberValue(usage?.input_tokens, usage?.inputTokens, usage?.prompt_tokens, row.inputTokens);
    const outputTokens = numberValue(usage?.output_tokens, usage?.outputTokens, usage?.completion_tokens, row.outputTokens);
    const cachedTokens = numberValue(usage?.cached_tokens, usage?.cachedTokens, usage?.cached_input_tokens, row.cachedTokens);
    const totalTokens = numberValue(usage?.total_tokens, usage?.totalTokens, row.totalTokens) || inputTokens + outputTokens + cachedTokens;
    const timestamp = timestampValue(row.timestamp, row.createdAt, payload?.timestamp);

    if (totalTokens <= 0 || !timestamp) {
      return null;
    }

    return {
      provider: this.id,
      projectPath: projectFromFields(filePath, row.cwd, row.projectPath, row.workspaceFolder, payload?.cwd),
      sessionId: stringValue(row.sessionId, row.session_id, row.conversationId, row.threadId, payload?.turn_id),
      model: stringValue(row.model, row.modelName, payload?.model),
      timestamp,
      inputTokens,
      outputTokens,
      cachedTokens,
      totalTokens,
      contextWindowUsedPercent: contextPercent(totalTokens, tokenInfo?.model_context_window ?? row.contextWindowTokens, row.contextWindowUsedPercent),
      quotaWindows: parseQuotaWindows(payload?.rate_limits),
      rawSourceFile: filePath
    };
  }
}

export const codexProvider = new CodexProvider();

function parseQuotaWindows(value: unknown): QuotaWindow[] {
  const items = Array.isArray(value) ? value : isRecord(value) ? [value] : [];
  if (items.length === 0) {
    return [];
  }

  const windows: QuotaWindow[] = [];

  for (const item of items) {
    if (!isRecord(item)) {
      continue;
    }
    const primary = isRecord(item.primary) ? item.primary : null;
    const secondary = isRecord(item.secondary) ? item.secondary : null;

    if (primary) {
      windows.push(toQuotaWindow(primary, "5h"));
    }
    if (secondary) {
      windows.push(toQuotaWindow(secondary, "Weekly"));
    }
  }

  return windows;
}

function toQuotaWindow(value: Record<string, unknown>, fallbackLabel: string): QuotaWindow {
  const usedPercent = numberValue(value.used_percent, value.usedPercent);
  const windowMinutes = numberValue(value.window_minutes, value.windowMinutes) || null;
  const resetsAtRaw = numberValue(value.resets_at, value.resetsAt);

  return {
    label: quotaLabel(windowMinutes, fallbackLabel),
    usedPercent,
    remainingPercent: Math.max(0, Math.min(100, Math.round((100 - usedPercent) * 10) / 10)),
    resetsAt: resetsAtRaw > 0 ? new Date(resetsAtRaw * 1000).toISOString() : null,
    windowMinutes
  };
}

function quotaLabel(windowMinutes: number | null, fallbackLabel: string): string {
  if (windowMinutes === 300) {
    return "5h";
  }
  if (windowMinutes === 10080) {
    return "Weekly";
  }
  if (windowMinutes && windowMinutes < 1440) {
    return `${Math.round(windowMinutes / 60)}h`;
  }
  if (windowMinutes) {
    return `${Math.round(windowMinutes / 1440)}d`;
  }
  return fallbackLabel;
}
