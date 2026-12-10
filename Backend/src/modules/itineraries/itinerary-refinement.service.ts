import { prisma } from "../../lib/prisma";
import { llmService } from "../../integrations/llm/llm.service";
import { getTripById } from "../trips/trip.service";
import { buildTripTravelMatrix } from "../routing/routing.service";
import { researchDestinationsWithAI } from "../optimization/duration-estimation.service";
import { generateCandidate } from "../optimization/candidate-generation.service";
import { composeItinerary } from "../optimization/itinerary-composition.service";
import type {
  OptimizationInput,
  OptimizationStrategy,
} from "../optimization/optimization.types";

export class ItineraryRefinementError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ItineraryRefinementError";
  }
}

interface RefinementInstructions {
  strategy: OptimizationStrategy;
  maxStopsPerDay: number | null;
  preferredDestinationIds: string[];
}

function parseInstructions(text: string): RefinementInstructions {
  const cleaned = text
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "")
    .trim();

  const parsed = JSON.parse(cleaned) as Record<string, unknown>;

  const strategies: OptimizationStrategy[] = [
    "BALANCED",
    "RELAXED",
    "MAXIMUM_COVERAGE",
  ];

  if (!strategies.includes(parsed.strategy as OptimizationStrategy)) {
    throw new Error("Invalid refinement strategy");
  }

  const maxStops = parsed.maxStopsPerDay;

  if (
    maxStops !== null &&
    (!Number.isInteger(maxStops) ||
      (maxStops as number) < 1 ||
      (maxStops as number) > 10)
  ) {
    throw new Error("Invalid maximum stops per day");
  }

  if (
    !Array.isArray(parsed.preferredDestinationIds) ||
    !parsed.preferredDestinationIds.every(
      (id) => typeof id === "string",
    )
  ) {
    throw new Error("Invalid preferred destination IDs");
  }

  return {
    strategy: parsed.strategy as OptimizationStrategy,
    maxStopsPerDay: maxStops as number | null,
    preferredDestinationIds: parsed.preferredDestinationIds as string[],
  };
}

async function interpretRefinement(
  instruction: string,
  strategy: string,
  destinations: { id: string; name: string }[],
): Promise<RefinementInstructions> {
  const prompt = `
Interpret this travel itinerary refinement request.

Existing strategy: ${strategy}

Available destinations:
${JSON.stringify(destinations)}

User request:
${instruction}

Rules:
- Do not invent destination IDs.
- Select only IDs from the supplied destination list.
- Choose RELAXED, BALANCED, or MAXIMUM_COVERAGE.
- Use maxStopsPerDay between 1 and 10, or null if unspecified.
- Use preferredDestinationIds for destinations the user explicitly wants prioritized.
- Do not interpret a request to remove a destination as permission to remove a required destination.
- Return JSON only.

Required format:
{
  "strategy": "BALANCED",
  "maxStopsPerDay": null,
  "preferredDestinationIds": []
}
`;

  const response = await llmService.generate(prompt, {
    temperature: 0,
    maxTokens: 500,
  });

  return parseInstructions(response.text);
}

export async function refineItinerary(
  itineraryId: string,
  userId: string,
  instruction: string,
) {
  if (!instruction.trim() || instruction.length > 1000) {
    throw new ItineraryRefinementError(
      "Refinement instruction must contain between 1 and 1000 characters",
      400,
    );
  }

  const existing = await prisma.itinerary.findFirst({
    where: {
      id: itineraryId,
      trip: {
        userId,
      },
    },
    select: {
      id: true,
      tripId: true,
      strategy: true,
    },
  });

  if (!existing) {
    throw new ItineraryRefinementError(
      "Itinerary not found",
      404,
    );
  }

  const trip = await getTripById(existing.tripId, userId);

  if (!trip) {
    throw new ItineraryRefinementError("Trip not found", 404);
  }

  const travelMatrix = await buildTripTravelMatrix(
    existing.tripId,
    userId,
  );

  const destinationIds = travelMatrix.destinations.map(
    (destination) => destination.id,
  );

  const [destinationRecords, tripInterests] = await Promise.all([
    prisma.destination.findMany({
      where: {
        id: {
          in: destinationIds,
        },
      },
      select: {
        id: true,
        name: true,
        latitude: true,
        longitude: true,
        openingHours: true,
      },
    }),
    prisma.tripInterest.findMany({
      where: {
        tripId: existing.tripId,
      },
      select: {
        interest: true,
      },
    }),
  ]);

  const destinationMap = new Map(
    destinationRecords.map((destination) => [
      destination.id,
      destination,
    ]),
  );

  const destinations = travelMatrix.destinations.map(
    (destination) => {
      const record = destinationMap.get(destination.id);

      if (!record) {
        throw new ItineraryRefinementError(
          `Destination data missing for ${destination.name}`,
          500,
        );
      }

      return {
        id: record.id,
        name: record.name,
        latitude: record.latitude,
        longitude: record.longitude,
        priority: destination.priority,
        required: destination.required,
        openingHours: record.openingHours,
      };
    },
  );

  const input: OptimizationInput = {
    trip: {
      id: trip.id,
      startDate: trip.startDate,
      endDate: trip.endDate,
      startTime: trip.startTime,
      endTime: trip.endTime,
      transportationMode: trip.transportationMode,
      groupSize: trip.groupSize,
      interests: tripInterests.map((item) => item.interest),
    },
    destinations,
    matrix: {
      durations: travelMatrix.durations,
      distances: travelMatrix.distances,
    },
  };

  let instructions: RefinementInstructions;

  try {
    instructions = await interpretRefinement(
      instruction,
      existing.strategy,
      destinations.map(({ id, name }) => ({ id, name })),
    );
  } catch (error) {
    throw new ItineraryRefinementError(
      error instanceof Error
        ? `Could not interpret refinement request: ${error.message}`
        : "Could not interpret refinement request",
      422,
    );
  }

  const destinationResearch = await researchDestinationsWithAI(input);

  let candidate;

  try {
    candidate = generateCandidate(
      input,
      destinationResearch.durations[instructions.strategy],
      instructions.strategy,
      {
        maxStopsPerDay: instructions.maxStopsPerDay ?? undefined,
        preferredDestinationIds: instructions.preferredDestinationIds,
      },
    );
  } catch (error) {
    throw new ItineraryRefinementError(
      error instanceof Error
        ? error.message
        : "Refined itinerary is infeasible",
      422,
    );
  }

  const composition = await composeItinerary(
    input,
    candidate,
    destinationResearch.research,
  );

  return prisma.itinerary.create({
    data: {
      tripId: existing.tripId,
      strategy: candidate.strategy,
      score: candidate.score,
      status: "DRAFT",
      aiContent: JSON.parse(
        JSON.stringify({
          ...composition,
          destinationResearch: destinationResearch.research,
        }),
      ),
      days: {
        create: candidate.days.map((day) => ({
          date: new Date(`${day.date}T00:00:00.000Z`),
          startTime: trip.startTime,
          endTime: trip.endTime,
          stops: {
            create: day.stops.map((stop, index) => ({
              destinationId: stop.destinationId,
              sequence: index + 1,
              arrivalTime: stop.arrivalTime,
              visitStartTime: stop.visitStartTime,
              departureTime: stop.departureTime,
              waitingDurationMinutes: stop.waitingDurationMinutes,
              visitDurationMinutes: stop.visitDurationMinutes,
              travelDurationFromPrevious: stop.travelDurationFromPrevious,
              travelDistanceFromPrevious: stop.travelDistanceFromPrevious,
            })),
          },
        })),
      },
    },
    include: {
      days: {
        orderBy: {
          date: "asc",
        },
        include: {
          stops: {
            orderBy: {
              sequence: "asc",
            },
            include: {
              destination: true,
            },
          },
        },
      },
    },
  });
}