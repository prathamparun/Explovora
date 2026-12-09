import { prisma } from "../../lib/prisma";

export class ItineraryServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ItineraryServiceError";
  }
}

const itineraryInclude = {
  trip: {
    select: {
      id: true,
      name: true,
    },
  },
  days: {
    orderBy: {
      date: "asc" as const,
    },
    include: {
      stops: {
        orderBy: {
          sequence: "asc" as const,
        },
        include: {
          destination: true,
        },
      },
    },
  },
};

export async function getItineraryById(
  itineraryId: string,
  userId: string,
) {
  const itinerary = await prisma.itinerary.findFirst({
    where: {
      id: itineraryId,
      trip: {
        userId,
      },
    },
    include: itineraryInclude,
  });

  if (!itinerary) {
    throw new ItineraryServiceError("Itinerary not found", 404);
  }

  return itinerary;
}

export async function selectItinerary(
  itineraryId: string,
  userId: string,
) {
  return prisma.$transaction(async (tx) => {
    const itinerary = await tx.itinerary.findFirst({
      where: {
        id: itineraryId,
        trip: {
          userId,
        },
      },
      select: {
        id: true,
        tripId: true,
      },
    });

    if (!itinerary) {
      throw new ItineraryServiceError("Itinerary not found", 404);
    }

    await tx.itinerary.updateMany({
      where: {
        tripId: itinerary.tripId,
        status: "SELECTED",
      },
      data: {
        status: "DRAFT",
      },
    });

    return tx.itinerary.update({
      where: {
        id: itineraryId,
      },
      data: {
        status: "SELECTED",
      },
      include: itineraryInclude,
    });
  });
}
export async function getTripItineraries(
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
    throw new Error("Trip not found");
  }

  const itineraries = await prisma.itinerary.findMany({
    where: {
      tripId,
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

  return itineraries;
}