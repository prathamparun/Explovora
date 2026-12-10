import { prisma } from "../../lib/prisma";
import { getTripById } from "../trips/trip.service";
import { buildTripTravelMatrix } from "../routing/routing.service";
import { generateItineraries } from "./strategy.service";
import { composeItineraries } from "./itinerary-composition.service";
import type { OptimizationInput } from "./optimization.types";

export class OptimizationServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "OptimizationServiceError";
  }
}

export async function planTrip(
  tripId: string,
  userId: string,
) {
  const trip = await getTripById(tripId, userId);

  if (!trip) {
    throw new OptimizationServiceError("Trip not found", 404);
  }

  const existingItineraries = await prisma.itinerary.findMany({
    where: {
      tripId,
      status: {
        not: "OUTDATED",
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
    orderBy: {
      createdAt: "desc",
    },
  });

  if (existingItineraries.length > 0) {
    return {
      tripId,
      itineraries: existingItineraries,
      failures: [],
    };
  }

  const travelMatrix = await buildTripTravelMatrix(
    tripId,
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
        tripId,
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
        throw new OptimizationServiceError(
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

  const result = await generateItineraries(input);

  const composedItineraries = await composeItineraries(
    input,
    result.itineraries,
    result.research,
  );

  const savedItineraries = await prisma.$transaction(
    async (tx) => {
      return Promise.all(
        composedItineraries.map((candidate) =>
          tx.itinerary.create({
            data: {
              tripId,
              strategy: candidate.strategy,
              score: candidate.score,
              status: "DRAFT",
              aiContent: JSON.parse(
                JSON.stringify({
                  ...candidate.aiContent,
                  destinationResearch: result.research,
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
                      waitingDurationMinutes:
                        stop.waitingDurationMinutes,
                      visitDurationMinutes:
                        stop.visitDurationMinutes,
                      travelDurationFromPrevious:
                        stop.travelDurationFromPrevious,
                      travelDistanceFromPrevious:
                        stop.travelDistanceFromPrevious,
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
          }),
        ),
      );
    },
  );

  return {
    tripId,
    itineraries: savedItineraries,
    failures: result.failures,
  };
}