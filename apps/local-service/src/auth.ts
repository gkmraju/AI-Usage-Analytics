import { randomBytes, timingSafeEqual } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type http from "node:http";

export interface LocalApiAuth {
  token: string;
  tokenFile: string | null;
  created: boolean;
}

const tokenLengthBytes = 32;

export async function loadLocalApiAuth(): Promise<LocalApiAuth> {
  const envToken = process.env.AI_USAGE_ANALYTICS_TOKEN?.trim();
  if (envToken) {
    return { token: envToken, tokenFile: null, created: false };
  }

  const tokenFile = path.join(os.homedir(), ".ai-usage-analytics", "token");

  try {
    const existing = (await fs.readFile(tokenFile, "utf8")).trim();
    if (existing.length >= tokenLengthBytes) {
      return { token: existing, tokenFile, created: false };
    }
  } catch {
    // Missing or unreadable tokens are replaced with a fresh local token.
  }

  const token = randomBytes(tokenLengthBytes).toString("hex");
  await fs.mkdir(path.dirname(tokenFile), { recursive: true });
  await fs.writeFile(tokenFile, `${token}\n`, { encoding: "utf8", mode: 0o600 });
  return { token, tokenFile, created: true };
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  if (!origin) {
    return true;
  }

  if (origin === "null") {
    return true;
  }

  if (/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return true;
  }

  return /^(chrome|edge|moz)-extension:\/\/[a-z0-9_-]+$/i.test(origin);
}

export function requestToken(request: http.IncomingMessage, url: URL): string | null {
  const auth = request.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    return auth.slice("Bearer ".length).trim();
  }

  const headerToken = request.headers["x-ai-usage-token"];
  if (typeof headerToken === "string") {
    return headerToken.trim();
  }

  return url.searchParams.get("token")?.trim() ?? null;
}

export function tokenMatches(actual: string, candidate: string | null): boolean {
  if (!candidate) {
    return false;
  }

  const actualBuffer = Buffer.from(actual);
  const candidateBuffer = Buffer.from(candidate);
  return actualBuffer.length === candidateBuffer.length && timingSafeEqual(actualBuffer, candidateBuffer);
}
