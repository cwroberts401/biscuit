import type { ManifestConfig, TaskConfig } from "./manifest.js";
import { resolveTaskFiles } from "./manifest.js";
import { FileTracer } from "./tracer.js";

export class ContextManager {
  readonly tracer = new FileTracer();
  private manifestFiles: Set<string> | null = null;
  private taskConfig: TaskConfig | null = null;

  constructor(
    private manifest: ManifestConfig | null,
    private taskName: string,
  ) {
    if (manifest?.tasks[taskName]) {
      this.taskConfig = manifest.tasks[taskName];
    } else if (manifest?.tasks["default"]) {
      this.taskConfig = manifest.tasks["default"];
    }
  }

  async init(): Promise<void> {
    if (this.taskConfig) {
      this.manifestFiles = await resolveTaskFiles(this.taskConfig);
    }
  }

  buildSystemPrompt(basePrompt: string): string {
    const sections = [basePrompt];

    if (this.taskConfig?.instructions) {
      sections.push(`## Task Instructions\n${this.taskConfig.instructions}`);
    }

    if (this.manifestFiles && this.manifestFiles.size > 0) {
      const fileList = [...this.manifestFiles].slice(0, 50).join("\n- ");
      sections.push(
        `## Relevant Files (from manifest)\nThe following files are relevant to this task:\n- ${fileList}`,
      );
    }

    const tracerSummary = this.tracer.summary();
    if (tracerSummary) {
      sections.push(`## Files You've Touched\n${tracerSummary}`);
    }

    sections.push(
      `## Navigation Tips
Use directory_tree and directory_summary to explore unfamiliar areas before reading files.
Use search to find specific patterns rather than reading files one by one.
Only read files that are directly relevant to your task.`,
    );

    return sections.join("\n\n");
  }
}
