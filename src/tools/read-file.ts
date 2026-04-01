import { readFile } from "node:fs/promises";
import type { Tool } from "./types.js";

export const readFileTool: Tool = {
  name: "read_file",
  description:
    "Read the contents of a file. Returns the full file content as a string.",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Relative path to the file to read",
      },
    },
    required: ["path"],
  },
  async execute(args) {
    const path = args.path as string;
    try {
      const content = await readFile(path, "utf-8");
      return { output: content };
    } catch (err) {
      return { output: "", error: `Failed to read ${path}: ${(err as Error).message}` };
    }
  },
};
