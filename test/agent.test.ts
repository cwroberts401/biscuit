import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { runAgent } from "../src/agent.js";
import { createMockProvider } from "./providers/mock-provider.js";
import { readFileTool } from "../src/tools/read-file.js";

describe("runAgent", () => {
  it("completes when provider returns end_turn", async () => {
    const provider = createMockProvider([
      { content: "Done!" },
    ]);

    const result = await runAgent({
      provider,
      tools: [],
      systemPrompt: "You are a test bot.",
      task: "Say hello",
    });

    assert.equal(result.finalMessage, "Done!");
    assert.equal(result.messages.length, 2); // user + assistant
  });

  it("executes tool calls in a loop", async () => {
    const provider = createMockProvider([
      {
        toolCalls: [{ name: "read_file", arguments: { path: "package.json" } }],
      },
      { content: "I read the file." },
    ]);

    const toolCalls: string[] = [];

    const result = await runAgent({
      provider,
      tools: [readFileTool],
      systemPrompt: "You are a test bot.",
      task: "Read package.json",
      onToolCall: (call) => toolCalls.push(call.name),
    });

    assert.equal(result.finalMessage, "I read the file.");
    assert.deepEqual(toolCalls, ["read_file"]);
    // user + assistant(tool_use) + tool_result + assistant(end_turn)
    assert.equal(result.messages.length, 4);
  });

  it("stops at max iterations", async () => {
    // Provider always requests a tool call, never ends
    const infinite = createMockProvider(
      Array.from({ length: 10 }, () => ({
        toolCalls: [{ name: "read_file", arguments: { path: "x" } }],
      })),
    );

    const result = await runAgent({
      provider: infinite,
      tools: [readFileTool],
      systemPrompt: "test",
      task: "loop forever",
      maxIterations: 3,
    });

    assert.equal(result.finalMessage, "[biscuit] Max iterations reached");
  });

  it("handles unknown tool gracefully", async () => {
    const provider = createMockProvider([
      { toolCalls: [{ name: "nonexistent_tool", arguments: {} }] },
      { content: "ok" },
    ]);

    const result = await runAgent({
      provider,
      tools: [],
      systemPrompt: "test",
      task: "call unknown tool",
    });

    assert.equal(result.finalMessage, "ok");
  });

  it("tracks token usage", async () => {
    const provider = createMockProvider([
      { toolCalls: [{ name: "read_file", arguments: { path: "package.json" } }] },
      { content: "done" },
    ]);

    const result = await runAgent({
      provider,
      tools: [readFileTool],
      systemPrompt: "test",
      task: "test usage",
    });

    assert.equal(result.totalUsage.inputTokens, 200);
    assert.equal(result.totalUsage.outputTokens, 100);
  });
});
