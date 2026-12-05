export interface LLMGenerationOptions {
    temperature?: number;
    maxTokens?: number;
  }
  
  export interface LLMGenerationResult {
    text: string;
    model: string;
  }
  
  export interface LLMProvider {
    generate(
      prompt: string,
      options?: LLMGenerationOptions,
    ): Promise<LLMGenerationResult>;
  }