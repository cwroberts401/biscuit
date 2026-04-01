import { readdir, readFile } from "node:fs/promises";
import { join, extname } from "node:path";
import type { Tool } from "./types.js";

export const directorySummaryTool: Tool = {
  name: "directory_summary",
  description:
    "Get a heuristic summary of files in a directory. Shows the first comment/docstring, default export, and key identifiers for each file. Use this to understand what code does before reading full files.",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Directory to summarize",
      },
    },
    required: ["path"],
  },
  async execute(args) {
    const dirPath = args.path as string;

    try {
      const entries = await readdir(dirPath, { withFileTypes: true });
      const files = entries
        .filter((e) => e.isFile() && !e.name.startsWith("."))
        .map((e) => e.name)
        .sort();

      if (files.length === 0) {
        return { output: "(no files)" };
      }

      const summaries: string[] = [];

      for (const file of files) {
        const ext = extname(file);
        if (![".ts", ".tsx", ".js", ".jsx", ".mjs", ".py", ".go", ".rs"].includes(ext)) {
          summaries.push(`${file} — (non-code file)`);
          continue;
        }

        const content = await readFile(join(dirPath, file), "utf-8");
        const summary = extractSummary(content);
        summaries.push(`${file} — ${summary}`);
      }

      return { output: summaries.join("\n") };
    } catch (err) {
      return { output: "", error: `Failed to summarize ${dirPath}: ${(err as Error).message}` };
    }
  },
};

function extractSummary(content: string): string {
  const lines = content.split("\n").slice(0, 40);
  const parts: string[] = [];

  // Look for leading comment or JSDoc
  const firstLine = lines[0]?.trim() ?? "";
  if (firstLine.startsWith("/**") || firstLine.startsWith("//") || firstLine.startsWith("#")) {
    const comment = firstLine
      .replace(/^\/\*\*\s*/, "")
      .replace(/^\/{2,}\s*/, "")
      .replace(/^#\s*/, "")
      .replace(/\*\/$/, "")
      .trim();
    if (comment) parts.push(comment);
  }

  // Look for exports
  for (const line of lines) {
    const exportMatch = line.match(
      /export\s+(?:default\s+)?(?:function|class|const|interface|type)\s+(\w+)/,
    );
    if (exportMatch) {
      parts.push(`exports: ${exportMatch[1]}`);
      break;
    }
  }

  return parts.join(" | ") || "(no summary available)";
}
