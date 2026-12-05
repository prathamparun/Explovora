import { describe, it, expect } from "vitest";

import {
  formatTime,
  parseTime,
  getTripDates,
  findVisitStartTime,
  isOpenDuringVisit,
  isWithinDailySchedule,
} from "../constraint.service";

import type { OptimizationDestination } from "../optimization.types";

const monday = new Date("2026-12-07T00:00:00.000Z");

function createDestination(
  periods: unknown,
): OptimizationDestination {
  return {
    id: "destination-1",
    name: "Test Destination",
    latitude: 28.6139,
    longitude: 77.209,
    priority: 5,
    required: false,
    openingHours: { periods },
  };
}

describe("Time utilities", () => {
  it("formats minutes into HH:mm", () => {
    expect(formatTime(540)).toBe("09:00");
    expect(formatTime(810)).toBe("13:30");
  });

  it("rejects invalid time values", () => {
    expect(() => formatTime(-1)).toThrow();
    expect(() => formatTime(1440)).toThrow();
    expect(() => formatTime(10.5)).toThrow();
  });

  it("parses valid times", () => {
    expect(parseTime("09:30")).toBe(570);
    expect(parseTime("18:45")).toBe(1125);
  });

  it("rejects invalid time formats", () => {
    expect(() => parseTime("25:00")).toThrow();
    expect(() => parseTime("9:30")).toThrow();
    expect(() => parseTime("12:60")).toThrow();
  });
});

describe("Trip dates", () => {
  it("generates all dates inclusively", () => {
    const dates = getTripDates(
      new Date("2026-12-07T00:00:00.000Z"),
      new Date("2026-12-09T00:00:00.000Z"),
    );

    expect(dates).toHaveLength(3);
    expect(dates[0].toISOString().slice(0, 10)).toBe("2026-12-07");
    expect(dates[2].toISOString().slice(0, 10)).toBe("2026-12-09");
  });

  it("rejects invalid date ranges", () => {
    expect(() =>
      getTripDates(
        new Date("2026-12-10"),
        new Date("2026-12-07"),
      ),
    ).toThrow();
  });
});

describe("Opening hours", () => {
  const destination = createDestination([
    {
      open: { day: 1, hour: 9, minute: 0 },
      close: { day: 1, hour: 17, minute: 0 },
    },
  ]);

  it("allows a visit when arriving after opening", () => {
    expect(
      findVisitStartTime(destination, monday, 600, 60),
    ).toBe(600);
  });

  it("waits until the destination opens", () => {
    expect(
      findVisitStartTime(destination, monday, 510, 60),
    ).toBe(540);
  });

  it("allows a visit ending exactly at closing time", () => {
    expect(
      findVisitStartTime(destination, monday, 960, 60),
    ).toBe(960);
  });

  it("rejects a visit extending beyond closing time", () => {
    expect(
      findVisitStartTime(destination, monday, 960, 61),
    ).toBeNull();
  });

  it("rejects visits longer than opening duration", () => {
    expect(
      findVisitStartTime(destination, monday, 540, 481),
    ).toBeNull();
  });

  it("rejects unknown opening hours", () => {
    const unknownDestination = createDestination(null);

    expect(
      findVisitStartTime(unknownDestination, monday, 540, 60),
    ).toBeNull();
  });

  it("rejects malformed opening hours", () => {
    const malformedDestination = createDestination([
      {
        open: { day: 8, hour: 9 },
        close: { day: 1, hour: 17 },
      },
    ]);

    expect(
      findVisitStartTime(malformedDestination, monday, 540, 60),
    ).toBeNull();
  });
});

describe("Overnight opening hours", () => {
  const destination = createDestination([
    {
      open: { day: 1, hour: 22, minute: 0 },
      close: { day: 2, hour: 2, minute: 0 },
    },
  ]);

  it("allows visits during overnight opening hours", () => {
    expect(
      findVisitStartTime(destination, monday, 1380, 120),
    ).toBe(1380);
  });

  it("waits until overnight opening time", () => {
    expect(
      findVisitStartTime(destination, monday, 1260, 60),
    ).toBe(1320);
  });

  it("rejects visits extending beyond overnight closing", () => {
    expect(
      findVisitStartTime(destination, monday, 1500, 61),
    ).toBeNull();
  });
});

describe("Visit validation", () => {
  const destination = createDestination([
    {
      open: { day: 1, hour: 9, minute: 0 },
      close: { day: 1, hour: 17, minute: 0 },
    },
  ]);

  it("accepts visits entirely within opening hours", () => {
    expect(
      isOpenDuringVisit(destination, monday, 600, 660),
    ).toBe(true);
  });

  it("rejects visits requiring waiting", () => {
    expect(
      isOpenDuringVisit(destination, monday, 510, 600),
    ).toBe(false);
  });

  it("validates daily schedule boundaries", () => {
    expect(
      isWithinDailySchedule(540, 600, "09:00", "18:00"),
    ).toBe(true);

    expect(
      isWithinDailySchedule(540, 1100, "09:00", "18:00"),
    ).toBe(false);
  });

  it("rejects invalid daily schedules", () => {
    expect(
      isWithinDailySchedule(500, 600, "invalid", "18:00"),
    ).toBe(false);
  });
});