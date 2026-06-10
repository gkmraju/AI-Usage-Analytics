import path from "node:path";
import type { ProviderAdapter, RawUsageEvent } from "@ai-usage-bubble/core";
import { contextPercent, homeDir, nestedRecord, numberValue, projectFromFields, readJsonlFile, safeJson, stringValue, timestampValue, discoverByPatterns } from "./utils.js";

export class ClaudeProvider implements ProviderAdapter {
  id = "claude";
  displayName = "Claude Code";

  async discoverLogPaths(): Promise<string[]> {
    const root = path.join(homeDir(), ".claude");
    return discoverByPatterns([
      path.join(root, "projects", "**", "*.jsonl").replaceAll("\\", "/"),
      path.join(root, "sessions", "**", "*.jsonl").replaceAll("\\", "/"),
      path.join(root, "**", "*.jsonl").replaceAll("\\", "/")
    ]);
  }

  async parseFile(filePath: string): Promise<RawUsageEvent[]> {
    return readJsonlFile(filePath, this.parseLine.bind(this));
  }

  parseLine(line: string, filePath: string): RawUsageEvent | null {
    const row = safeJson(line);
    if (!row) {
      return null;
    }

    const message = nestedRecord(row, "message");
    const usage = nestedRecord(row, "usage") ?? nestedRecord(message ?? {}, "usage");
    const model = stringValue(row.model, message?.model, row.modelName);
    const timestamp = timestampValue(row.timestamp, row.created_at, row.createdAt);
    const inputTokens = numberValue(usage?.input_tokens, usage?.inputTokens, row.inputTokens);
    const outputTokens = numberValue(usage?.output_tokens, usage?.outputTokens, row.outputTokens);
    const cachedTokens =
      numberValue(usage?.cache_creation_input_tokens, usage?.cacheCreationInputTokens) +
      numberValue(usage?.cache_read_input_tokens, usage?.cacheReadInputTokens, row.cachedTokens);
    const totalTokens = numberValue(usage?.total_tokens, usage?.totalTokens, row.totalTokens) || inputTokens + outputTokens + cachedTokens;

    if (totalTokens <= 0 || !timestamp) {
      return null;
    }

    return {
      provider: this.id,
      projectPath: projectFromFields(filePath, row.cwd, row.projectPath, row.workspaceFolder),
      sessionId: stringValue(row.sessionId, row.session_id, row.conversationId),
      model,
      timestamp,
      inputTokens,
      outputTokens,
      cachedTokens,
      totalTokens,
      contextWindowUsedPercent: contextPercent(totalTokens, row.contextWindow, row.contextWindowUsedPercent),
      quotaWindows: [],
      rawSourceFile: filePath
    };
  }
}

export const claudeProvider = new ClaudeProvider();
