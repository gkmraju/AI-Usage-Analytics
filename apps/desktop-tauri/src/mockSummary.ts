import type { UsageSummary } from "@ai-usage-bubble/core";

export const mockSummary: UsageSummary = {
  tokensToday: 124000,
  tokensWeek: 640000,
  tokensMonth: 1820000,
  costToday: 2.4,
  quotaUsedPercent: 38,
  remainingQuotaPercent: 62,
  contextWindowUsedPercent: 42,
  quotaWindows: [
    { label: "5h", usedPercent: 58, remainingPercent: 42, resetsAt: null, windowMinutes: 300 },
    { label: "Weekly", usedPercent: 52, remainingPercent: 48, resetsAt: null, windowMinutes: 10080 }
  ],
  byProject: [
    { key: "Project_AITokenLife", totalTokens: 86000, estimatedCost: 1.62, events: 12 },
    { key: "docs-site", totalTokens: 26000, estimatedCost: 0.48, events: 6 },
    { key: "infra-tools", totalTokens: 12000, estimatedCost: 0.3, events: 4 }
  ],
  byProvider: [
    { key: "claude", totalTokens: 70000, estimatedCost: 1.42, events: 10 },
    { key: "codex", totalTokens: 43000, estimatedCost: 0.79, events: 8 },
    { key: "copilot", totalTokens: 11000, estimatedCost: 0, events: 7 }
  ],
  byModel: [
    { key: "claude-3-5-sonnet", totalTokens: 70000, estimatedCost: 1.42, events: 10 },
    { key: "gpt-5-codex", totalTokens: 43000, estimatedCost: 0.79, events: 8 },
    { key: "default", totalTokens: 11000, estimatedCost: 0, events: 7 }
  ],
  dailyTrend: [
    { date: "2026-06-03", totalTokens: 48000, estimatedCost: 0.9 },
    { date: "2026-06-04", totalTokens: 83000, estimatedCost: 1.2 },
    { date: "2026-06-05", totalTokens: 56000, estimatedCost: 0.72 },
    { date: "2026-06-06", totalTokens: 143000, estimatedCost: 2.1 },
    { date: "2026-06-07", totalTokens: 94000, estimatedCost: 1.5 },
    { date: "2026-06-08", totalTokens: 92000, estimatedCost: 1.36 },
    { date: "2026-06-09", totalTokens: 124000, estimatedCost: 2.4 }
  ],
  sessions: [
    {
      sessionId: "claude-session-1",
      provider: "claude",
      projectPath: "Project_AITokenLife",
      model: "claude-3-5-sonnet",
      startedAt: "2026-06-09T09:00:00.000Z",
      endedAt: "2026-06-09T11:00:00.000Z",
      totalTokens: 70000,
      estimatedCost: 1.42
    }
  ],
  updatedAt: "2026-06-09T11:00:00.000Z"
};
