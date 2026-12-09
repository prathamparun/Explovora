import { prisma } from "../../lib/prisma";

export async function invalidateTripItineraries(tripId: string) {
  await prisma.itinerary.updateMany({
    where: {
      tripId,
      status: {
        not: "OUTDATED",
      },
    },
    data: {
      status: "OUTDATED",
    },
  });
}