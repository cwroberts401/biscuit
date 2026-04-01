#!/usr/bin/env node
import { parseArgs } from "node:util";
import { createProvider } from "./providers/index.js";
import { runAgent } from "./agent.js";
import { getAllTools } from "./tools/registry.js";
import { loadConfig } from "./config.js";
import { ContextManager } from "./context/manager.js";

const { values } = parseArgs({
  options: {
    task: { type: "string", short: "t" },
    provider: { type: "string", short: "p" },
    model: { type: "string", short: "m" },
    config: { type: "string", short: "c" },
    "task-name": { type: "string" },
    "max-iter": { type: "string", default: "50" },
    verbose: { type: "boolean", short: "v", default: false },
  },
  strict: true,
});

if (!values.task) {
  console.error("Usage: biscuit --task <task> [--provider anthropic|openai] [--model <model>] [--verbose]");
  process.exit(1);
}

const config = await loadConfig({
  task: values.task,
  provider: values.provider,
  model: values.model,
  taskName: values["task-name"],
  maxIter: values["max-iter"],
  verbose: values.verbose,
  config: values.config,
});

const provider = createProvider(config.provider, config.model);
const tools = getAllTools();
const ctx = new ContextManager(config.manifest, config.taskName);
await ctx.init();

const basePrompt = `You are biscuit, a coding assistant. You help with software engineering tasks by reading files, editing code, running commands, and using git.

Use the tools available to you to accomplish the task. Work step by step:
1. Understand the task
2. Explore relevant files using directory_tree and search
3. Make changes
4. Verify your work

Be concise in your responses. Focus on completing the task.`;

const systemPrompt = ctx.buildSystemPrompt(basePrompt);

const result = await runAgent({
  provider,
  tools,
  systemPrompt,
  task: config.task,
  maxIterations: config.maxIterations,
  onToolCall: config.verbose
    ? (call, res) => {
        console.error(`[tool] ${call.name}(${JSON.stringify(call.arguments)})`);
        if (res.error) console.error(`[error] ${res.error}`);
        // Track file access
        if (call.name === "read_file") ctx.tracer.trackRead(call.arguments.path as string);
        if (call.name === "edit_file") ctx.tracer.trackWrite(call.arguments.path as string);
      }
    : undefined,
});

console.log(result.finalMessage);

if (config.verbose) {
  console.error(`\n[usage] ${result.totalUsage.inputTokens} in / ${result.totalUsage.outputTokens} out`);
  const tracerSummary = ctx.tracer.summary();
  if (tracerSummary) console.error(`[files] ${tracerSummary}`);
}
