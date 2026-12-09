import { prisma } from "../../lib/prisma";
import type {
  CreateTripInput,
  UpdateTripInput,
} from "./trip.validation";
import { invalidateTripItineraries } from "../itineraries/itinerary-invalidation.service";

export class TripServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "TripServiceError";
  }
}

export async function createTrip(
  userId: string,
  input: CreateTripInput,
) {
  return prisma.trip.create({
    data: {
      userId,
      name: input.name,
      startDate: new Date(`${input.startDate}T00:00:00.000Z`),
      endDate: new Date(`${input.endDate}T00:00:00.000Z`),
      startTime: input.startTime,
      endTime: input.endTime,
      transportationMode: input.transportationMode,
      groupSize: input.groupSize,
      travelStyle: input.travelStyle ?? null,
    },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      transportationMode: true,
      groupSize: true,
      travelStyle: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getUserTrips(userId: string) {
  return prisma.trip.findMany({
    where: {
      userId,
    },
    orderBy: {
      createdAt: "desc",
    },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      transportationMode: true,
      groupSize: true,
      travelStyle: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function getTripById(
  tripId: string,
  userId: string,
) {
  return prisma.trip.findFirst({
    where: {
      id: tripId,
      userId,
    },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      transportationMode: true,
      groupSize: true,
      travelStyle: true,
      createdAt: true,
      updatedAt: true,
    },
  });
}

export async function updateTrip(
  tripId: string,
  userId: string,
  input: UpdateTripInput,
) {
  const existingTrip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      userId,
    },
    select: {
      id: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      transportationMode: true,
      groupSize: true,
      travelStyle: true,
    },
  });

  if (!existingTrip) {
    return null;
  }

  const startDate = input.startDate
    ? new Date(`${input.startDate}T00:00:00.000Z`)
    : existingTrip.startDate;

  const endDate = input.endDate
    ? new Date(`${input.endDate}T00:00:00.000Z`)
    : existingTrip.endDate;

  const startTime = input.startTime ?? existingTrip.startTime;
  const endTime = input.endTime ?? existingTrip.endTime;

  if (endDate < startDate) {
    throw new TripServiceError(
      "End date must be on or after start date",
      400,
    );
  }

  if (endTime <= startTime) {
    throw new TripServiceError(
      "End time must be later than start time",
      400,
    );
  }

  const planningChanged =
    startDate.getTime() !== existingTrip.startDate.getTime() ||
    endDate.getTime() !== existingTrip.endDate.getTime() ||
    startTime !== existingTrip.startTime ||
    endTime !== existingTrip.endTime ||
    (input.transportationMode !== undefined &&
      input.transportationMode !== existingTrip.transportationMode) ||
    (input.groupSize !== undefined &&
      input.groupSize !== existingTrip.groupSize) ||
    (input.travelStyle !== undefined &&
      input.travelStyle !== existingTrip.travelStyle);

  const updatedTrip = await prisma.trip.update({
    where: {
      id: existingTrip.id,
    },
    data: {
      ...(input.name !== undefined && { name: input.name }),
      ...(input.startDate !== undefined && { startDate }),
      ...(input.endDate !== undefined && { endDate }),
      ...(input.startTime !== undefined && { startTime }),
      ...(input.endTime !== undefined && { endTime }),
      ...(input.transportationMode !== undefined && {
        transportationMode: input.transportationMode,
      }),
      ...(input.groupSize !== undefined && {
        groupSize: input.groupSize,
      }),
      ...(input.travelStyle !== undefined && {
        travelStyle: input.travelStyle,
      }),
    },
    select: {
      id: true,
      name: true,
      startDate: true,
      endDate: true,
      startTime: true,
      endTime: true,
      transportationMode: true,
      groupSize: true,
      travelStyle: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (planningChanged) {
    await invalidateTripItineraries(tripId);
  }

  return updatedTrip;
}

export async function deleteTrip(
  tripId: string,
  userId: string,
) {
  const result = await prisma.trip.deleteMany({
    where: {
      id: tripId,
      userId,
    },
  });

  return result.count > 0;
}