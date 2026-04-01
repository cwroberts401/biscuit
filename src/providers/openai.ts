import OpenAI from "openai";
import type {
  Provider,
  ProviderResponse,
  Message,
  ToolDefinition,
  ToolCall,
} from "./types.js";

export function createOpenAIProvider(model?: string): Provider {
  const client = new OpenAI();
  const modelId = model || process.env.BISCUIT_MODEL || "gpt-4o";

  return {
    async chat(
      systemPrompt: string,
      messages: Message[],
      tools: ToolDefinition[],
    ): Promise<ProviderResponse> {
      const response = await client.chat.completions.create({
        model: modelId,
        messages: [
          { role: "system", content: systemPrompt },
          ...toOpenAIMessages(messages),
        ],
        tools: tools.map((t) => ({
          type: "function" as const,
          function: {
            name: t.name,
            description: t.description,
            parameters: t.parameters,
          },
        })),
      });

      return fromOpenAIResponse(response);
    },
  };
}

function toOpenAIMessages(
  messages: Message[],
): OpenAI.ChatCompletionMessageParam[] {
  return messages.map((msg) => {
    if (msg.role === "user") {
      return { role: "user" as const, content: msg.content };
    }
    if (msg.role === "tool") {
      return {
        role: "tool" as const,
        tool_call_id: msg.toolCallId!,
        content: msg.content,
      };
    }
    // assistant
    const assistantMsg: OpenAI.ChatCompletionAssistantMessageParam = {
      role: "assistant",
      content: msg.content || null,
    };
    if (msg.toolCalls) {
      assistantMsg.tool_calls = msg.toolCalls.map((tc) => ({
        id: tc.id,
        type: "function" as const,
        function: {
          name: tc.name,
          arguments: JSON.stringify(tc.arguments),
        },
      }));
    }
    return assistantMsg;
  });
}

function fromOpenAIResponse(
  response: OpenAI.ChatCompletion,
): ProviderResponse {
  const choice = response.choices[0];
  const msg = choice.message;

  const toolCalls: ToolCall[] = (msg.tool_calls ?? [])
    .filter((tc): tc is OpenAI.ChatCompletionMessageToolCall & { type: "function" } => tc.type === "function")
    .map((tc) => ({
      id: tc.id,
      name: tc.function.name,
      arguments: JSON.parse(tc.function.arguments),
    }));

  return {
    message: {
      role: "assistant",
      content: msg.content ?? "",
      toolCalls: toolCalls.length > 0 ? toolCalls : undefined,
    },
    stopReason: choice.finish_reason === "tool_calls" ? "tool_use" : "end_turn",
    usage: {
      inputTokens: response.usage?.prompt_tokens ?? 0,
      outputTokens: response.usage?.completion_tokens ?? 0,
    },
  };
}
