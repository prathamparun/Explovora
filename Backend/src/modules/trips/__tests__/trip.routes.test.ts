import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";
import jwt from "jsonwebtoken";

// Set the test secret before importing application modules.
vi.hoisted(() => {
  process.env.JWT_SECRET = "test-secret-for-vitest-only-1234567890";
});

// Mock Prisma to avoid accessing the real database.
vi.mock("../../../lib/prisma", () => ({
  prisma: {
    trip: {
      create: vi.fn(),
    },
    user: {
      create: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}));

import app from "../../../app";
import { prisma } from "../../../lib/prisma";

const JWT_TEST_SECRET = "test-secret-for-vitest-only-1234567890";

const mockedTripCreate = vi.mocked(prisma.trip.create);

const testUserId = "test-user-123";

const testTrip = {
  id: "test-trip-123",
  name: "Weekend in Bengaluru",
  startDate: new Date("2026-11-14T00:00:00.000Z"),
  endDate: new Date("2026-11-16T00:00:00.000Z"),
  startTime: "09:00",
  endTime: "20:00",
  transportationMode: "DRIVING",
  groupSize: 3,
  travelStyle: "BALANCED",
  createdAt: new Date("2026-10-24T14:06:18.121Z"),
  updatedAt: new Date("2026-10-24T14:06:18.121Z"),
};

function createAuthToken(userId = testUserId) {
  return jwt.sign({}, JWT_TEST_SECRET, {
    subject: userId,
    expiresIn: "1h",
    algorithm: "HS256",
  });
}

const validTripPayload = {
  name: "Weekend in Bengaluru",
  startDate: "2026-11-14",
  endDate: "2026-11-16",
  startTime: "09:00",
  endTime: "20:00",
  transportationMode: "DRIVING",
  groupSize: 3,
  travelStyle: "BALANCED",
};

beforeEach(() => {
  vi.stubEnv("JWT_SECRET", JWT_TEST_SECRET);
  vi.clearAllMocks();
});

// ---------------------------------------------
// POST /api/trips
// ---------------------------------------------

describe("POST /api/trips", () => {
  it("creates a trip for an authenticated user", async () => {
    mockedTripCreate.mockResolvedValue(testTrip as never);

    const response = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${createAuthToken()}`)
      .send(validTripPayload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.trip).toMatchObject({
      id: testTrip.id,
      name: "Weekend in Bengaluru",
      transportationMode: "DRIVING",
      groupSize: 3,
      travelStyle: "BALANCED",
    });

    expect(response.body.data.trip).not.toHaveProperty("userId");
    expect(mockedTripCreate).toHaveBeenCalledTimes(1);

    // Ownership must come from the authenticated user, not the request body.
    expect(mockedTripCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: testUserId,
        }),
      }),
    );
  });

  it("rejects a request without an authentication token", async () => {
    const response = await request(app)
      .post("/api/trips")
      .send(validTripPayload);

    expect(response.status).toBe(401);
    expect(mockedTripCreate).not.toHaveBeenCalled();
  });

  it("rejects invalid request data", async () => {
    const response = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${createAuthToken()}`)
      .send({
        ...validTripPayload,
        name: "",
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(mockedTripCreate).not.toHaveBeenCalled();
  });

  it("rejects an end date before the start date", async () => {
    const response = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${createAuthToken()}`)
      .send({
        ...validTripPayload,
        startDate: "2026-11-16",
        endDate: "2026-11-14",
      });

    expect(response.status).toBe(400);
    expect(mockedTripCreate).not.toHaveBeenCalled();
  });

  it("rejects a client-supplied userId", async () => {
    const response = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${createAuthToken()}`)
      .send({
        ...validTripPayload,
        userId: "another-user-id",
      });

    expect(response.status).toBe(400);
    expect(mockedTripCreate).not.toHaveBeenCalled();
  });

  it("rejects an invalid calendar date", async () => {
    const response = await request(app)
      .post("/api/trips")
      .set("Authorization", `Bearer ${createAuthToken()}`)
      .send({
        ...validTripPayload,
        startDate: "2026-02-30",
      });

    expect(response.status).toBe(400);
    expect(mockedTripCreate).not.toHaveBeenCalled();
  });
});