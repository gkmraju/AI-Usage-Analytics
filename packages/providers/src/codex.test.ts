import { describe, expect, it } from "vitest";
import { CodexProvider } from "./codex.js";

describe("CodexProvider", () => {
  it("parses configurable Codex JSONL usage rows", () => {
    const provider = new CodexProvider();
    const event = provider.parseLine(
      JSON.stringify({
        timestamp: "2026-06-09T11:00:00.000Z",
        session_id: "codex-session-1",
        projectPath: "/work/app",
        model: "gpt-5-codex",
        usage: {
          input_tokens: 18000,
          output_tokens: 4200,
          cached_tokens: 3000
        },
        contextWindowTokens: 256000
      }),
      "/home/me/.codex/logs/session.jsonl"
    );

    expect(event).toMatchObject({
      provider: "codex",
      projectPath: "/work/app",
      sessionId: "codex-session-1",
      model: "gpt-5-codex",
      inputTokens: 18000,
      outputTokens: 4200,
      cachedTokens: 3000,
      totalTokens: 25200
    });
    expect(event?.contextWindowUsedPercent).toBe(9.8);
  });

  it("parses Codex session token_count event rows", () => {
    const provider = new CodexProvider();
    const event = provider.parseLine(
      JSON.stringify({
        timestamp: "2026-06-10T02:30:00.000Z",
        type: "event_msg",
        payload: {
          type: "token_count",
          turn_id: "turn-1",
          info: {
            last_token_usage: {
              input_tokens: 1000,
              cached_input_tokens: 250,
              output_tokens: 300,
              reasoning_output_tokens: 200,
              total_tokens: 1750
            },
            total_token_usage: {
              input_tokens: 5000,
              cached_input_tokens: 800,
              output_tokens: 1000,
              reasoning_output_tokens: 400,
              total_tokens: 7200
            },
            model_context_window: 200000
          },
          rate_limits: [
            {
              primary: { used_percent: 58, window_minutes: 300, resets_at: 1781074716 },
              secondary: { used_percent: 52, window_minutes: 10080, resets_at: 1781144501 }
            }
          ]
        }
      }),
      "/home/me/.codex/sessions/2026/06/10/session.jsonl"
    );

    expect(event).toMatchObject({
      provider: "codex",
      sessionId: "turn-1",
      inputTokens: 1000,
      cachedTokens: 250,
      outputTokens: 300,
      totalTokens: 1750
    });
    expect(event?.contextWindowUsedPercent).toBe(0.9);
    expect(event?.quotaWindows).toEqual([
      { label: "5h", usedPercent: 58, remainingPercent: 42, resetsAt: "2026-06-10T06:58:36.000Z", windowMinutes: 300 },
      { label: "Weekly", usedPercent: 52, remainingPercent: 48, resetsAt: "2026-06-11T02:21:41.000Z", windowMinutes: 10080 }
    ]);
  });
});
