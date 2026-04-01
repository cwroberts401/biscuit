import { execFile } from "node:child_process";
import type { Tool } from "./types.js";

function git(args: string[]): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    execFile("git", args, { timeout: 15_000, maxBuffer: 512 * 1024 }, (err, stdout, stderr) => {
      if (err) {
        reject(new Error(`git ${args[0]} failed: ${stderr || err.message}`));
      } else {
        resolve({ stdout, stderr });
      }
    });
  });
}

export const gitTool: Tool = {
  name: "git",
  description:
    "Run git operations: status, diff, branch, checkout, add, commit, log. Use the 'subcommand' field for the git command and 'args' for additional arguments.",
  parameters: {
    type: "object",
    properties: {
      subcommand: {
        type: "string",
        description: "Git subcommand (status, diff, branch, checkout, add, commit, log)",
        enum: ["status", "diff", "branch", "checkout", "add", "commit", "log"],
      },
      args: {
        type: "array",
        items: { type: "string" },
        description: "Additional arguments for the git command",
      },
    },
    required: ["subcommand"],
  },
  async execute(args) {
    const subcommand = args.subcommand as string;
    const gitArgs = [subcommand, ...((args.args as string[]) || [])];

    try {
      const { stdout, stderr } = await git(gitArgs);
      return { output: [stdout, stderr].filter(Boolean).join("\n").trimEnd() };
    } catch (err) {
      return { output: "", error: (err as Error).message };
    }
  },
};
