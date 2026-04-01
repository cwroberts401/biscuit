import type { Tool } from "./types.js";
import { readFileTool } from "./read-file.js";
import { editFileTool } from "./edit-file.js";
import { runCommandTool } from "./run-command.js";
import { searchTool } from "./search.js";
import { gitTool } from "./git.js";
import { directoryTreeTool } from "./directory-tree.js";
import { directorySummaryTool } from "./directory-summary.js";

export function getAllTools(): Tool[] {
  return [
    readFileTool,
    editFileTool,
    runCommandTool,
    searchTool,
    gitTool,
    directoryTreeTool,
    directorySummaryTool,
  ];
}

export type { Tool, ToolResult } from "./types.js";
