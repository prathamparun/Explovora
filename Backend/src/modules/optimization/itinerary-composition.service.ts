import { llmService } from "../../integrations/llm/llm.service";
import type {
  CandidateItinerary,
  OptimizationInput,
} from "./optimization.types";

export interface ItineraryComposition {
  summary: string;
  highlights: string[];
  tradeoffs: string[];
  days: {
    date: string;
    description: string;
    stops: {
      destinationId: string;
      description: string;
    }[];
  }[];
}

function extractJSON(text: string): unknown {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  return JSON.parse(cleaned);
}

function createFallback(
  candidate: CandidateItinerary,
): ItineraryComposition {
  return {
    summary: `${candidate.strategy.replaceAll("_", " ")} itinerary covering ${candidate.visitedDestinationIds.length} destinations.`,
    highlights: [
      `${candidate.visitedDestinationIds.length} destinations scheduled`,
    ],
    tradeoffs: [
      `${candidate.unvisitedDestinationIds.length} destinations not included`,
    ],
    days: candidate.days.map((day) => ({
      date: day.date,
      description: `Explore ${day.stops.length} destinations on this day.`,
      stops: day.stops.map((stop) => ({
        destinationId: stop.destinationId,
        description: `Visit ${stop.destinationName}.`,
      })),
    })),
  };
}

function validateComposition(
  value: unknown,
  candidate: CandidateItinerary,
): ItineraryComposition {
  if (!value || typeof value !== "object") {
    throw new Error("Invalid composition response");
  }

  const result = value as Record<string, unknown>;

  if (
    typeof result.summary !== "string" ||
    !Array.isArray(result.highlights) ||
    !Array.isArray(result.tradeoffs) ||
    !Array.isArray(result.days)
  ) {
    throw new Error("Invalid composition structure");
  }

  if (
    !result.highlights.every(
      (item) => typeof item === "string",
    ) ||
    !result.tradeoffs.every(
      (item) => typeof item === "string",
    )
  ) {
    throw new Error("Invalid composition text fields");
  }

  if (result.days.length !== candidate.days.length) {
    throw new Error("LLM changed the itinerary day count");
  }

  const days = result.days.map((rawDay, index) => {
    if (!rawDay || typeof rawDay !== "object") {
      throw new Error("Invalid itinerary day");
    }

    const day = rawDay as Record<string, unknown>;
    const expectedDay = candidate.days[index];

    if (
      day.date !== expectedDay.date ||
      typeof day.description !== "string" ||
      !Array.isArray(day.stops)
    ) {
      throw new Error("LLM changed itinerary day data");
    }

    if (day.stops.length !== expectedDay.stops.length) {
      throw new Error("LLM changed the number of stops");
    }

    const stops = day.stops.map((rawStop, stopIndex) => {
      if (!rawStop || typeof rawStop !== "object") {
        throw new Error("Invalid itinerary stop");
      }

      const stop = rawStop as Record<string, unknown>;
      const expectedStop = expectedDay.stops[stopIndex];

      if (
        stop.destinationId !== expectedStop.destinationId ||
        typeof stop.description !== "string"
      ) {
        throw new Error("LLM changed destination ordering or identity");
      }

      return {
        destinationId: expectedStop.destinationId,
        description: stop.description,
      };
    });

    return {
      date: expectedDay.date,
      description: day.description,
      stops,
    };
  });

  return {
    summary: result.summary,
    highlights: result.highlights,
    tradeoffs: result.tradeoffs,
    days,
  };
}

export async function composeItinerary(
  input: OptimizationInput,
  candidate: CandidateItinerary,
): Promise<ItineraryComposition> {
  const destinationDetails = input.destinations.map(
    (destination) => ({
      id: destination.id,
      name: destination.name,
      interests: input.trip.interests,
    }),
  );

  const prompt = `
You are composing the presentation of an already validated travel itinerary.

You must follow these rules:
1. Do not add, remove, or reorder days.
2. Do not add, remove, or reorder destinations.
3. Do not change destination IDs.
4. Do not invent travel times, opening hours, distances, or schedules.
5. Only generate descriptive text.
6. Return valid JSON only. No markdown.

Strategy: ${candidate.strategy}

Destinations:
${JSON.stringify(destinationDetails)}

Validated itinerary:
${JSON.stringify(candidate.days)}

Return exactly this JSON structure:
{
  "summary": "string",
  "highlights": ["string"],
  "tradeoffs": ["string"],
  "days": [
    {
      "date": "YYYY-MM-DD",
      "description": "string",
      "stops": [
        {
          "destinationId": "existing destination ID",
          "description": "string"
        }
      ]
    }
  ]
}
`;

  try {
    const response = await llmService.generate(prompt, {
      temperature: 0.3,
      maxTokens: 2048,
    });

    return validateComposition(
      extractJSON(response.text),
      candidate,
    );
  } catch (error) {
    console.error(
      "Itinerary composition failed:",
      error instanceof Error ? error.message : error,
    );

    return createFallback(candidate);
  }
}

export async function composeItineraries(
  input: OptimizationInput,
  candidates: CandidateItinerary[],
) {
  return Promise.all(
    candidates.map(async (candidate) => ({
      ...candidate,
      aiContent: await composeItinerary(input, candidate),
    })),
  );
}