import { createHash } from "node:crypto";
import type { UsageEvent } from "./types.js";

export function usageEventHash(event: UsageEvent): string {
  return createHash("sha256")
    .update(
      JSON.stringify({
        provider: event.provider,
        rawSourceFile: event.rawSourceFile,
        timestamp: event.timestamp,
        sessionId: event.sessionId ?? "",
        model: event.model ?? "",
        projectPath: event.projectPath ?? "",
        inputTokens: event.inputTokens,
        outputTokens: event.outputTokens,
        cachedTokens: event.cachedTokens,
        totalTokens: event.totalTokens,
        quotaWindows: event.quotaWindows ?? []
      })
    )
    .digest("hex");
}
