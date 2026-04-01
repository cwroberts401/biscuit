import type { Provider } from "./types.js";
import { createAnthropicProvider } from "./anthropic.js";
import { createOpenAIProvider } from "./openai.js";

export type { Provider, ProviderResponse, Message, ToolDefinition, ToolCall } from "./types.js";

export function createProvider(name?: string, model?: string): Provider {
  const provider = name || process.env.BISCUIT_PROVIDER || "anthropic";

  switch (provider) {
    case "anthropic":
      return createAnthropicProvider(model);
    case "openai":
      return createOpenAIProvider(model);
    default:
      throw new Error(`Unknown provider: ${provider}`);
  }
}
