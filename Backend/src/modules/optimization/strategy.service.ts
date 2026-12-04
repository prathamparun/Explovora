import type {
    CandidateItinerary,
    OptimizationInput,
    OptimizationStrategy,
  } from "./optimization.types";
  
  import { validateOptimizationInput } from "./optimization.validation";
  import { estimateVisitDurations } from "./duration-estimation.service";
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
  
  export function generateItineraries(
    input: OptimizationInput,
  ): StrategyGenerationResult {
    validateOptimizationInput(input);
  
    const durations = estimateVisitDurations(input.destinations);
  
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
      throw new Error(
        "No feasible itinerary strategies could be generated",
      );
    }
  
    return {
      itineraries,
      failures,
    };
  }