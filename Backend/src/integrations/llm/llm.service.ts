import { getLLMClient } from "./llm.config";
import type {
  LLMGenerationOptions,
  LLMGenerationResult,
  LLMProvider,
} from "./llm.types";

export class LLMServiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LLMServiceError";
  }
}

export class LLMService implements LLMProvider {
  async generate(
    prompt: string,
    options: LLMGenerationOptions = {},
  ): Promise<LLMGenerationResult> {
    const model = process.env.LLM_MODEL;

    if (!model) {
      throw new LLMServiceError("LLM_MODEL is not configured");
    }

    try {
      const client = getLLMClient();

      const response = await client.chat.completions.create({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: options.temperature ?? 0.2,
        max_tokens: options.maxTokens ?? 2048,
      });

      const text = response.choices[0]?.message?.content;

      if (typeof text !== "string" || !text.trim()) {
        throw new LLMServiceError("LLM returned an empty response");
      }

      return { text, model };
    } catch (error) {
      if (error instanceof LLMServiceError) {
        throw error;
      }

      throw new LLMServiceError(
        error instanceof Error
          ? `LLM generation failed: ${error.message}`
          : "LLM generation failed",
      );
    }
  }
}

export const llmService = new LLMService();