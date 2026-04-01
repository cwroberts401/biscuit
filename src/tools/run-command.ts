import { execFile } from "node:child_process";
import type { Tool } from "./types.js";

const DEFAULT_TIMEOUT = 30_000;

export const runCommandTool: Tool = {
  name: "run_command",
  description:
    "Run a shell command and return its stdout and stderr. Use for running tests, linters, build commands, etc.",
  parameters: {
    type: "object",
    properties: {
      command: {
        type: "string",
        description: "The shell command to execute",
      },
      timeout: {
        type: "number",
        description: "Timeout in milliseconds (default 30000)",
      },
    },
    required: ["command"],
  },
  async execute(args) {
    const command = args.command as string;
    const timeout = (args.timeout as number) || DEFAULT_TIMEOUT;

    return new Promise((resolve) => {
      execFile(
        "sh",
        ["-c", command],
        { timeout, maxBuffer: 1024 * 1024 },
        (err, stdout, stderr) => {
          const output = [stdout, stderr].filter(Boolean).join("\n");
          if (err) {
            resolve({
              output,
              error: `Command failed (exit ${(err as NodeJS.ErrnoException & { code?: number | string }).code}): ${err.message}`,
            });
          } else {
            resolve({ output });
          }
        },
      );
    });
  },
};
