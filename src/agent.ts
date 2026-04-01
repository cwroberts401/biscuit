import type {
  Provider,
  Message,
  ToolDefinition,
  ToolCall,
} from "./providers/types.js";
import type { Tool, ToolResult } from "./tools/types.js";

export interface AgentOptions {
  provider: Provider;
  tools: Tool[];
  systemPrompt: string;
  task: string;
  maxIterations?: number;
  onToolCall?: (call: ToolCall, result: ToolResult) => void;
}

export interface AgentResult {
  messages: Message[];
  finalMessage: string;
  totalUsage: { inputTokens: number; outputTokens: number };
}

export async function runAgent(options: AgentOptions): Promise<AgentResult> {
  const {
    provider,
    tools,
    systemPrompt,
    task,
    maxIterations = 50,
    onToolCall,
  } = options;

  const toolDefs: ToolDefinition[] = tools.map((t) => ({
    name: t.name,
    description: t.description,
    parameters: t.parameters,
  }));

  const toolMap = new Map(tools.map((t) => [t.name, t]));
  const messages: Message[] = [{ role: "user", content: task }];
  const totalUsage = { inputTokens: 0, outputTokens: 0 };

  for (let i = 0; i < maxIterations; i++) {
    const response = await provider.chat(systemPrompt, messages, toolDefs);

    totalUsage.inputTokens += response.usage.inputTokens;
    totalUsage.outputTokens += response.usage.outputTokens;

    messages.push(response.message);

    if (response.stopReason === "end_turn") {
      return {
        messages,
        finalMessage: response.message.content,
        totalUsage,
      };
    }

    for (const call of response.message.toolCalls ?? []) {
      const tool = toolMap.get(call.name);
      const result: ToolResult = tool
        ? await tool.execute(call.arguments)
        : { output: "", error: `Unknown tool: ${call.name}` };

      onToolCall?.(call, result);

      messages.push({
        role: "tool",
        toolCallId: call.id,
        content: result.error ?? result.output,
      });
    }
  }

  return {
    messages,
    finalMessage: "[biscuit] Max iterations reached",
    totalUsage,
  };
}
