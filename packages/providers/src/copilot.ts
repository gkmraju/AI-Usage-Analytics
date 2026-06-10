import path from "node:path";
import type { ProviderAdapter, RawUsageEvent } from "@ai-usage-bubble/core";
import { appDataRoots, contextPercent, discoverByPatterns, nestedRecord, numberValue, projectFromFields, readJsonlFile, safeJson, stringValue, timestampValue } from "./utils.js";

export class CopilotProvider implements ProviderAdapter {
  id = "copilot";
  displayName = "GitHub Copilot Chat";

  async discoverLogPaths(): Promise<string[]> {
    const roots = appDataRoots().map((root) => root.replaceAll("\\", "/"));
    const patterns = roots.flatMap((root) => [
      `${root}/Code/logs/**/GitHub.copilot-chat/**/main.jsonl`,
      `${root}/Code - Insiders/logs/**/GitHub.copilot-chat/**/main.jsonl`,
      `${root}/VSCodium/logs/**/GitHub.copilot-chat/**/main.jsonl`,
      `${root}/**/GitHub.copilot-chat/**/main.jsonl`
    ]);
    return discoverByPatterns(patterns);
  }

  async parseFile(filePath: string): Promise<RawUsageEvent[]> {
    return readJsonlFile(filePath, this.parseLine.bind(this));
  }

  parseLine(line: string, filePath: string): RawUsageEvent | null {
    const row = safeJson(line);
    if (!row) {
      return this.parseTextLine(line, filePath);
    }

    const usage = nestedRecord(row, "usage") ?? nestedRecord(row, "data", "usage") ?? nestedRecord(row, "metadata", "usage");
    const inputTokens = numberValue(usage?.prompt_tokens, usage?.input_tokens, usage?.inputTokens, row.inputTokens);
    const outputTokens = numberValue(usage?.completion_tokens, usage?.output_tokens, usage?.outputTokens, row.outputTokens);
    const cachedTokens = numberValue(usage?.cached_tokens, usage?.cachedTokens, row.cachedTokens);
    const totalTokens = numberValue(usage?.total_tokens, usage?.totalTokens, row.totalTokens) || inputTokens + outputTokens + cachedTokens;
    const timestamp = timestampValue(row.timestamp, row.time, row.createdAt);

    if (totalTokens <= 0 || !timestamp) {
      return null;
    }

    return {
      provider: this.id,
      projectPath: projectFromFields(filePath, row.workspaceFolder, row.projectPath, nestedRecord(row, "data")?.workspaceFolder),
      sessionId: stringValue(row.sessionId, row.conversationId, nestedRecord(row, "data")?.sessionId),
      model: stringValue(row.model, nestedRecord(row, "data")?.model, row.modelName) ?? "default",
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

  private parseTextLine(line: string, filePath: string): RawUsageEvent | null {
    const tokenMatch = /(?:tokens?|totalTokens)[:=]\s*(\d+)/i.exec(line);
    if (!tokenMatch?.[1]) {
      return null;
    }

    const totalTokens = Number(tokenMatch[1]);
    const model = /model[:=]\s*([\w.-]+)/i.exec(line)?.[1] ?? "default";
    const sessionId = /(?:session|conversation)[:=]\s*([\w.-]+)/i.exec(line)?.[1] ?? null;
    const timestamp = /\d{4}-\d{2}-\d{2}T[^\s]+/.exec(line)?.[0];
    const parsedTimestamp = timestampValue(timestamp);

    if (!parsedTimestamp) {
      return null;
    }

    return {
      provider: this.id,
      projectPath: projectFromFields(filePath),
      sessionId,
      model,
      timestamp: parsedTimestamp,
      inputTokens: totalTokens,
      outputTokens: 0,
      cachedTokens: 0,
      totalTokens,
      contextWindowUsedPercent: null,
      quotaWindows: [],
      rawSourceFile: filePath
    };
  }
}

export const copilotProvider = new CopilotProvider();
