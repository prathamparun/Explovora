import { beforeEach, describe, expect, it, vi } from "vitest";

const { prismaMock, transactionMock, getPlaceDetailsMock } =
  vi.hoisted(() => {
    const transactionMock = {
      destination: {
        upsert: vi.fn(),
      },
      tripDestination: {
        create: vi.fn(),
      },
    };

    return {
      transactionMock,
      getPlaceDetailsMock: vi.fn(),
      prismaMock: {
        trip: {
          findFirst: vi.fn(),
        },
        tripDestination: {
          findMany: vi.fn(),
          findUnique: vi.fn(),
          update: vi.fn(),
          deleteMany: vi.fn(),
        },
        $transaction: vi.fn(),
      },
    };
  });

vi.mock("../../../lib/prisma", () => ({
  prisma: prismaMock,
}));

vi.mock("../../../integrations/google-maps/google-places.service", () => ({
  getPlaceDetails: getPlaceDetailsMock,
  GooglePlacesError: class GooglePlacesError extends Error {
    constructor(
      message: string,
      public readonly statusCode: number,
    ) {
      super(message);
      this.name = "GooglePlacesError";
    }
  },
}));

import {
  addDestination,
  getTripDestinations,
  updateDestination,
  deleteDestination,
  DestinationServiceError,
} from "../destination.service";

import { GooglePlacesError } from "../../../integrations/google-maps/google-places.service";

const tripId = "trip-123";
const userId = "user-123";
const destinationId = "destination-123";

const placeDetails = {
  placeId: "google-place-123",
  name: "India Gate",
  address: "New Delhi, India",
  latitude: 28.6129,
  longitude: 77.2295,
  openingHours: null,
  businessStatus: "OPERATIONAL",
  googleMapsUri: "https://maps.google.com",
};

const savedDestination = {
  id: destinationId,
  googlePlaceId: "google-place-123",
  name: "India Gate",
  address: "New Delhi, India",
  latitude: 28.6129,
  longitude: 77.2295,
  openingHours: null,
};

const association = {
  id: "association-123",
  priority: 5,
  required: true,
  notes: "Visit in the morning",
  createdAt: new Date("2026-11-27T10:00:00Z"),
  destination: savedDestination,
};

const addInput = {
  placeId: "google-place-123",
  priority: 5,
  required: true,
  notes: "Visit in the morning",
};

beforeEach(() => {
  vi.clearAllMocks();

  prismaMock.trip.findFirst.mockResolvedValue({
    id: tripId,
  });

  getPlaceDetailsMock.mockResolvedValue(placeDetails);

  prismaMock.$transaction.mockImplementation(
    async (callback: (transaction: typeof transactionMock) => Promise<unknown>) =>
      callback(transactionMock),
  );

  transactionMock.destination.upsert.mockResolvedValue(
    savedDestination,
  );

  transactionMock.tripDestination.create.mockResolvedValue({
    id: association.id,
    priority: association.priority,
    required: association.required,
    notes: association.notes,
    createdAt: association.createdAt,
  });
});

describe("addDestination", () => {
  it("should successfully add a destination", async () => {
    const result = await addDestination(
      tripId,
      userId,
      addInput,
    );

    expect(prismaMock.trip.findFirst).toHaveBeenCalledWith({
      where: {
        id: tripId,
        userId,
      },
      select: {
        id: true,
      },
    });

    expect(getPlaceDetailsMock).toHaveBeenCalledWith(
      addInput.placeId,
    );

    expect(transactionMock.destination.upsert).toHaveBeenCalled();
    expect(transactionMock.tripDestination.create).toHaveBeenCalled();

    expect(result).toMatchObject({
      id: destinationId,
      googlePlaceId: "google-place-123",
      name: "India Gate",
      priority: 5,
      required: true,
      notes: "Visit in the morning",
    });
  });

  it("should reject adding a destination to a nonexistent trip", async () => {
    prismaMock.trip.findFirst.mockResolvedValue(null);

    await expect(
      addDestination(tripId, userId, addInput),
    ).rejects.toMatchObject({
      message: "Trip not found",
      statusCode: 404,
    });

    expect(getPlaceDetailsMock).not.toHaveBeenCalled();
  });

  it("should reject adding a destination to another user's trip", async () => {
    prismaMock.trip.findFirst.mockResolvedValue(null);

    await expect(
      addDestination(tripId, "another-user", addInput),
    ).rejects.toBeInstanceOf(DestinationServiceError);

    expect(getPlaceDetailsMock).not.toHaveBeenCalled();
  });

  it("should return 409 when destination is already added", async () => {
    transactionMock.tripDestination.create.mockRejectedValue({
      code: "P2002",
    });

    await expect(
      addDestination(tripId, userId, addInput),
    ).rejects.toMatchObject({
      message: "This destination has already been added to the trip",
      statusCode: 409,
    });
  });

  it("should propagate unexpected Google Places errors", async () => {
    getPlaceDetailsMock.mockRejectedValue(
      new Error("Unexpected API failure"),
    );

    await expect(
      addDestination(tripId, userId, addInput),
    ).rejects.toThrow("Unexpected API failure");
  });

  it("should convert Google Places errors into DestinationServiceError", async () => {
    getPlaceDetailsMock.mockRejectedValue(
      new GooglePlacesError("Place not found", 404),
    );

    await expect(
      addDestination(tripId, userId, addInput),
    ).rejects.toMatchObject({
      message: "Place not found",
      statusCode: 404,
    });
  });
});

describe("getTripDestinations", () => {
  it("should return destinations belonging to a trip", async () => {
    prismaMock.tripDestination.findMany.mockResolvedValue([
      association,
    ]);

    const result = await getTripDestinations(
      tripId,
      userId,
    );

    expect(result).toHaveLength(1);

    expect(result[0]).toMatchObject({
      id: destinationId,
      name: "India Gate",
      priority: 5,
      required: true,
      notes: "Visit in the morning",
    });
  });

  it("should return an empty array when no destinations exist", async () => {
    prismaMock.tripDestination.findMany.mockResolvedValue([]);

    const result = await getTripDestinations(
      tripId,
      userId,
    );

    expect(result).toEqual([]);
  });

  it("should reject access to another user's trip", async () => {
    prismaMock.trip.findFirst.mockResolvedValue(null);

    await expect(
      getTripDestinations(tripId, "another-user"),
    ).rejects.toMatchObject({
      message: "Trip not found",
      statusCode: 404,
    });

    expect(
      prismaMock.tripDestination.findMany,
    ).not.toHaveBeenCalled();
  });
});

describe("updateDestination", () => {
  it("should successfully update destination preferences", async () => {
    prismaMock.tripDestination.findUnique.mockResolvedValue({
      id: association.id,
    });

    prismaMock.tripDestination.update.mockResolvedValue({
      ...association,
      priority: 9,
      required: true,
      notes: "Must visit in the morning",
    });

    const result = await updateDestination(
      tripId,
      userId,
      destinationId,
      {
        priority: 9,
        required: true,
        notes: "Must visit in the morning",
      },
    );

    expect(prismaMock.tripDestination.update).toHaveBeenCalled();

    expect(result).toMatchObject({
      id: destinationId,
      priority: 9,
      required: true,
      notes: "Must visit in the morning",
    });
  });

  it("should reject updating a destination not associated with the trip", async () => {
    prismaMock.tripDestination.findUnique.mockResolvedValue(null);

    await expect(
      updateDestination(
        tripId,
        userId,
        destinationId,
        { priority: 9 },
      ),
    ).rejects.toMatchObject({
      message: "Destination not found in this trip",
      statusCode: 404,
    });

    expect(
      prismaMock.tripDestination.update,
    ).not.toHaveBeenCalled();
  });

  it("should reject updating another user's trip", async () => {
    prismaMock.trip.findFirst.mockResolvedValue(null);

    await expect(
      updateDestination(
        tripId,
        "another-user",
        destinationId,
        { priority: 9 },
      ),
    ).rejects.toMatchObject({
      message: "Trip not found",
      statusCode: 404,
    });

    expect(
      prismaMock.tripDestination.findUnique,
    ).not.toHaveBeenCalled();
  });
});

describe("deleteDestination", () => {
  it("should successfully delete a destination association", async () => {
    prismaMock.tripDestination.deleteMany.mockResolvedValue({
      count: 1,
    });

    const result = await deleteDestination(
      tripId,
      userId,
      destinationId,
    );

    expect(result).toBe(true);

    expect(
      prismaMock.tripDestination.deleteMany,
    ).toHaveBeenCalledWith({
      where: {
        tripId,
        destinationId,
      },
    });
  });

  it("should reject deleting a destination not associated with the trip", async () => {
    prismaMock.tripDestination.deleteMany.mockResolvedValue({
      count: 0,
    });

    await expect(
      deleteDestination(
        tripId,
        userId,
        destinationId,
      ),
    ).rejects.toMatchObject({
      message: "Destination not found in this trip",
      statusCode: 404,
    });
  });

  it("should reject deleting a destination from another user's trip", async () => {
    prismaMock.trip.findFirst.mockResolvedValue(null);

    await expect(
      deleteDestination(
        tripId,
        "another-user",
        destinationId,
      ),
    ).rejects.toMatchObject({
      message: "Trip not found",
      statusCode: 404,
    });

    expect(
      prismaMock.tripDestination.deleteMany,
    ).not.toHaveBeenCalled();
  });
});