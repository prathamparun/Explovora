import { beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "../../../lib/prisma";
import {
  getItineraryById,
  selectItinerary,
  ItineraryServiceError,
} from "../itinerary.service";

vi.mock("../../../lib/prisma", () => ({
  prisma: {
    itinerary: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

const mockedFindFirst = vi.mocked(prisma.itinerary.findFirst);
const mockedUpdateMany = vi.mocked(prisma.itinerary.updateMany);
const mockedUpdate = vi.mocked(prisma.itinerary.update);

const mockedTransaction = prisma.$transaction as unknown as ReturnType<
  typeof vi.fn
>;

const testUserId = "user-123";
const testItineraryId = "itinerary-123";
const testTripId = "trip-123";

const testItinerary = {
  id: testItineraryId,
  tripId: testTripId,
  strategy: "BALANCED",
  score: 85,
  status: "DRAFT",
  trip: {
    id: testTripId,
    name: "Delhi Trip",
  },
  days: [
    {
      id: "day-123",
      date: new Date("2026-12-10T00:00:00.000Z"),
      startTime: "09:00",
      endTime: "18:00",
      stops: [
        {
          id: "stop-123",
          sequence: 1,
          arrivalTime: "09:00",
          departureTime: "10:00",
          visitDurationMinutes: 60,
          travelDurationFromPrevious: 0,
          travelDistanceFromPrevious: 0,
          destination: {
            id: "destination-123",
            name: "India Gate",
          },
        },
      ],
    },
  ],
};

const transactionFindFirst = vi.fn();
const transactionUpdateMany = vi.fn();
const transactionUpdate = vi.fn();

const transactionClient = {
  itinerary: {
    findFirst: transactionFindFirst,
    updateMany: transactionUpdateMany,
    update: transactionUpdate,
  },
};

beforeEach(() => {
  vi.clearAllMocks();

  transactionFindFirst.mockReset();
  transactionUpdateMany.mockReset();
  transactionUpdate.mockReset();

  mockedTransaction.mockReset();

  mockedTransaction.mockImplementation(
    async (callback: (tx: typeof transactionClient) => Promise<unknown>) =>
      callback(transactionClient),
  );
});

describe("getItineraryById", () => {
  it("retrieves an itinerary successfully", async () => {
    mockedFindFirst.mockResolvedValue(testItinerary as never);

    const result = await getItineraryById(
      testItineraryId,
      testUserId,
    );

    expect(result).toEqual(testItinerary);

    expect(mockedFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: testItineraryId,
          trip: {
            userId: testUserId,
          },
        },
        include: expect.objectContaining({
          trip: expect.any(Object),
          days: expect.any(Object),
        }),
      }),
    );
  });

  it("throws 404 when the itinerary does not exist", async () => {
    mockedFindFirst.mockResolvedValue(null as never);

    await expect(
      getItineraryById(testItineraryId, testUserId),
    ).rejects.toMatchObject({
      message: "Itinerary not found",
      statusCode: 404,
    });
  });

  it("prevents users from accessing another user's itinerary", async () => {
    mockedFindFirst.mockResolvedValue(null as never);

    await expect(
      getItineraryById(testItineraryId, "another-user"),
    ).rejects.toBeInstanceOf(ItineraryServiceError);

    expect(mockedFindFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: testItineraryId,
          trip: {
            userId: "another-user",
          },
        },
      }),
    );
  });

  it("propagates database errors", async () => {
    mockedFindFirst.mockRejectedValue(
      new Error("Database unavailable"),
    );

    await expect(
      getItineraryById(testItineraryId, testUserId),
    ).rejects.toThrow("Database unavailable");
  });
});

describe("selectItinerary", () => {
  it("selects an itinerary successfully", async () => {
    transactionFindFirst.mockResolvedValue({
      id: testItineraryId,
      tripId: testTripId,
    });

    transactionUpdateMany.mockResolvedValue({
      count: 1,
    });

    transactionUpdate.mockResolvedValue({
      ...testItinerary,
      status: "SELECTED",
    });

    const result = await selectItinerary(
      testItineraryId,
      testUserId,
    );

    expect(result.status).toBe("SELECTED");

    expect(mockedTransaction).toHaveBeenCalledOnce();

    expect(transactionFindFirst).toHaveBeenCalledWith({
      where: {
        id: testItineraryId,
        trip: {
          userId: testUserId,
        },
      },
      select: {
        id: true,
        tripId: true,
      },
    });

    expect(transactionUpdateMany).toHaveBeenCalledWith({
      where: {
        tripId: testTripId,
        status: "SELECTED",
      },
      data: {
        status: "DRAFT",
      },
    });

    expect(transactionUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: testItineraryId,
        },
        data: {
          status: "SELECTED",
        },
      }),
    );
  });

  it("throws 404 when selecting a nonexistent or inaccessible itinerary", async () => {
    transactionFindFirst.mockResolvedValue(null);

    await expect(
      selectItinerary(testItineraryId, testUserId),
    ).rejects.toMatchObject({
      message: "Itinerary not found",
      statusCode: 404,
    });

    expect(transactionUpdateMany).not.toHaveBeenCalled();
    expect(transactionUpdate).not.toHaveBeenCalled();
  });

  it("propagates transaction errors", async () => {
    mockedTransaction.mockRejectedValue(
      new Error("Transaction failed"),
    );

    await expect(
      selectItinerary(testItineraryId, testUserId),
    ).rejects.toThrow("Transaction failed");
  });
});