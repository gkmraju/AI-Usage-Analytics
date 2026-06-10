import type { UsageSummary } from "@ai-usage-bubble/core";
import { mockSummary } from "./mockSummary.js";

const defaultEndpoint = "http://127.0.0.1:43142/api/summary";

export async function getLocalEndpoint(): Promise<string> {
  const stored = await chrome.storage.sync.get({ localEndpoint: defaultEndpoint });
  return typeof stored.localEndpoint === "string" ? stored.localEndpoint : defaultEndpoint;
}

export async function setLocalEndpoint(localEndpoint: string): Promise<void> {
  await chrome.storage.sync.set({ localEndpoint });
}

export async function loadSummary(): Promise<{ summary: UsageSummary; connected: boolean; endpoint: string }> {
  const endpoint = await getLocalEndpoint();
  try {
    const response = await fetch(endpoint, {
      headers: { Accept: "application/json" },
      cache: "no-store"
    });
    if (!response.ok) {
      throw new Error(`Local API returned ${response.status}`);
    }
    const summary = (await response.json()) as UsageSummary;
    return { summary, connected: true, endpoint };
  } catch {
    return { summary: mockSummary, connected: false, endpoint };
  }
}
