import { loadManifest, type ManifestConfig } from "./context/manifest.js";

export interface BiscuitConfig {
  provider: string;
  model?: string;
  task: string;
  taskName: string;
  maxIterations: number;
  verbose: boolean;
  manifest: ManifestConfig | null;
}

export async function loadConfig(args: {
  task: string;
  provider?: string;
  model?: string;
  taskName?: string;
  maxIter?: string;
  verbose?: boolean;
  config?: string;
}): Promise<BiscuitConfig> {
  const configPath = args.config || "biscuit.config.ts";
  const manifest = await loadManifest(configPath);

  return {
    provider: args.provider || process.env.BISCUIT_PROVIDER || "anthropic",
    model: args.model || process.env.BISCUIT_MODEL || undefined,
    task: args.task,
    taskName: args.taskName || "default",
    maxIterations: parseInt(args.maxIter || "50", 10),
    verbose: args.verbose ?? false,
    manifest,
  };
}
