import { readFile, writeFile } from "node:fs/promises";
import type { Tool } from "./types.js";

export const editFileTool: Tool = {
  name: "edit_file",
  description:
    "Edit a file by replacing an exact string match with new content. The old_string must appear exactly once in the file. To create a new file, use old_string as empty string.",
  parameters: {
    type: "object",
    properties: {
      path: {
        type: "string",
        description: "Relative path to the file to edit",
      },
      old_string: {
        type: "string",
        description: "The exact string to find and replace. Use empty string to create a new file.",
      },
      new_string: {
        type: "string",
        description: "The replacement string",
      },
    },
    required: ["path", "old_string", "new_string"],
  },
  async execute(args) {
    const path = args.path as string;
    const oldStr = args.old_string as string;
    const newStr = args.new_string as string;

    try {
      if (oldStr === "") {
        await writeFile(path, newStr, "utf-8");
        return { output: `Created ${path}` };
      }

      const content = await readFile(path, "utf-8");
      const count = content.split(oldStr).length - 1;

      if (count === 0) {
        return { output: "", error: `old_string not found in ${path}` };
      }
      if (count > 1) {
        return {
          output: "",
          error: `old_string found ${count} times in ${path} — must be unique`,
        };
      }

      const updated = content.replace(oldStr, newStr);
      await writeFile(path, updated, "utf-8");
      return { output: `Edited ${path}` };
    } catch (err) {
      return { output: "", error: `Failed to edit ${path}: ${(err as Error).message}` };
    }
  },
};
