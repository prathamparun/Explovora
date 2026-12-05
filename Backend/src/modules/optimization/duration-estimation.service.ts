import { llmService } from "../../integrations/llm/llm.service";
import type {
  OptimizationDestination,
  VisitDuration,
} from "./optimization.types";

const DEFAULT_VISIT_DURATION = 60;
const MIN_VISIT_DURATION = 15;
const MAX_VISIT_DURATION = 240;

interface LLMVisitDuration {
  destinationId: string;
  durationMinutes: number;
}

interface LLMVisitDurationResponse {
  estimates: LLMVisitDuration[];
}

export function estimateVisitDuration(
  destination: OptimizationDestination,
): VisitDuration {
  const name = destination.name.toLowerCase();

  let duration = DEFAULT_VISIT_DURATION;

  if (
    name.includes("museum") ||
    name.includes("national park") ||
    name.includes("zoo")
  ) {
    duration = 120;
  } else if (
    name.includes("fort") ||
    name.includes("palace") ||
    name.includes("monument")
  ) {
    duration = 75;
  } else if (
    name.includes("temple") ||
    name.includes("church") ||
    name.includes("mosque")
  ) {
    duration = 45;
  }

  return {
    destinationId: destination.id,
    durationMinutes: duration,
  };
}

export function estimateVisitDurations(
  destinations: OptimizationDestination[],
): VisitDuration[] {
  return destinations.map(estimateVisitDuration);
}

function extractJson(text: string): unknown {
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  return JSON.parse(cleaned);
}

function isValidEstimate(
  value: unknown,
): value is LLMVisitDuration {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const estimate = value as Record<string, unknown>;

  return (
    typeof estimate.destinationId === "string" &&
    typeof estimate.durationMinutes === "number" &&
    Number.isInteger(estimate.durationMinutes) &&
    estimate.durationMinutes >= MIN_VISIT_DURATION &&
    estimate.durationMinutes <= MAX_VISIT_DURATION
  );
}

function buildPrompt(
  destinations: OptimizationDestination[],
): string {
  const destinationData = destinations.map((destination) => ({
    destinationId: destination.id,
    name: destination.name,
  }));

  return `
You are estimating realistic tourist visit durations.

Estimate how many minutes a typical visitor would spend at each destination.

Rules:
- Estimate the actual time needed to experience the destination.
- Do not include travel time.
- Do not include time spent travelling between destinations.
- Do not invent destination IDs.
- Return exactly one estimate for every supplied destination.
- Duration must be an integer between ${MIN_VISIT_DURATION} and ${MAX_VISIT_DURATION}.
- Return only valid JSON.
- Do not include Markdown or explanations.

Input destinations:
${JSON.stringify(destinationData)}

Required response format:
{
  "estimates": [
    {
      "destinationId": "destination-id",
      "durationMinutes": 60
    }
  ]
}
`;
}

export async function estimateVisitDurationsWithAI(
  destinations: OptimizationDestination[],
): Promise<VisitDuration[]> {
  if (destinations.length === 0) {
    return [];
  }

  const fallbackEstimates = estimateVisitDurations(destinations);

  try {
    const response = await llmService.generate(
      buildPrompt(destinations),
      {
        temperature: 0.1,
        maxTokens: 2048,
      },
    );

    const parsed = extractJson(response.text);

    if (
      typeof parsed !== "object" ||
      parsed === null ||
      !Array.isArray(
        (parsed as Record<string, unknown>).estimates,
      )
    ) {
      return fallbackEstimates;
    }

    const estimates = (
      parsed as LLMVisitDurationResponse
    ).estimates;

    const destinationIds = new Set(
      destinations.map((destination) => destination.id),
    );

    const validEstimates = new Map<string, number>();

    for (const estimate of estimates) {
      if (!isValidEstimate(estimate)) {
        continue;
      }

      if (!destinationIds.has(estimate.destinationId)) {
        continue;
      }

      if (validEstimates.has(estimate.destinationId)) {
        validEstimates.delete(estimate.destinationId);
        continue;
      }

      validEstimates.set(
        estimate.destinationId,
        estimate.durationMinutes,
      );
    }

    return destinations.map((destination) => ({
      destinationId: destination.id,
      durationMinutes:
        validEstimates.get(destination.id) ??
        fallbackEstimates.find(
          (estimate) =>
            estimate.destinationId === destination.id,
        )!.durationMinutes,
    }));
  } catch {
    return fallbackEstimates;
  }
}