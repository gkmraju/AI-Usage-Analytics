import { describe, expect, it } from "vitest";
import { CopilotProvider } from "./copilot.js";

describe("CopilotProvider", () => {
  it("parses Copilot Chat JSONL usage rows", () => {
    const provider = new CopilotProvider();
    const event = provider.parseLine(
      JSON.stringify({
        timestamp: "2026-06-09T10:03:00.000Z",
        conversationId: "copilot-chat-1",
        workspaceFolder: "/work/app",
        model: "default",
        usage: {
          prompt_tokens: 1500,
          completion_tokens: 600,
          total_tokens: 2100
        }
      }),
      "/logs/GitHub.copilot-chat/main.jsonl"
    );

    expect(event).toMatchObject({
      provider: "copilot",
      projectPath: "/work/app",
      sessionId: "copilot-chat-1",
      model: "default",
      inputTokens: 1500,
      outputTokens: 600,
      totalTokens: 2100
    });
  });

  it("parses text fallback token lines", () => {
    const provider = new CopilotProvider();
    const event = provider.parseLine(
      "2026-06-09T10:04:00.000Z info model=default session=copilot-chat-1 tokens=900",
      "/logs/GitHub.copilot-chat/main.jsonl"
    );

    expect(event).toMatchObject({
      provider: "copilot",
      sessionId: "copilot-chat-1",
      model: "default",
      totalTokens: 900
    });
  });
});
