import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "../../../lib/prisma";
import { getTripById } from "../../trips/trip.service";
import { buildTripTravelMatrix } from "../../routing/routing.service";
import { generateItineraries } from "../strategy.service";
import { planTrip } from "../optimization.service";

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    destination: {
      findMany: vi.fn(),
    },
    tripInterest: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
    itinerary: {
      create: vi.fn(),
    },
  },
}));

vi.mock("../../trips/trip.service", () => ({
  getTripById: vi.fn(),
}));

vi.mock("../../routing/routing.service", () => ({
  buildTripTravelMatrix: vi.fn(),
}));

vi.mock("../strategy.service", () => ({
  generateItineraries: vi.fn(),
}));

const mockedGetTripById = vi.mocked(getTripById);
const mockedBuildTripTravelMatrix = vi.mocked(buildTripTravelMatrix);
const mockedGenerateItineraries = vi.mocked(generateItineraries);

const mockedDestinationFindMany = vi.mocked(
  prisma.destination.findMany,
);

const mockedInterestFindMany = vi.mocked(
  prisma.tripInterest.findMany,
);

const mockedTransaction = vi.mocked(prisma.$transaction);

const trip = {
  id: "trip-123",
  name: "Delhi Trip",
  startDate: new Date("2026-12-10T00:00:00.000Z"),
  endDate: new Date("2026-12-11T00:00:00.000Z"),
  startTime: "09:00",
  endTime: "18:00",
  transportationMode: "DRIVING",
  groupSize: 2,
  travelStyle: "BALANCED",
  createdAt: new Date(),
  updatedAt: new Date(),
};

const destinations = [
  {
    id: "destination-1",
    name: "India Gate",
    latitude: 28.6129,
    longitude: 77.2295,
    priority: 10,
    required: true,
  },
  {
    id: "destination-2",
    name: "Red Fort",
    latitude: 28.6562,
    longitude: 77.241,
    priority: 8,
    required: false,
  },
];

const destinationRecords = destinations.map((destination) => ({
  id: destination.id,
  name: destination.name,
  latitude: destination.latitude,
  longitude: destination.longitude,
  openingHours: {
    periods: [
      {
        open: {
          day: 0,
          hour: 9,
          minute: 0,
        },
        close: {
          day: 0,
          hour: 18,
          minute: 0,
        },
      },
    ],
  },
}));

const travelMatrix = {
  destinations,
  durations: [
    [0, 1200],
    [1000, 0],
  ],
  distances: [
    [0, 10000],
    [9000, 0],
  ],
};

const generatedResult = {
  itineraries: [
    {
      strategy: "BALANCED" as const,
      score: 85,
      days: [
        {
          date: "2026-12-10",
          stops: [
            {
              destinationId: "destination-1",
              destinationName: "India Gate",
              arrivalTime: "09:00",
              visitStartTime: "09:00",
              departureTime: "10:00",
              waitingDurationMinutes: 0,
              visitDurationMinutes: 60,
              travelDurationFromPrevious: 0,
              travelDistanceFromPrevious: 0,
            },
          ],
        },
      ],
      visitedDestinationIds: ["destination-1"],
      unvisitedDestinationIds: ["destination-2"],
    },
  ],
  failures: [
    {
      strategy: "RELAXED" as const,
      reason: "Infeasible schedule",
    },
  ],
};

const savedItineraries = [
  {
    id: "itinerary-123",
    tripId: "trip-123",
    strategy: "BALANCED",
    score: 85,
    status: "DRAFT",
    days: [],
  },
];

describe("planTrip", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mockedGetTripById.mockResolvedValue(trip as never);

    mockedBuildTripTravelMatrix.mockResolvedValue(
      travelMatrix as never,
    );

    mockedDestinationFindMany.mockResolvedValue(
      destinationRecords as never,
    );

    mockedInterestFindMany.mockResolvedValue([
      { interest: "History" },
      { interest: "Architecture" },
    ] as never);

    mockedGenerateItineraries.mockReturnValue(
      generatedResult as never,
    );

    mockedTransaction.mockResolvedValue(
      savedItineraries as never,
    );
  });

  it("generates and persists itineraries successfully", async () => {
    const result = await planTrip("trip-123", "user-123");

    expect(result.tripId).toBe("trip-123");
    expect(result.itineraries).toEqual(savedItineraries);
    expect(result.failures).toEqual(generatedResult.failures);

    expect(mockedGetTripById).toHaveBeenCalledWith(
      "trip-123",
      "user-123",
    );

    expect(mockedBuildTripTravelMatrix).toHaveBeenCalledWith(
      "trip-123",
      "user-123",
    );

    expect(mockedTransaction).toHaveBeenCalledOnce();
  });

  it("throws 404 when the trip does not exist or is not owned by the user", async () => {
    mockedGetTripById.mockResolvedValue(null as never);

    await expect(
      planTrip("trip-123", "user-456"),
    ).rejects.toMatchObject({
      message: "Trip not found",
      statusCode: 404,
    });

    expect(mockedBuildTripTravelMatrix).not.toHaveBeenCalled();
  });

  it("does not generate itineraries when routing fails", async () => {
    mockedBuildTripTravelMatrix.mockRejectedValue(
      new Error("Mapbox API unavailable"),
    );

    await expect(
      planTrip("trip-123", "user-123"),
    ).rejects.toThrow("Mapbox API unavailable");

    expect(mockedGenerateItineraries).not.toHaveBeenCalled();
    expect(mockedTransaction).not.toHaveBeenCalled();
  });

  it("throws when destination records are missing", async () => {
    mockedDestinationFindMany.mockResolvedValue([
      destinationRecords[0],
    ] as never);

    await expect(
      planTrip("trip-123", "user-123"),
    ).rejects.toMatchObject({
      message: "Destination data missing for Red Fort",
      statusCode: 500,
    });

    expect(mockedGenerateItineraries).not.toHaveBeenCalled();
    expect(mockedTransaction).not.toHaveBeenCalled();
  });

  it("passes destination opening hours and interests to the optimizer", async () => {
    await planTrip("trip-123", "user-123");

    expect(mockedGenerateItineraries).toHaveBeenCalledWith(
      expect.objectContaining({
        trip: expect.objectContaining({
          id: "trip-123",
          interests: ["History", "Architecture"],
        }),
        destinations: expect.arrayContaining([
          expect.objectContaining({
            id: "destination-1",
            openingHours: destinationRecords[0].openingHours,
            required: true,
          }),
        ]),
        matrix: {
          durations: travelMatrix.durations,
          distances: travelMatrix.distances,
        },
      }),
    );
  });

  it("does not persist itineraries when generation fails", async () => {
    mockedGenerateItineraries.mockImplementation(() => {
      throw new Error("No feasible itinerary strategies could be generated");
    });

    await expect(
      planTrip("trip-123", "user-123"),
    ).rejects.toThrow(
      "No feasible itinerary strategies could be generated",
    );

    expect(mockedTransaction).not.toHaveBeenCalled();
  });

  it("persists only the successful strategies returned by the optimizer", async () => {
    await planTrip("trip-123", "user-123");

    expect(mockedTransaction).toHaveBeenCalledOnce();

    const transactionOperations =
      mockedTransaction.mock.calls[0][0];

    expect(transactionOperations).toHaveLength(1);
  });

  it("does not generate itineraries when destination lookup fails", async () => {
    mockedDestinationFindMany.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      planTrip("trip-123", "user-123"),
    ).rejects.toThrow("Database unavailable");

    expect(mockedGenerateItineraries).not.toHaveBeenCalled();
    expect(mockedTransaction).not.toHaveBeenCalled();
  });

  it("persists visit start time and waiting duration", async () => {
    await planTrip("trip-123", "user-123");

    expect(prisma.itinerary.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          days: expect.objectContaining({
            create: expect.arrayContaining([
              expect.objectContaining({
                stops: expect.objectContaining({
                  create: expect.arrayContaining([
                    expect.objectContaining({
                      arrivalTime: "09:00",
                      visitStartTime: "09:00",
                      departureTime: "10:00",
                      waitingDurationMinutes: 0,
                    }),
                  ]),
                }),
              }),
            ]),
          }),
        }),
      }),
    );
  });
});