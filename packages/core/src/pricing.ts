import type { PricingConfig, PricingRate, RawUsageEvent, UsageEvent } from "./types.js";

const fallbackRate: PricingRate = {
  provider: "unknown",
  model: "default",
  inputPerMillion: 0,
  outputPerMillion: 0,
  cachedPerMillion: 0,
  monthlyQuotaTokens: 0,
  dailyBudget: 0
};

export function findPricingRate(config: PricingConfig, provider: string, model: string | null): PricingRate {
  const normalizedModel = model?.toLowerCase() ?? "default";
  return (
    config.rates.find((rate) => rate.provider === provider && rate.model.toLowerCase() === normalizedModel) ??
    config.rates.find((rate) => rate.provider === provider && rate.model === "default") ??
    config.rates.find((rate) => rate.provider === provider && normalizedModel.includes(rate.model.toLowerCase())) ??
    config.rates.find((rate) => rate.provider === provider) ??
    fallbackRate
  );
}

export function estimateCost(event: RawUsageEvent, rate: PricingRate): number {
  const input = (event.inputTokens / 1_000_000) * rate.inputPerMillion;
  const output = (event.outputTokens / 1_000_000) * rate.outputPerMillion;
  const cached = (event.cachedTokens / 1_000_000) * rate.cachedPerMillion;
  return roundCurrency(input + output + cached);
}

export function normalizeWithPricing(event: RawUsageEvent, config: PricingConfig): UsageEvent {
  const rate = findPricingRate(config, event.provider, event.model);
  const totalTokens = event.totalTokens || event.inputTokens + event.outputTokens + event.cachedTokens;

  return {
    ...event,
    totalTokens,
    quotaWindows: event.quotaWindows ?? [],
    estimatedCost: event.estimatedCost ?? estimateCost({ ...event, totalTokens }, rate)
  };
}

export function quotaUsedPercent(events: UsageEvent[], config: PricingConfig): number | null {
  const quota = config.rates.reduce((sum, rate) => sum + Math.max(0, rate.monthlyQuotaTokens), 0);
  if (quota <= 0) {
    return null;
  }

  const used = events.reduce((sum, event) => sum + event.totalTokens, 0);
  return clampPercent((used / quota) * 100);
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 10000) / 10000;
}

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}
