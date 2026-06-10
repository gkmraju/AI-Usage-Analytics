import { clampPercent, quotaUsedPercent, roundCurrency } from "./pricing.js";
import type { MetricBucket, PricingConfig, SessionMetric, UsageEvent, UsageSummary } from "./types.js";

export function summarizeUsage(events: UsageEvent[], pricing: PricingConfig, now = new Date()): UsageSummary {
  const sorted = [...events].sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  const today = isoDate(now);
  const weekStart = startOfWeek(now);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const todayEvents = sorted.filter((event) => event.timestamp.slice(0, 10) === today);
  const weekEvents = sorted.filter((event) => new Date(event.timestamp) >= weekStart);
  const monthEvents = sorted.filter((event) => new Date(event.timestamp) >= monthStart);
  const quotaUsed = quotaUsedPercent(monthEvents, pricing);
  const latestContext = [...sorted].reverse().find((event) => event.contextWindowUsedPercent !== null)?.contextWindowUsedPercent ?? null;
  const quotaWindows = [...sorted].reverse().find((event) => event.quotaWindows?.length)?.quotaWindows ?? [];
  const providerRemaining = quotaWindows[0]?.remainingPercent ?? null;
  const providerUsed = quotaWindows[0]?.usedPercent ?? null;

  return {
    tokensToday: tokenSum(todayEvents),
    tokensWeek: tokenSum(weekEvents),
    tokensMonth: tokenSum(monthEvents),
    costToday: costSum(todayEvents),
    quotaUsedPercent: providerUsed ?? quotaUsed,
    remainingQuotaPercent: providerRemaining ?? (quotaUsed === null ? null : clampPercent(100 - quotaUsed)),
    contextWindowUsedPercent: latestContext,
    quotaWindows,
    byProject: bucketBy(sorted, (event) => event.projectPath ?? "Unknown project"),
    byProvider: bucketBy(sorted, (event) => event.provider),
    byModel: bucketBy(sorted, (event) => event.model ?? "Unknown model"),
    dailyTrend: dailyTrend(sorted),
    sessions: sessionMetrics(sorted),
    updatedAt: now.toISOString()
  };
}

export function tokenSum(events: UsageEvent[]): number {
  return events.reduce((sum, event) => sum + event.totalTokens, 0);
}

export function costSum(events: UsageEvent[]): number {
  return roundCurrency(events.reduce((sum, event) => sum + event.estimatedCost, 0));
}

function bucketBy(events: UsageEvent[], keyer: (event: UsageEvent) => string): MetricBucket[] {
  const buckets = new Map<string, MetricBucket>();

  for (const event of events) {
    const key = keyer(event);
    const current = buckets.get(key) ?? { key, totalTokens: 0, estimatedCost: 0, events: 0 };
    current.totalTokens += event.totalTokens;
    current.estimatedCost = roundCurrency(current.estimatedCost + event.estimatedCost);
    current.events += 1;
    buckets.set(key, current);
  }

  return [...buckets.values()].sort((a, b) => b.totalTokens - a.totalTokens);
}

function dailyTrend(events: UsageEvent[]): UsageSummary["dailyTrend"] {
  const byDate = bucketBy(events, (event) => event.timestamp.slice(0, 10));
  return byDate
    .map((bucket) => ({
      date: bucket.key,
      totalTokens: bucket.totalTokens,
      estimatedCost: bucket.estimatedCost
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function sessionMetrics(events: UsageEvent[]): SessionMetric[] {
  const sessions = new Map<string, SessionMetric>();

  for (const event of events) {
    const sessionId = event.sessionId ?? `${event.provider}:${event.projectPath ?? "unknown"}:${event.timestamp.slice(0, 10)}`;
    const current = sessions.get(sessionId) ?? {
      sessionId,
      provider: event.provider,
      projectPath: event.projectPath,
      model: event.model,
      startedAt: event.timestamp,
      endedAt: event.timestamp,
      totalTokens: 0,
      estimatedCost: 0
    };
    current.startedAt = event.timestamp < current.startedAt ? event.timestamp : current.startedAt;
    current.endedAt = event.timestamp > current.endedAt ? event.timestamp : current.endedAt;
    current.totalTokens += event.totalTokens;
    current.estimatedCost = roundCurrency(current.estimatedCost + event.estimatedCost);
    sessions.set(sessionId, current);
  }

  return [...sessions.values()].sort((a, b) => b.endedAt.localeCompare(a.endedAt));
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function startOfWeek(date: Date): Date {
  const result = new Date(date);
  const day = result.getDay();
  const diff = result.getDate() - day + (day === 0 ? -6 : 1);
  result.setHours(0, 0, 0, 0);
  result.setDate(diff);
  return result;
}
