import { llmService } from "../../integrations/llm/llm.service";
import type {
  CandidateItinerary,
  DestinationResearch,
  FeasibilityReview,
  OptimizationInput,
  OptimizationStrategy,
} from "./optimization.types";

export interface ItineraryComposition {
  summary: string;
  feasibility: FeasibilityReview;
}

function createFallback(
  candidate: CandidateItinerary,
): ItineraryComposition {
  return {
    summary: `${candidate.strategy.replaceAll("_", " ").toLowerCase()} itinerary covering ${candidate.visitedDestinationIds.length} destinations across ${candidate.days.length} days.`,
    feasibility: {
      status: "UNVERIFIED",
      summary:
        "The schedule passed backend constraint checks. Practical exploration time has not been independently verified.",
      issues: [],
    },
  };
}

function extractJSON(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  return JSON.parse(cleaned);
}

function validateComposition(
  value: unknown,
): ItineraryComposition {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid feasibility response");
  }

  const result = value as Record<string, unknown>;

  if (
    typeof result.summary !== "string" ||
    !result.feasibility ||
    typeof result.feasibility !== "object"
  ) {
    throw new Error("Invalid composition structure");
  }

  const feasibility =
    result.feasibility as Record<string, unknown>;

  if (
    !["FEASIBLE", "NEEDS_ATTENTION"].includes(
      feasibility.status as string,
    ) ||
    typeof feasibility.summary !== "string" ||
    !Array.isArray(feasibility.issues)
  ) {
    throw new Error("Invalid feasibility structure");
  }

  const issues = feasibility.issues.map((item) => {
    if (!item || typeof item !== "object") {
      throw new Error("Invalid feasibility issue");
    }

    const issue = item as Record<string, unknown>;

    if (
      typeof issue.destinationId !== "string" ||
      typeof issue.issue !== "string" ||
      (
        issue.suggestedDurationMinutes !== null &&
        (
          typeof issue.suggestedDurationMinutes !== "number" ||
          !Number.isInteger(issue.suggestedDurationMinutes)
        )
      )
    ) {
      throw new Error("Invalid feasibility issue fields");
    }

    return {
      destinationId: issue.destinationId,
      issue: issue.issue,
      suggestedDurationMinutes:
        issue.suggestedDurationMinutes as number | null,
    };
  });

  return {
    summary: result.summary,
    feasibility: {
      status: feasibility.status as
        | "FEASIBLE"
        | "NEEDS_ATTENTION",
      summary: feasibility.summary,
      issues,
    },
  };
}

export async function composeItinerary(
  input: OptimizationInput,
  candidate: CandidateItinerary,
  research: DestinationResearch[],
): Promise<ItineraryComposition> {
  const prompt = `
You are a practical travel itinerary feasibility reviewer.

Review the supplied backend-generated itinerary.

STRATEGY:
${candidate.strategy}

TRIP:
${JSON.stringify({
  startTime: input.trip.startTime,
  endTime: input.trip.endTime,
  interests: input.trip.interests,
})}

DESTINATION RESEARCH:
${JSON.stringify(research)}

OPTIMIZED ITINERARY:
${JSON.stringify(candidate.days)}

Review:
1. Is the allocated visit duration sufficient for the destination?
2. Does it allow time for important must-do activities?
3. Is the day too crowded?
4. Does the schedule match the selected strategy?
5. Are there obvious practical concerns?

IMPORTANT:
- You are reviewing, not constructing the itinerary.
- Do not invent travel times or distances.
- Do not change dates, destinations or their order.
- Do not claim that opening hours are verified.
- Do not suggest a duration outside 15-240 minutes.
- Consider the strategy when reviewing visit durations.
- A short visit may be appropriate for Maximum Coverage.
- A longer visit is expected for Relaxed.
- Do not mark a schedule infeasible merely because it is busy.
- Report only meaningful practical problems.
- Return valid JSON only.

Required response:
{
  "summary": "Strategy-specific itinerary explanation",
  "feasibility": {
    "status": "FEASIBLE",
    "summary": "Practical feasibility assessment",
    "issues": [
      {
        "destinationId": "existing-id",
        "issue": "Explanation",
        "suggestedDurationMinutes": 120
      }
    ]
  }
}
`;

  try {
    const response = await llmService.generate(prompt, {
      temperature: 0.2,
      maxTokens: 2048,
    });

    const result = validateComposition(
      extractJSON(response.text),
    );

    const validIds = new Set(
      candidate.visitedDestinationIds,
    );

    if (
      result.feasibility.issues.some(
        (issue) => !validIds.has(issue.destinationId),
      )
    ) {
      throw new Error("LLM referenced an unscheduled destination");
    }

    return result;
  } catch (error) {
    console.error(
      "Feasibility review failed:",
      error instanceof Error ? error.message : error,
    );

    return createFallback(candidate);
  }
}

export async function composeItineraries(
  input: OptimizationInput,
  candidates: CandidateItinerary[],
  research: DestinationResearch[],
) {
  return Promise.all(
    candidates.map(async (candidate) => ({
      ...candidate,
      aiContent: await composeItinerary(
        input,
        candidate,
        research,
      ),
    })),
  );
}