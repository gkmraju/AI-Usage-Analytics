import path from "node:path";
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

  const parsed = path.parse(value);
  const folder = parsed.base || path.basename(value);
  return folder ? `.../${folder}` : "...";
}
