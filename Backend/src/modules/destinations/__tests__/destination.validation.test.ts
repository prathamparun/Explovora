import { describe, it, expect } from "vitest";

import {
  addDestinationSchema,
} from "../destination.validation";

describe("addDestinationSchema", () => {
  it("accepts a valid destination", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      priority: 5,
      required: true,
      notes: "Visit in the morning",
    });

    expect(result.success).toBe(true);
  });

  it("applies default values", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
    });

    expect(result.success).toBe(true);

    if (result.success) {
      expect(result.data.priority).toBe(0);
      expect(result.data.required).toBe(false);
    }
  });

  it("rejects an empty Place ID", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "",
    });

    expect(result.success).toBe(false);
  });

  it("rejects negative priority", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      priority: -1,
    });

    expect(result.success).toBe(false);
  });

  it("rejects priority above 10", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      priority: 11,
    });

    expect(result.success).toBe(false);
  });

  it("rejects non-integer priority", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      priority: 2.5,
    });

    expect(result.success).toBe(false);
  });

  it("rejects notes exceeding 500 characters", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      notes: "a".repeat(501),
    });

    expect(result.success).toBe(false);
  });

  it("rejects unknown properties", () => {
    const result = addDestinationSchema.safeParse({
      placeId: "ChIJ123456",
      latitude: 28.6,
    });

    expect(result.success).toBe(false);
  });
});