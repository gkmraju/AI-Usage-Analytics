import path from "node:path";
import os from "node:os";
import type { PrivacyOptions, UsageEvent } from "./types.js";

export const defaultPrivacyOptions: PrivacyOptions = {
  privacyMode: true,
  redactPaths: true,
  includePromptPreview: false
};

export function redactEvent(event: UsageEvent, options: PrivacyOptions = defaultPrivacyOptions): UsageEvent {
  if (!options.privacyMode && !options.redactPaths) {
    return event;
  }

  return {
    ...event,
    quotaWindows: event.quotaWindows,
    projectPath: options.redactPaths ? redactPath(event.projectPath) : event.projectPath,
    rawSourceFile: options.redactPaths ? redactPath(event.rawSourceFile) ?? "" : event.rawSourceFile
  };
}

export function redactPath(value: string | null): string | null {
  if (!value) {
    return value;
  }

  const normalized = path.normalize(value);
  const home = path.normalize(os.homedir());
  const lowerValue = normalized.toLowerCase();
  const lowerHome = home.toLowerCase();

  if (lowerValue === lowerHome) {
    return "~";
  }

  if (lowerValue.startsWith(`${lowerHome}${path.sep}`)) {
    return `~${normalized.slice(home.length)}`;
  }

  const root = path.parse(normalized).root;
  return root ? normalized.replace(root, `${root}...${path.sep}`) : normalized;
}
