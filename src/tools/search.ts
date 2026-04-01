import { execFile } from "node:child_process";
import type { Tool } from "./types.js";

export const searchTool: Tool = {
  name: "search",
  description:
    "Search for a pattern in files using grep. Returns matching lines with file paths and line numbers.",
  parameters: {
    type: "object",
    properties: {
      pattern: {
        type: "string",
        description: "The regex pattern to search for",
      },
      path: {
        type: "string",
        description: "Directory or file to search in (default: current directory)",
      },
      glob: {
        type: "string",
        description: "File glob pattern to filter (e.g. '*.ts')",
      },
    },
    required: ["pattern"],
  },
  async execute(args) {
    const pattern = args.pattern as string;
    const path = (args.path as string) || ".";
    const glob = args.glob as string | undefined;

    // Try ripgrep first, fall back to grep
    const rgArgs = ["-n", "--max-count", "50", pattern, path];
    if (glob) rgArgs.push("--glob", glob);

    return new Promise((resolve) => {
      execFile("rg", rgArgs, { timeout: 10_000, maxBuffer: 512 * 1024 }, (err, stdout) => {
        if (stdout) {
          resolve({ output: stdout.trimEnd() });
          return;
        }

        // Fallback to grep
        const grepArgs = ["-rn", "--max-count=50"];
        if (glob) grepArgs.push(`--include=${glob}`);
        grepArgs.push(pattern, path);

        execFile("grep", grepArgs, { timeout: 10_000, maxBuffer: 512 * 1024 }, (grepErr, grepOut) => {
          if (grepOut) {
            resolve({ output: grepOut.trimEnd() });
          } else {
            resolve({ output: "No matches found" });
          }
        });
      });
    });
  },
};
