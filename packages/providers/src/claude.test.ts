import { describe, expect, it } from "vitest";
import { ClaudeProvider } from "./claude.js";

describe("ClaudeProvider", () => {
  it("parses Claude Code JSONL usage rows", () => {
    const provider = new ClaudeProvider();
    const event = provider.parseLine(
      JSON.stringify({
        timestamp: "2026-06-09T09:15:00.000Z",
        sessionId: "claude-session-1",
        cwd: "/work/app",
        message: {
          model: "claude-3-5-sonnet",
          usage: {
            input_tokens: 12000,
            output_tokens: 3400,
            cache_read_input_tokens: 2000
          }
        },
        contextWindow: 200000
      }),
      "/home/me/.claude/projects/app/session.jsonl"
    );

    expect(event).toMatchObject({
      provider: "claude",
      projectPath: "/work/app",
      sessionId: "claude-session-1",
      model: "claude-3-5-sonnet",
      inputTokens: 12000,
      outputTokens: 3400,
      cachedTokens: 2000,
      totalTokens: 17400
    });
    expect(event?.contextWindowUsedPercent).toBe(8.7);
  });
});
