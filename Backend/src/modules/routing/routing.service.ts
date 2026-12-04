import { prisma } from "../../lib/prisma";
import { getTripById } from "../trips/trip.service";
import {
  getDrivingMatrix,
  type MatrixCoordinate,
} from "../../integrations/mapbox/mapbox-matrix.service";

export class RoutingServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "RoutingServiceError";
  }
}

export async function buildTripTravelMatrix(
  tripId: string,
  userId: string,
) {
  const trip = await getTripById(tripId, userId);

  if (!trip) {
    throw new RoutingServiceError("Trip not found", 404);
  }

  if (trip.transportationMode !== "DRIVING") {
    throw new RoutingServiceError(
      "Only driving transportation is currently supported",
      400,
    );
  }

  const tripDestinations = await prisma.tripDestination.findMany({
    where: {
      tripId,
    },
    orderBy: [
      {
        createdAt: "asc",
      },
      {
        id: "asc",
      },
    ],
    select: {
      priority: true,
      required: true,
      destination: {
        select: {
          id: true,
          name: true,
          latitude: true,
          longitude: true,
        },
      },
    },
  });

  if (tripDestinations.length < 2) {
    throw new RoutingServiceError(
      "At least two destinations are required to build a travel matrix",
      400,
    );
  }

  const destinations = tripDestinations.map((item) => ({
    id: item.destination.id,
    name: item.destination.name,
    priority: item.priority,
    required: item.required,
  }));

  const locations: MatrixCoordinate[] = tripDestinations.map(
    (item) => ({
      latitude: item.destination.latitude,
      longitude: item.destination.longitude,
    }),
  );

  const matrix = await getDrivingMatrix(locations);

  return {
    destinations,
    durations: matrix.durations,
    distances: matrix.distances,
  };
}