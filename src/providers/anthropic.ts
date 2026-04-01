import Anthropic from "@anthropic-ai/sdk";
import type {
  Provider,
  ProviderResponse,
  Message,
  ToolDefinition,
  ToolCall,
} from "./types.js";

export function createAnthropicProvider(model?: string): Provider {
  const client = new Anthropic();
  const modelId = model || process.env.BISCUIT_MODEL || "claude-sonnet-4-20250514";

  return {
    async chat(
      systemPrompt: string,
      messages: Message[],
      tools: ToolDefinition[],
    ): Promise<ProviderResponse> {
      const response = await client.messages.create({
        model: modelId,
        max_tokens: 8192,
        system: systemPrompt,
        messages: toAnthropicMessages(messages),
        tools: tools.map((t) => ({
          name: t.name,
          description: t.description,
          input_schema: t.parameters as Anthropic.Tool["input_schema"],
        })),
      });

      return fromAnthropicResponse(response);
    },
  };
}

function toAnthropicMessages(
  messages: Message[],
): Anthropic.MessageParam[] {
  const result: Anthropic.MessageParam[] = [];

  for (const msg of messages) {
    if (msg.role === "user") {
      result.push({ role: "user", content: msg.content });
    } else if (msg.role === "assistant") {
      const content: Anthropic.ContentBlockParam[] = [];
      if (msg.content) {
        content.push({ type: "text", text: msg.content });
      }
      if (msg.toolCalls) {
        for (const tc of msg.toolCalls) {
          content.push({
            type: "tool_use",
            id: tc.id,
            name: tc.name,
            input: tc.arguments,
          });
        }
      }
      result.push({ role: "assistant", content });
    } else if (msg.role === "tool") {
      // Tool results must be grouped into the preceding user turn for Anthropic
      const last = result[result.length - 1];
      const toolBlock: Anthropic.ToolResultBlockParam = {
        type: "tool_result",
        tool_use_id: msg.toolCallId!,
        content: msg.content,
      };
      if (last && last.role === "user" && Array.isArray(last.content)) {
        (last.content as Anthropic.ContentBlockParam[]).push(toolBlock);
      } else {
        result.push({ role: "user", content: [toolBlock] });
      }
    }
  }

  return result;
}

function fromAnthropicResponse(
  response: Anthropic.Message,
): ProviderResponse {
  let text = "";
  const toolCalls: ToolCall[] = [];

  for (const block of response.content) {
    if (block.type === "text") {
      text += block.text;
    } else if (block.type === "tool_use") {
      toolCalls.push({
        id: block.id,
        name: block.name,
        arguments: block.input as Record<string, unknown>,
      });
    }
  }

  return {
    message: {
      role: "assistant",
      content: text,
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    },
    stopReason: response.stop_reason === "tool_use" ? "tool_use" : "end_turn",
    usage: {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    },
  };
}
