import { describe, it, expect } from "vitest";

import { generateCandidate } from "../candidate-generation.service";

import type {
  OptimizationInput,
  OptimizationDestination,
  VisitDuration,
} from "../optimization.types";

const destinations: OptimizationDestination[] = [
  {
    id: "dest-1",
    name: "Red Fort",
    latitude: 28.6562,
    longitude: 77.241,
    priority: 10,
    required: true,
    openingHours: {
      periods: [
        {
          open: { day: 1, hour: 9, minute: 0 },
          close: { day: 1, hour: 17, minute: 0 },
        },
      ],
    },
  },
  {
    id: "dest-2",
    name: "National Museum",
    latitude: 28.6118,
    longitude: 77.2195,
    priority: 8,
    required: false,
    openingHours: {
      periods: [
        {
          open: { day: 1, hour: 10, minute: 0 },
          close: { day: 1, hour: 18, minute: 0 },
        },
      ],
    },
  },
  {
    id: "dest-3",
    name: "Lotus Temple",
    latitude: 28.5535,
    longitude: 77.2588,
    priority: 5,
    required: false,
    openingHours: {
      periods: [
        {
          open: { day: 1, hour: 9, minute: 0 },
          close: { day: 1, hour: 17, minute: 0 },
        },
      ],
    },
  },
];

const durations: VisitDuration[] = [
  { destinationId: "dest-1", durationMinutes: 60 },
  { destinationId: "dest-2", durationMinutes: 60 },
  { destinationId: "dest-3", durationMinutes: 60 },
];

function createInput(
  overrides: Partial<OptimizationInput> = {},
): OptimizationInput {
  return {
    trip: {
      id: "trip-1",
      startDate: new Date("2026-12-07T00:00:00.000Z"),
      endDate: new Date("2026-12-07T00:00:00.000Z"),
      startTime: "08:00",
      endTime: "18:00",
      transportationMode: "DRIVING",
      groupSize: 2,
      interests: ["history"],
    },
    destinations,
    matrix: {
      durations: [
        [0, 900, 1200],
        [900, 0, 600],
        [1200, 600, 0],
      ],
      distances: [
        [0, 5000, 8000],
        [5000, 0, 3000],
        [8000, 3000, 0],
      ],
    },
    ...overrides,
  };
}

describe("Candidate generation", () => {
  it("generates a balanced itinerary", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "BALANCED",
    );

    expect(result.strategy).toBe("BALANCED");
    expect(result.days).toHaveLength(1);
    expect(result.visitedDestinationIds).toContain("dest-1");
  });

  it("generates a relaxed itinerary", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "RELAXED",
    );

    expect(result.strategy).toBe("RELAXED");

    expect(
      result.days[0].stops.length,
    ).toBeLessThanOrEqual(3);
  });

  it("generates a maximum coverage itinerary", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "MAXIMUM_COVERAGE",
    );

    expect(result.strategy).toBe("MAXIMUM_COVERAGE");
    expect(result.visitedDestinationIds.length).toBeGreaterThan(0);
  });

  it("schedules required destinations", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "BALANCED",
    );

    expect(result.visitedDestinationIds).toContain("dest-1");
    expect(result.unvisitedDestinationIds).not.toContain("dest-1");
  });

  it("does not schedule duplicate destinations", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "MAXIMUM_COVERAGE",
    );

    const ids = result.days.flatMap((day) =>
      day.stops.map((stop) => stop.destinationId),
    );

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("records waiting time when a destination opens later", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "BALANCED",
    );

    const museum = result.days[0].stops.find(
      (stop) => stop.destinationId === "dest-2",
    );

    if (museum) {
      expect(museum.visitStartTime).toBeDefined();
      expect(museum.waitingDurationMinutes).toBeGreaterThanOrEqual(0);
    }
  });

  it("maintains chronological ordering", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "MAXIMUM_COVERAGE",
    );

    for (const day of result.days) {
      for (let i = 1; i < day.stops.length; i++) {
        expect(
          day.stops[i].arrivalTime >=
            day.stops[i - 1].departureTime,
        ).toBe(true);
      }
    }
  });

  it("does not exceed the daily schedule", () => {
    const result = generateCandidate(
      createInput(),
      durations,
      "MAXIMUM_COVERAGE",
    );

    for (const day of result.days) {
      for (const stop of day.stops) {
        expect(stop.arrivalTime >= "08:00").toBe(true);
        expect(stop.departureTime <= "18:00").toBe(true);
      }
    }
  });

  it("rejects a strategy when a required destination cannot be scheduled", () => {
    const input = createInput({
      trip: {
        ...createInput().trip,
        endTime: "09:30",
      },
    });

    expect(() =>
      generateCandidate(input, durations, "BALANCED"),
    ).toThrow(/required destinations could not be scheduled/i);
  });

  it("rejects required destinations when a route between them is unavailable", () => {
    const input = createInput({
      destinations: [
        {
          ...destinations[0],
          required: true,
        },
        {
          ...destinations[1],
          required: true,
        },
        destinations[2],
      ],
      matrix: {
        durations: [
          [0, null, null],
          [null, 0, null],
          [null, null, 0],
        ],
        distances: [
          [0, null, null],
          [null, 0, null],
          [null, null, 0],
        ],
      },
    });
  
    expect(() =>
      generateCandidate(input, durations, "BALANCED"),
    ).toThrow(/required destinations could not be scheduled/i);
  });
  it("produces different coverage levels for the three strategies", () => {
    const testDestinations: OptimizationDestination[] = Array.from(
      { length: 6 },
      (_, index) => ({
        id: `destination-${index + 1}`,
        name: `Destination ${index + 1}`,
        latitude: 28.6 + index * 0.01,
        longitude: 77.2 + index * 0.01,
        priority: 10 - index,
        required: false,
        openingHours: {
          periods: [
            {
              open: { day: 1, hour: 8, minute: 0 },
              close: { day: 1, hour: 18, minute: 0 },
            },
          ],
        },
      }),
    );
  
    const testDurations: VisitDuration[] = testDestinations.map(
      (destination) => ({
        destinationId: destination.id,
        durationMinutes: 60,
      }),
    );
  
    const matrix = {
      durations: testDestinations.map((_, i) =>
        testDestinations.map((_, j) => (i === j ? 0 : 60)),
      ),
      distances: testDestinations.map((_, i) =>
        testDestinations.map((_, j) => (i === j ? 0 : 1000)),
      ),
    };
  
    const input = createInput({
      destinations: testDestinations,
      matrix,
      trip: {
        ...createInput().trip,
        startTime: "08:00",
        endTime: "18:00",
      },
    });
  
    const relaxed = generateCandidate(
      input,
      testDurations,
      "RELAXED",
    );
  
    const balanced = generateCandidate(
      input,
      testDurations,
      "BALANCED",
    );
  
    const maximumCoverage = generateCandidate(
      input,
      testDurations,
      "MAXIMUM_COVERAGE",
    );
  
    expect(relaxed.visitedDestinationIds.length).toBe(3);
    expect(balanced.visitedDestinationIds.length).toBe(5);
    expect(maximumCoverage.visitedDestinationIds.length).toBe(6);
  });
});