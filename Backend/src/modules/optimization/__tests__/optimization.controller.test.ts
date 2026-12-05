import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret-for-vitest-only-1234567890";
});

vi.mock("../optimization.service", () => {
  class OptimizationServiceError extends Error {
    constructor(
      message: string,
      public readonly statusCode: number,
    ) {
      super(message);
      this.name = "OptimizationServiceError";
    }
  }

  return {
    planTrip: vi.fn(),
    OptimizationServiceError,
  };
});

import app from "../../../app";
import {
  planTrip,
  OptimizationServiceError,
} from "../optimization.service";
import { RoutingServiceError } from "../../routing/routing.service";

const JWT_TEST_SECRET = "test-secret-for-vitest-only-1234567890";

const mockedPlanTrip = vi.mocked(planTrip);

const testUserId = "test-user-123";
const testTripId = "test-trip-123";

function createAuthToken(userId = testUserId) {
  return jwt.sign({}, JWT_TEST_SECRET, {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
  });
}

const successfulResult = {
  tripId: testTripId,
  itineraries: [
    {
      id: "itinerary-123",
      strategy: "BALANCED",
      score: 85,
      status: "DRAFT",
      days: [],
    },
    {
      id: "itinerary-456",
      strategy: "RELAXED",
      score: 75,
      status: "DRAFT",
      days: [],
    },
    {
      id: "itinerary-789",
      strategy: "MAXIMUM_COVERAGE",
      score: 90,
      status: "DRAFT",
      days: [],
    },
  ],
  failures: [],
};

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", JWT_TEST_SECRET);
  vi.clearAllMocks();
});

describe("POST /api/trips/:tripId/plan", () => {
  it("generates itineraries for an authenticated user", async () => {
    mockedPlanTrip.mockResolvedValue(successfulResult as never);

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data).toMatchObject({
      tripId: testTripId,
      itineraries: expect.arrayContaining([
        expect.objectContaining({
          strategy: "BALANCED",
        }),
      ]),
    });

    expect(mockedPlanTrip).toHaveBeenCalledWith(
      testTripId,
      testUserId,
    );

    expect(mockedPlanTrip).toHaveBeenCalledTimes(1);
  });

  it("rejects requests without an authentication token", async () => {
    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);

    expect(mockedPlanTrip).not.toHaveBeenCalled();
  });

  it("rejects an invalid authentication token", async () => {
    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
    expect(mockedPlanTrip).not.toHaveBeenCalled();
  });

  it("rejects an expired authentication token", async () => {
    const expiredToken = jwt.sign({}, JWT_TEST_SECRET, {
      subject: testUserId,
      expiresIn: -1,
      algorithm: "HS256",
    });

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(response.status).toBe(401);
    expect(mockedPlanTrip).not.toHaveBeenCalled();
  });

  it("returns 404 when the trip does not exist or is not owned by the user", async () => {
    mockedPlanTrip.mockRejectedValue(
      new OptimizationServiceError("Trip not found", 404),
    );

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(404);

    expect(response.body).toMatchObject({
      success: false,
      message: "Trip not found",
    });
  });

  it("returns 400 when fewer than two destinations exist", async () => {
    mockedPlanTrip.mockRejectedValue(
      new RoutingServiceError(
        "At least two destinations are required to build a travel matrix",
        400,
      ),
    );

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("returns 400 when transportation mode is unsupported", async () => {
    mockedPlanTrip.mockRejectedValue(
      new RoutingServiceError(
        "Only driving transportation is currently supported",
        400,
      ),
    );

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("returns 500 when no feasible itinerary can be generated", async () => {
    mockedPlanTrip.mockRejectedValue(
      new Error("No feasible itinerary strategies could be generated"),
    );

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set("Authorization", `Bearer ${createAuthToken()}`);

    expect(response.status).toBe(500);

    expect(response.body).toMatchObject({
      success: false,
      message: "Internal server error",
    });
  });

  it("uses the authenticated user's ID instead of trusting request data", async () => {
    mockedPlanTrip.mockResolvedValue(successfulResult as never);

    const response = await request(app)
      .post(`/api/trips/${testTripId}/plan`)
      .set(
        "Authorization",
        `Bearer ${createAuthToken("another-user")}`,
      )
      .send({
        userId: testUserId,
      });

    expect(response.status).toBe(201);

    expect(mockedPlanTrip).toHaveBeenCalledWith(
      testTripId,
      "another-user",
    );
  });
});