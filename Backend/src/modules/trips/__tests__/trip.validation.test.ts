import { describe, expect, it } from "vitest";
import { createTripSchema } from "../trip.validation";

const validTrip = {
  name: "Weekend in Bengaluru",
  startDate: "2026-11-14",
  endDate: "2026-11-16",
  startTime: "09:00",
  endTime: "20:00",
  transportationMode: "DRIVING",
  groupSize: 3,
  travelStyle: "BALANCED",
};

describe("createTripSchema", () => {
  it("accepts valid trip data", () => {
    const result = createTripSchema.safeParse(validTrip);

    expect(result.success).toBe(true);
  });

  it("trims whitespace from the trip name", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      name: "  Weekend in Bengaluru  ",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.name).toBe("Weekend in Bengaluru");
    }
  });

  it("rejects an empty trip name", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      name: "   ",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid calendar date", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      startDate: "2026-02-30",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an end date before the start date", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      startDate: "2026-11-16",
      endDate: "2026-11-14",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an invalid time format", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      startTime: "9 AM",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an end time earlier than the start time", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      startTime: "20:00",
      endTime: "09:00",
    });

    expect(result.success).toBe(false);
  });

  it("defaults groupSize to 1 when omitted", () => {
    const { groupSize, ...tripWithoutGroupSize } = validTrip;

    const result = createTripSchema.safeParse(tripWithoutGroupSize);

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.groupSize).toBe(1);
    }
  });

  it("rejects an unsupported transportation mode", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      transportationMode: "TELEPORTATION",
    });

    expect(result.success).toBe(false);
  });

  it("rejects a client-supplied userId", () => {
    const result = createTripSchema.safeParse({
      ...validTrip,
      userId: "another-user-id",
    });

    expect(result.success).toBe(false);
  });
});