import { prisma } from "../../lib/prisma";
import type { Prisma } from "../../generated/prisma/client";

import {
  getPlaceDetails,
  GooglePlacesError,
} from "../../integrations/google-maps/google-places.service";

import type {
  AddDestinationInput,
  UpdateDestinationInput,
} from "./destination.validation";

import { invalidateTripItineraries } from "../itineraries/itinerary-invalidation.service";

export class DestinationServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "DestinationServiceError";
  }
}

function isPrismaUniqueConstraintError(
  error: unknown,
): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "P2002"
  );
}

async function verifyTripOwnership(
  tripId: string,
  userId: string,
) {
  const trip = await prisma.trip.findFirst({
    where: {
      id: tripId,
      userId,
    },
    select: {
      id: true,
    },
  });

  if (!trip) {
    throw new DestinationServiceError("Trip not found", 404);
  }
}

function toPrismaJson(
  value: unknown,
): Prisma.InputJsonValue | undefined {
  if (value === null || value === undefined) {
    return undefined;
  }

  return JSON.parse(
    JSON.stringify(value),
  ) as Prisma.InputJsonValue;
}

export async function addDestination(
  tripId: string,
  userId: string,
  input: AddDestinationInput,
) {
  await verifyTripOwnership(tripId, userId);

  let place;

  try {
    place = await getPlaceDetails(input.placeId);
  } catch (error) {
    if (error instanceof GooglePlacesError) {
      throw new DestinationServiceError(
        error.message,
        error.statusCode,
      );
    }

    throw error;
  }

  const openingHoursJson = toPrismaJson(place.openingHours);

  try {
    const destination = await prisma.$transaction(async (transaction) => {
      const savedDestination =
        await transaction.destination.upsert({
          where: {
            googlePlaceId: place.placeId,
          },
          create: {
            googlePlaceId: place.placeId,
            name: place.name,
            address: place.address,
            latitude: place.latitude,
            longitude: place.longitude,
            openingHours: openingHoursJson,
          },
          update: {
            name: place.name,
            address: place.address,
            latitude: place.latitude,
            longitude: place.longitude,
            openingHours: openingHoursJson,
          },
        });

      const association =
        await transaction.tripDestination.create({
          data: {
            tripId,
            destinationId: savedDestination.id,
            priority: input.priority,
            required: input.required,
            notes: input.notes ?? null,
          },
        });

      return {
        id: savedDestination.id,
        googlePlaceId: savedDestination.googlePlaceId,
        name: savedDestination.name,
        address: savedDestination.address,
        latitude: savedDestination.latitude,
        longitude: savedDestination.longitude,
        openingHours: savedDestination.openingHours,
        tripDestinationId: association.id,
        priority: association.priority,
        required: association.required,
        notes: association.notes,
        addedAt: association.createdAt,
      };
    });

    await invalidateTripItineraries(tripId);

    return destination;
  } catch (error) {
    if (isPrismaUniqueConstraintError(error)) {
      throw new DestinationServiceError(
        "This destination has already been added to the trip",
        409,
      );
    }

    throw error;
  }
}

export async function getTripDestinations(
  tripId: string,
  userId: string,
) {
  await verifyTripOwnership(tripId, userId);

  const destinations = await prisma.tripDestination.findMany({
    where: {
      tripId,
    },
    orderBy: {
      createdAt: "asc",
    },
    select: {
      id: true,
      priority: true,
      required: true,
      notes: true,
      createdAt: true,
      destination: {
        select: {
          id: true,
          googlePlaceId: true,
          name: true,
          address: true,
          latitude: true,
          longitude: true,
          openingHours: true,
        },
      },
    },
  });

  return destinations.map((item) => ({
    id: item.destination.id,
    googlePlaceId: item.destination.googlePlaceId,
    name: item.destination.name,
    address: item.destination.address,
    latitude: item.destination.latitude,
    longitude: item.destination.longitude,
    openingHours: item.destination.openingHours,
    tripDestinationId: item.id,
    priority: item.priority,
    required: item.required,
    notes: item.notes,
    addedAt: item.createdAt,
  }));
}

export async function updateDestination(
  tripId: string,
  userId: string,
  destinationId: string,
  input: UpdateDestinationInput,
) {
  await verifyTripOwnership(tripId, userId);

  const existingAssociation =
    await prisma.tripDestination.findUnique({
      where: {
        tripId_destinationId: {
          tripId,
          destinationId,
        },
      },
      select: {
        id: true,
        priority: true,
        required: true,
      },
    });

  if (!existingAssociation) {
    throw new DestinationServiceError(
      "Destination not found in this trip",
      404,
    );
  }

  const planningChanged =
    (input.priority !== undefined &&
      input.priority !== existingAssociation.priority) ||
    (input.required !== undefined &&
      input.required !== existingAssociation.required);

  const updatedAssociation =
    await prisma.tripDestination.update({
      where: {
        id: existingAssociation.id,
      },
      data: {
        ...(input.priority !== undefined && {
          priority: input.priority,
        }),
        ...(input.required !== undefined && {
          required: input.required,
        }),
        ...(input.notes !== undefined && {
          notes: input.notes,
        }),
      },
      select: {
        id: true,
        priority: true,
        required: true,
        notes: true,
        createdAt: true,
        destination: {
          select: {
            id: true,
            googlePlaceId: true,
            name: true,
            address: true,
            latitude: true,
            longitude: true,
            openingHours: true,
          },
        },
      },
    });

  if (planningChanged) {
    await invalidateTripItineraries(tripId);
  }

  return {
    id: updatedAssociation.destination.id,
    googlePlaceId: updatedAssociation.destination.googlePlaceId,
    name: updatedAssociation.destination.name,
    address: updatedAssociation.destination.address,
    latitude: updatedAssociation.destination.latitude,
    longitude: updatedAssociation.destination.longitude,
    openingHours: updatedAssociation.destination.openingHours,
    tripDestinationId: updatedAssociation.id,
    priority: updatedAssociation.priority,
    required: updatedAssociation.required,
    notes: updatedAssociation.notes,
    addedAt: updatedAssociation.createdAt,
  };
}

export async function deleteDestination(
  tripId: string,
  userId: string,
  destinationId: string,
) {
  await verifyTripOwnership(tripId, userId);

  const result = await prisma.tripDestination.deleteMany({
    where: {
      tripId,
      destinationId,
    },
  });

  if (result.count === 0) {
    throw new DestinationServiceError(
      "Destination not found in this trip",
      404,
    );
  }

  await invalidateTripItineraries(tripId);

  return true;
}