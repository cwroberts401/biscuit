import type { Provider, ProviderResponse, Message, ToolDefinition } from "../../src/providers/types.js";

interface ScriptedResponse {
  content?: string;
  toolCalls?: Array<{ name: string; arguments: Record<string, unknown> }>;
}

export function createMockProvider(responses: ScriptedResponse[]): Provider {
  let callIndex = 0;

  return {
    async chat(
      _systemPrompt: string,
      _messages: Message[],
      _tools: ToolDefinition[],
    ): Promise<ProviderResponse> {
      if (callIndex >= responses.length) {
        return {
          message: { role: "assistant", content: "No more scripted responses" },
          stopReason: "end_turn",
          usage: { inputTokens: 0, outputTokens: 0 },
        };
      }

      const scripted = responses[callIndex++];
      const hasToolCalls = scripted.toolCalls && scripted.toolCalls.length > 0;

      return {
        message: {
          role: "assistant",
          content: scripted.content ?? "",
          toolCalls: hasToolCalls
            ? scripted.toolCalls!.map((tc, i) => ({
                id: `call_${callIndex}_${i}`,
                name: tc.name,
                arguments: tc.arguments,
              }))
            : undefined,
        },
        stopReason: hasToolCalls ? "tool_use" : "end_turn",
        usage: { inputTokens: 100, outputTokens: 50 },
      };
    },
  };
}
