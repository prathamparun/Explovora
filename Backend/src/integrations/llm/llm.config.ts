import OpenAI from "openai";

function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not configured`);
  }

  return value;
}

let llmClient: OpenAI | undefined;

export function getLLMClient(): OpenAI {
  if (!llmClient) {
    llmClient = new OpenAI({
      apiKey: getRequiredEnv("LLM_API_KEY"),
      baseURL: getRequiredEnv("LLM_BASE_URL"),
      timeout: 15000,
      maxRetries: 2,
    });
  }

  return llmClient;
}