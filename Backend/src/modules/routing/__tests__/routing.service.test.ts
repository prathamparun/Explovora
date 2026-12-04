import {
    afterEach,
    beforeEach,
    describe,
    expect,
    it,
    vi,
  } from "vitest";
  
  import { prisma } from "../../../lib/prisma";
  import { getTripById } from "../../trips/trip.service";
  import { getDrivingMatrix } from "../../../integrations/mapbox/mapbox-matrix.service";
  
  import {
    buildTripTravelMatrix,
    RoutingServiceError,
  } from "../routing.service";
  
  vi.mock("../../../lib/prisma", () => ({
    prisma: {
      tripDestination: {
        findMany: vi.fn(),
      },
    },
  }));
  
  vi.mock("../../trips/trip.service", () => ({
    getTripById: vi.fn(),
  }));
  
  vi.mock("../../../integrations/mapbox/mapbox-matrix.service", () => ({
    getDrivingMatrix: vi.fn(),
  }));
  
  const mockedFindMany = vi.mocked(
    prisma.tripDestination.findMany,
  ) as unknown as ReturnType<typeof vi.fn>;
  
  const mockedGetTripById = vi.mocked(getTripById);
  const mockedGetDrivingMatrix = vi.mocked(getDrivingMatrix);
  
  const tripId = "trip-123";
  const userId = "user-123";
  
  const mockTrip = {
    id: tripId,
    userId,
    transportationMode: "DRIVING",
  };
  
  const mockDestinations = [
    {
      priority: 10,
      required: true,
      destination: {
        id: "destination-1",
        name: "India Gate",
        latitude: 28.6129,
        longitude: 77.2295,
      },
    },
    {
      priority: 8,
      required: false,
      destination: {
        id: "destination-2",
        name: "Red Fort",
        latitude: 28.6562,
        longitude: 77.2410,
      },
    },
  ];
  
  const mockMatrix = {
    durations: [
      [0, 1156],
      [927.5, 0],
    ],
    distances: [
      [0, 11027],
      [5579, 0],
    ],
  };
  
  describe("buildTripTravelMatrix", () => {
    beforeEach(() => {
      vi.clearAllMocks();
  
      mockedGetTripById.mockResolvedValue(mockTrip as never);
  
      mockedFindMany.mockResolvedValue(
        mockDestinations as never,
      );
  
      mockedGetDrivingMatrix.mockResolvedValue(mockMatrix);
    });
  
    afterEach(() => {
      vi.restoreAllMocks();
    });
  
    it("returns a travel matrix for a valid trip", async () => {
      const result = await buildTripTravelMatrix(tripId, userId);
  
      expect(result).toEqual({
        destinations: [
          {
            id: "destination-1",
            name: "India Gate",
            priority: 10,
            required: true,
          },
          {
            id: "destination-2",
            name: "Red Fort",
            priority: 8,
            required: false,
          },
        ],
        durations: mockMatrix.durations,
        distances: mockMatrix.distances,
      });
  
      expect(mockedGetTripById).toHaveBeenCalledWith(
        tripId,
        userId,
      );
  
      expect(mockedFindMany).toHaveBeenCalledOnce();
  
      expect(mockedGetDrivingMatrix).toHaveBeenCalledWith([
        {
          latitude: 28.6129,
          longitude: 77.2295,
        },
        {
          latitude: 28.6562,
          longitude: 77.2410,
        },
      ]);
    });
  
    it("throws a 404 error when the trip does not exist", async () => {
      mockedGetTripById.mockResolvedValue(null as never);
  
      await expect(
        buildTripTravelMatrix(tripId, userId),
      ).rejects.toMatchObject({
        message: "Trip not found",
        statusCode: 404,
      });
  
      expect(mockedFindMany).not.toHaveBeenCalled();
      expect(mockedGetDrivingMatrix).not.toHaveBeenCalled();
    });
  
    it("throws a 404 error when the user does not own the trip", async () => {
      mockedGetTripById.mockResolvedValue(null as never);
  
      await expect(
        buildTripTravelMatrix(tripId, "another-user"),
      ).rejects.toBeInstanceOf(RoutingServiceError);
  
      expect(mockedGetTripById).toHaveBeenCalledWith(
        tripId,
        "another-user",
      );
  
      expect(mockedGetDrivingMatrix).not.toHaveBeenCalled();
    });
  
    it("rejects transportation modes other than DRIVING", async () => {
      mockedGetTripById.mockResolvedValue({
        ...mockTrip,
        transportationMode: "WALKING",
      } as never);
  
      await expect(
        buildTripTravelMatrix(tripId, userId),
      ).rejects.toMatchObject({
        message: "Only driving transportation is currently supported",
        statusCode: 400,
      });
  
      expect(mockedFindMany).not.toHaveBeenCalled();
      expect(mockedGetDrivingMatrix).not.toHaveBeenCalled();
    });
  
    it("rejects trips with fewer than two destinations", async () => {
      mockedFindMany.mockResolvedValue(
        [mockDestinations[0]] as never,
      );
  
      await expect(
        buildTripTravelMatrix(tripId, userId),
      ).rejects.toMatchObject({
        message: "At least two destinations are required to build a travel matrix",
        statusCode: 400,
      });
  
      expect(mockedGetDrivingMatrix).not.toHaveBeenCalled();
    });
  
    it("uses deterministic destination ordering", async () => {
      await buildTripTravelMatrix(tripId, userId);
  
      expect(mockedFindMany).toHaveBeenCalledWith({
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
    });
  
    it("preserves the same destination ordering in the matrix coordinates", async () => {
      await buildTripTravelMatrix(tripId, userId);
  
      const coordinates = mockedGetDrivingMatrix.mock.calls[0][0];
  
      expect(coordinates).toEqual([
        {
          latitude: 28.6129,
          longitude: 77.2295,
        },
        {
          latitude: 28.6562,
          longitude: 77.2410,
        },
      ]);
    });
  
    it("propagates Mapbox errors", async () => {
      const mapboxError = new Error(
        "Unable to calculate travel matrix",
      );
  
      mockedGetDrivingMatrix.mockRejectedValue(mapboxError);
  
      await expect(
        buildTripTravelMatrix(tripId, userId),
      ).rejects.toBe(mapboxError);
    });
  
    it("does not call Mapbox when destination retrieval fails", async () => {
      const databaseError = new Error("Database unavailable");
  
      mockedFindMany.mockRejectedValue(databaseError);
  
      await expect(
        buildTripTravelMatrix(tripId, userId),
      ).rejects.toBe(databaseError);
  
      expect(mockedGetDrivingMatrix).not.toHaveBeenCalled();
    });
  });