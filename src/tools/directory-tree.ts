import { readdir, stat } from "node:fs/promises";
import { join, relative } from "node:path";
import type { Tool } from "./types.js";

export const directoryTreeTool: Tool = {
  name: "directory_tree",
  description:
    "List a directory tree with controllable depth. Shows directories and file counts. Use this to navigate unfamiliar codebases before reading specific files.",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Directory to list (default: current directory)",
      },
      depth: {
        type: "number",
        description: "Max depth to recurse (default: 2)",
      },
    },
    required: [],
  },
  async execute(args) {
    const rootPath = (args.path as string) || ".";
    const maxDepth = (args.depth as number) || 2;

    try {
      const lines: string[] = [];
      await walk(rootPath, rootPath, 0, maxDepth, lines);
      return { output: lines.join("\n") || "(empty directory)" };
    } catch (err) {
      return { output: "", error: `Failed to list ${rootPath}: ${(err as Error).message}` };
    }
  },
};

const IGNORED = new Set(["node_modules", ".git", "dist", ".next", "__pycache__"]);

async function walk(
  basePath: string,
  dirPath: string,
  depth: number,
  maxDepth: number,
  lines: string[],
): Promise<void> {
  const entries = await readdir(dirPath, { withFileTypes: true });
  const dirs: string[] = [];
  let fileCount = 0;

  for (const entry of entries) {
    if (IGNORED.has(entry.name) || entry.name.startsWith(".")) continue;
    if (entry.isDirectory()) {
      dirs.push(entry.name);
    } else {
      fileCount++;
    }
  }

  const indent = "  ".repeat(depth);
  const rel = relative(basePath, dirPath) || ".";
  const fileSuffix = fileCount > 0 ? ` (${fileCount} files)` : "";
  lines.push(`${indent}${rel === "." ? dirPath + "/" : rel + "/"}${fileSuffix}`);

  if (depth < maxDepth) {
    dirs.sort();
    for (const dir of dirs) {
      await walk(basePath, join(dirPath, dir), depth + 1, maxDepth, lines);
    }
  } else if (dirs.length > 0) {
    lines.push(`${indent}  ... ${dirs.length} subdirectories`);
  }
}
