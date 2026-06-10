export type ProviderId = "claude" | "copilot" | "codex" | string;

export interface UsageEvent {
  provider: ProviderId;
  projectPath: string | null;
  sessionId: string | null;
  model: string | null;
  timestamp: string;
  inputTokens: number;
  outputTokens: number;
  cachedTokens: number;
  totalTokens: number;
  estimatedCost: number;
  contextWindowUsedPercent: number | null;
  quotaWindows: QuotaWindow[];
  rawSourceFile: string;
}

export interface RawUsageEvent extends Omit<UsageEvent, "estimatedCost"> {
  estimatedCost?: number;
}

export interface PricingRate {
  provider: ProviderId;
  model: string;
  inputPerMillion: number;
  outputPerMillion: number;
  cachedPerMillion: number;
  monthlyQuotaTokens: number;
  dailyBudget: number;
}

export interface PricingConfig {
  warning: string;
  currency: string;
  rates: PricingRate[];
}

export interface UsageSummary {
  tokensToday: number;
  tokensWeek: number;
  tokensMonth: number;
  costToday: number;
  quotaUsedPercent: number | null;
  remainingQuotaPercent: number | null;
  contextWindowUsedPercent: number | null;
  quotaWindows: QuotaWindow[];
  byProject: MetricBucket[];
  byProvider: MetricBucket[];
  byModel: MetricBucket[];
  dailyTrend: DailyMetric[];
  sessions: SessionMetric[];
  updatedAt: string;
}

export interface QuotaWindow {
  label: string;
  usedPercent: number | null;
  remainingPercent: number | null;
  resetsAt: string | null;
  windowMinutes: number | null;
}

export interface MetricBucket {
  key: string;
  totalTokens: number;
  estimatedCost: number;
  events: number;
}

export interface DailyMetric {
  date: string;
  totalTokens: number;
  estimatedCost: number;
}

export interface SessionMetric {
  sessionId: string;
  provider: string;
  projectPath: string | null;
  model: string | null;
  startedAt: string;
  endedAt: string;
  totalTokens: number;
  estimatedCost: number;
}

export interface PrivacyOptions {
  privacyMode: boolean;
  redactPaths: boolean;
  includePromptPreview: boolean;
}

export interface ProviderAdapter {
  id: ProviderId;
  displayName: string;
  discoverLogPaths(): Promise<string[]>;
  parseFile(filePath: string): Promise<RawUsageEvent[]>;
  parseLine(line: string, filePath: string): RawUsageEvent | null;
}
