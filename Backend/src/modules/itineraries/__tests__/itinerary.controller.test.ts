import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret-for-vitest-only-1234567890";
});

vi.mock("../itinerary.service", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../itinerary.service")>();

  return {
    ...actual,
    getItineraryById: vi.fn(),
    selectItinerary: vi.fn(),
  };
});

import app from "../../../app";
import {
  getItineraryById,
  selectItinerary,
  ItineraryServiceError,
} from "../itinerary.service";

const JWT_TEST_SECRET = "test-secret-for-vitest-only-1234567890";

const mockedGetItineraryById = vi.mocked(getItineraryById);
const mockedSelectItinerary = vi.mocked(selectItinerary);

const testUserId = "test-user-123";
const testItineraryId = "test-itinerary-123";

function createAuthToken(userId = testUserId) {
  return jwt.sign({}, JWT_TEST_SECRET, {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
  });
}

const testItinerary = {
  id: testItineraryId,
  tripId: "test-trip-123",
  strategy: "BALANCED",
  score: 85,
  status: "DRAFT",
  trip: {
    id: "test-trip-123",
    name: "Delhi Trip",
  },
  days: [
    {
      id: "day-123",
      date: "2026-12-10T00:00:00.000Z",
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

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", JWT_TEST_SECRET);
  vi.clearAllMocks();
});

describe("GET /api/itineraries/:itineraryId", () => {
  it("retrieves an itinerary for an authenticated user", async () => {
    mockedGetItineraryById.mockResolvedValue(testItinerary as never);

    const response = await request(app)
      .get(`/api/itineraries/${testItineraryId}`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      id: testItineraryId,
      strategy: "BALANCED",
      status: "DRAFT",
    });

    expect(mockedGetItineraryById).toHaveBeenCalledWith(
      testItineraryId,
      testUserId,
    );
  });

  it("rejects requests without authentication", async () => {
    const response = await request(app)
      .get(`/api/itineraries/${testItineraryId}`);

    expect(response.status).toBe(401);
    expect(mockedGetItineraryById).not.toHaveBeenCalled();
  });

  it("rejects invalid authentication tokens", async () => {
    const response = await request(app)
      .get(`/api/itineraries/${testItineraryId}`)
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
    expect(mockedGetItineraryById).not.toHaveBeenCalled();
  });

  it("returns 404 when the itinerary does not exist or is inaccessible", async () => {
    mockedGetItineraryById.mockRejectedValue(
      new ItineraryServiceError("Itinerary not found", 404),
    );

    const response = await request(app)
      .get(`/api/itineraries/${testItineraryId}`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      message: "Itinerary not found",
    });
  });

  it("passes the authenticated user's ID to the service", async () => {
    mockedGetItineraryById.mockResolvedValue(testItinerary as never);

    await request(app)
      .get(`/api/itineraries/${testItineraryId}`)
      .set(
        "Authorization",
        `Bearer ${createAuthToken("another-user")}`,
      );

    expect(mockedGetItineraryById).toHaveBeenCalledWith(
      testItineraryId,
      "another-user",
    );
  });
});

describe("POST /api/itineraries/:itineraryId/select", () => {
  it("selects an itinerary successfully", async () => {
    const selectedItinerary = {
      ...testItinerary,
      status: "SELECTED",
    };

    mockedSelectItinerary.mockResolvedValue(
      selectedItinerary as never,
    );

    const response = await request(app)
      .post(`/api/itineraries/${testItineraryId}/select`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.message).toBe(
      "Itinerary selected successfully",
    );

    expect(response.body.data).toMatchObject({
      id: testItineraryId,
      status: "SELECTED",
    });

    expect(mockedSelectItinerary).toHaveBeenCalledWith(
      testItineraryId,
      testUserId,
    );
  });

  it("rejects selection without authentication", async () => {
    const response = await request(app)
      .post(`/api/itineraries/${testItineraryId}/select`);

    expect(response.status).toBe(401);
    expect(mockedSelectItinerary).not.toHaveBeenCalled();
  });

  it("returns 404 when the itinerary does not exist or is inaccessible", async () => {
    mockedSelectItinerary.mockRejectedValue(
      new ItineraryServiceError("Itinerary not found", 404),
    );

    const response = await request(app)
      .post(`/api/itineraries/${testItineraryId}/select`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(404);
    expect(response.body).toMatchObject({
      success: false,
      message: "Itinerary not found",
    });
  });

  it("passes the authenticated user's ID when selecting an itinerary", async () => {
    mockedSelectItinerary.mockResolvedValue({
      ...testItinerary,
      status: "SELECTED",
    } as never);

    await request(app)
      .post(`/api/itineraries/${testItineraryId}/select`)
      .set(
        "Authorization",
        `Bearer ${createAuthToken("another-user")}`,
      );

    expect(mockedSelectItinerary).toHaveBeenCalledWith(
      testItineraryId,
      "another-user",
    );
  });
});