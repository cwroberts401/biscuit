import fg from "fast-glob";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";

export interface TaskConfig {
  include: string[];
  exclude?: string[];
  instructions?: string;
}

export interface ManifestConfig {
  tasks: Record<string, TaskConfig>;
}

export async function loadManifest(configPath: string): Promise<ManifestConfig | null> {
  try {
    const abs = resolve(configPath);
    const mod = await import(pathToFileURL(abs).href);
    return mod.default as ManifestConfig;
  } catch {
    return null;
  }
}

export async function resolveTaskFiles(
  task: TaskConfig,
  cwd: string = ".",
): Promise<Set<string>> {
  const files = await fg(task.include, {
    cwd,
    ignore: task.exclude,
    dot: false,
  });
  return new Set(files);
}
