import { describe, expect, it } from "vitest";
import { ClaudeProvider } from "./claude.js";

describe("provider timestamps", () => {
  it("drops token rows with invalid timestamps instead of using scan time", () => {
    const provider = new ClaudeProvider();
    const event = provider.parseLine(
      JSON.stringify({
        timestamp: "not-a-date",
        message: {
          usage: {
            input_tokens: 100,
            output_tokens: 50
          }
        }
      }),
      "/home/me/.claude/projects/app/session.jsonl"
    );

    expect(event).toBeNull();
  });
});
