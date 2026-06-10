import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import fg from "fast-glob";
import { projectFromLogPath, type RawUsageEvent } from "@ai-usage-bubble/core";

export function homeDir(): string {
  return os.homedir();
}

export async function readJsonlFile(filePath: string, parser: (line: string, filePath: string) => RawUsageEvent | null): Promise<RawUsageEvent[]> {
  const text = await fs.readFile(filePath, "utf8");
  return text
    .split(/\r?\n/)
    .map((line) => parser(line, filePath))
    .filter((event): event is RawUsageEvent => event !== null);
}

export async function discoverByPatterns(patterns: string[]): Promise<string[]> {
  const results = await fg(patterns, {
    absolute: true,
    dot: true,
    onlyFiles: true,
    suppressErrors: true,
    unique: true
  });
  return results.sort();
}

export function safeJson(line: string): Record<string, unknown> | null {
  const trimmed = line.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(trimmed);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function stringValue(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }
  return null;
}

export function numberValue(...values: unknown[]): number {
  for (const value of values) {
    if (typeof value === "number" && Number.isFinite(value)) {
      return value;
    }
    if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) {
      return Number(value);
    }
  }
  return 0;
}

export function nestedRecord(root: Record<string, unknown>, ...keys: string[]): Record<string, unknown> | null {
  let current: unknown = root;
  for (const key of keys) {
    if (!isRecord(current)) {
      return null;
    }
    current = current[key];
  }
  return isRecord(current) ? current : null;
}

export function timestampValue(...values: unknown[]): string {
  const raw = stringValue(...values);
  if (!raw) {
    return new Date().toISOString();
  }

  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? new Date().toISOString() : date.toISOString();
}

export function contextPercent(usedTokens: number, contextWindow: unknown, explicit?: unknown): number | null {
  const explicitNumber = numberValue(explicit);
  if (explicitNumber > 0) {
    return Math.max(0, Math.min(100, explicitNumber));
  }

  const windowTokens = numberValue(contextWindow);
  if (windowTokens <= 0 || usedTokens <= 0) {
    return null;
  }

  return Math.max(0, Math.min(100, Math.round((usedTokens / windowTokens) * 1000) / 10));
}

export function projectFromFields(filePath: string, ...values: unknown[]): string | null {
  return stringValue(...values) ?? projectFromLogPath(filePath);
}

export function appDataRoots(): string[] {
  const home = homeDir();
  const roots = new Set<string>([home]);
  if (process.env.APPDATA) {
    roots.add(process.env.APPDATA);
  }
  if (process.env.LOCALAPPDATA) {
    roots.add(process.env.LOCALAPPDATA);
  }
  roots.add(path.join(home, "Library", "Application Support"));
  roots.add(path.join(home, ".config"));
  return [...roots];
}
