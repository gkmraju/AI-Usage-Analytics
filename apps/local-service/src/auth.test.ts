import { describe, expect, it } from "vitest";
import { isAllowedOrigin, tokenMatches } from "./auth.js";

describe("local API auth", () => {
  it("allows local, null, and extension origins only", () => {
    expect(isAllowedOrigin(undefined)).toBe(true);
    expect(isAllowedOrigin("null")).toBe(true);
    expect(isAllowedOrigin("http://127.0.0.1:1420")).toBe(true);
    expect(isAllowedOrigin("http://localhost:5173")).toBe(true);
    expect(isAllowedOrigin("chrome-extension://abcdefghijklmnop")).toBe(true);
    expect(isAllowedOrigin("https://example.com")).toBe(false);
  });

  it("compares tokens without accepting missing or partial values", () => {
    expect(tokenMatches("local-secret", "local-secret")).toBe(true);
    expect(tokenMatches("local-secret", "local-secrex")).toBe(false);
    expect(tokenMatches("local-secret", null)).toBe(false);
  });
});
