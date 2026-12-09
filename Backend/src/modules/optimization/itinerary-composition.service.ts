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
    summary: `This ${candidate.strategy.replaceAll("_", " ").toLowerCase()} itinerary includes ${candidate.visitedDestinationIds.length} destinations across ${candidate.days.length} days. The schedule follows the validated route and available time constraints.`,
    highlights: [
      `${candidate.visitedDestinationIds.length} destinations are included in the itinerary.`,
      `${candidate.days.length} days of planned exploration.`,
      "The destination order follows the calculated route.",
    ],
    tradeoffs: [
      candidate.unvisitedDestinationIds.length > 0
        ? `${candidate.unvisitedDestinationIds.length} selected destinations could not be included in this itinerary.`
        : "All selected destinations are included.",
      "Actual conditions such as traffic and unexpected delays may affect the schedule.",
    ],
    days: candidate.days.map((day) => ({
      date: day.date,
      description: `Explore ${day.stops.length} destinations according to the planned schedule for this day.`,
      stops: day.stops.map((stop) => ({
        destinationId: stop.destinationId,
        description: `Visit ${stop.destinationName} as part of the day's planned route.`,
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
        throw new Error(
          "LLM changed destination ordering or identity",
        );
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
You are an experienced travel itinerary editor.

Your task is to explain an already validated travel itinerary in useful, detailed and natural language.

You are NOT responsible for planning or modifying the itinerary.

STRICT RULES:
1. Do not add, remove or reorder days.
2. Do not add, remove or reorder destinations.
3. Do not change destination IDs.
4. Do not change dates or schedules.
5. Do not invent travel times, distances, opening hours, coordinates or routes.
6. Do not invent destination facilities, attractions, historical facts or services.
7. Do not claim that a destination offers something unless that information is provided.
8. Only generate descriptive text based on the supplied information.
9. Return valid JSON only. Do not include markdown or explanations outside JSON.

STRATEGY:
${candidate.strategy}

TRIP INTERESTS:
${JSON.stringify(input.trip.interests)}

DESTINATIONS:
${JSON.stringify(destinationDetails)}

VALIDATED ITINERARY:
${JSON.stringify(candidate.days)}

CONTENT REQUIREMENTS:

SUMMARY:
Write a meaningful explanation of this itinerary.
Explain its overall travel approach and what kind of experience it prioritizes.
Use approximately 80-120 words.
Avoid generic promotional language.

HIGHLIGHTS:
Provide 3-5 useful highlights.
Explain what makes this particular itinerary useful or distinctive.
Base every point on the actual itinerary.
Avoid repeating the summary.

TRADEOFFS:
Provide 2-4 realistic tradeoffs.
Explain limitations or compromises of this itinerary.
Consider the number of destinations, schedule density and travel burden where supported by the supplied data.
Do not invent problems.

DAILY DESCRIPTIONS:
Write a useful description for each day.
Explain the flow of that day's planned destinations.
Use approximately 40-70 words per day.
Do not change the day's date or destinations.

STOP DESCRIPTIONS:
Write a concise description for each destination.
Explain its role in the day's itinerary.
Use approximately 20-40 words.
Do not invent destination-specific facts.

RETURN EXACTLY THIS JSON STRUCTURE:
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
      temperature: 0.5,
      maxTokens: 4096,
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