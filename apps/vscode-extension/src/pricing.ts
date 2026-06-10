import type { PricingConfig } from "@ai-usage-bubble/core";

export const defaultPricing: PricingConfig = {
  warning: "Cost and quota are estimates based on local logs and configured rates. Official billing may differ.",
  currency: "USD",
  rates: [
    {
      provider: "claude",
      model: "claude-3-5-sonnet",
      inputPerMillion: 3,
      outputPerMillion: 15,
      cachedPerMillion: 0.3,
      monthlyQuotaTokens: 20000000,
      dailyBudget: 5
    },
    {
      provider: "copilot",
      model: "default",
      inputPerMillion: 0,
      outputPerMillion: 0,
      cachedPerMillion: 0,
      monthlyQuotaTokens: 0,
      dailyBudget: 0
    },
    {
      provider: "codex",
      model: "gpt-5-codex",
      inputPerMillion: 1.25,
      outputPerMillion: 10,
      cachedPerMillion: 0.125,
      monthlyQuotaTokens: 20000000,
      dailyBudget: 5
    }
  ]
};
