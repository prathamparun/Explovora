import type {
  CandidateItinerary,
  OptimizationInput,
  OptimizationStrategy,
} from "./optimization.types";

import { validateOptimizationInput } from "./optimization.validation";
import { estimateVisitDurationsWithAI } from "./duration-estimation.service";
import { generateCandidate } from "./candidate-generation.service";
import { scoreCandidate } from "./candidate-scoring.service";

const STRATEGIES: OptimizationStrategy[] = [
  "BALANCED",
  "RELAXED",
  "MAXIMUM_COVERAGE",
];

export interface ScoredItinerary extends CandidateItinerary {
  score: number;
}

export interface StrategyGenerationResult {
  itineraries: ScoredItinerary[];
  failures: {
    strategy: OptimizationStrategy;
    reason: string;
  }[];
}

export async function generateItineraries(
  input: OptimizationInput,
): Promise<StrategyGenerationResult> {
  validateOptimizationInput(input);

  const durations = await estimateVisitDurationsWithAI(
    input.destinations,
  );

  const itineraries: ScoredItinerary[] = [];
  const failures: StrategyGenerationResult["failures"] = [];

  for (const strategy of STRATEGIES) {
    try {
      const candidate = generateCandidate(
        input,
        durations,
        strategy,
      );

      const score = scoreCandidate(
        candidate,
        input.destinations,
        strategy,
      );

      itineraries.push({
        ...candidate,
        score,
      });
    } catch (error) {
      failures.push({
        strategy,
        reason:
          error instanceof Error
            ? error.message
            : "Unknown itinerary generation error",
      });
    }
  }

  if (itineraries.length === 0) {
    const failureDetails = failures
      .map((failure) => `${failure.strategy}: ${failure.reason}`)
      .join(" | ");
  
    throw new Error(
      `No feasible itinerary strategies could be generated. ${failureDetails}`,
    );
  }

  return {
    itineraries,
    failures,
  };
}