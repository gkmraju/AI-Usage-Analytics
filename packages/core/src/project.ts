import path from "node:path";

export function normalizeProjectPath(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const expanded = value.replace(/^~(?=$|[/\\])/, homeLikePrefix());
  return path.resolve(expanded);
}

export function projectFromLogPath(filePath: string): string | null {
  const segments = filePath.split(/[\\/]/);
  const projectIndex = segments.findIndex((segment) => segment === "projects");
  const encodedProject = segments[projectIndex + 1];
  if (projectIndex >= 0 && encodedProject) {
    return decodeProjectFolder(encodedProject);
  }
  return null;
}

export function decodeProjectFolder(value: string): string {
  if (/^[A-Za-z]-/.test(value)) {
    return value.replace(/^([A-Za-z])-/, "$1:\\").replaceAll("-", "\\");
  }
  if (value.startsWith("-")) {
    return value.replaceAll("-", "/");
  }
  return value;
}

function homeLikePrefix(): string {
  return process.env.HOME ?? process.env.USERPROFILE ?? "";
}
